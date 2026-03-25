const { PrismaClient } = require('@prisma/client');
const { validationResult } = require('express-validator');
const prisma = new PrismaClient();

const generateInvoiceNumber = async () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  
  const lastSale = await prisma.sale.findFirst({
    where: {
      invoiceNo: {
        startsWith: `INV-${year}${month}${day}`
      }
    },
    orderBy: {
      invoiceNo: 'desc'
    }
  });

  let sequence = 1;
  if (lastSale) {
    const lastSeq = parseInt(lastSale.invoiceNo.split('-').pop());
    sequence = lastSeq + 1;
  }

  return `INV-${year}${month}${day}-${String(sequence).padStart(4, '0')}`;
};

const createSale = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      items,
      paymentMethod,
      customerName,
      customerEmail,
      customerPhone,
      discount = 0,
      discountType = 'FIXED',
      notes
    } = req.body;

    // Start transaction
    const result = await prisma.$transaction(async (prisma) => {
      // Get all products with locking
      const productIds = items.map(item => item.productId);
      const products = await prisma.product.findMany({
        where: { id: { in: productIds } },
        select: {
          id: true,
          name: true,
          price: true,
          cost: true,
          stock: true
        }
      });

      // Validate stock and calculate totals
      let subtotal = 0;
      const saleItems = [];
      
      for (const item of items) {
        const product = products.find(p => p.id === item.productId);
        if (!product) {
          throw new Error(`Product ${item.productId} not found`);
        }
        
        if (product.stock < item.quantity) {
          throw new Error(`Insufficient stock for ${product.name}`);
        }

        const itemTotal = product.price * item.quantity;
        subtotal += itemTotal;
        
        saleItems.push({
          productId: product.id,
          quantity: item.quantity,
          price: product.price,
          cost: product.cost,
          total: itemTotal
        });
      }

      // Calculate tax (16% VAT)
      const discountAmount = discountType === 'PERCENTAGE' 
        ? (subtotal * discount / 100)
        : discount;
      
      const taxableAmount = subtotal - discountAmount;
      const tax = taxableAmount * 0.16;
      const total = taxableAmount + tax;

      // Generate invoice number
      const invoiceNo = await generateInvoiceNumber();

      // Create sale
      const sale = await prisma.sale.create({
        data: {
          invoiceNo,
          userId: req.user.id,
          customerName,
          customerEmail,
          customerPhone,
          subtotal,
          discount,
          discountType,
          tax,
          total,
          paymentMethod,
          notes,
          items: {
            create: saleItems
          }
        },
        include: {
          items: {
            include: {
              product: true
            }
          },
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });

      // Update stock levels
      for (const item of saleItems) {
        await prisma.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              decrement: item.quantity
            }
          }
        });
      }

      // Log activity
      await prisma.activityLog.create({
        data: {
          userId: req.user.id,
          action: 'CREATE_SALE',
          entity: 'Sale',
          entityId: sale.id,
          details: {
            invoiceNo: sale.invoiceNo,
            total: sale.total,
            items: saleItems.length
          }
        }
      });

      return sale;
    });

    res.status(201).json({
      message: 'Sale completed successfully',
      sale: result
    });
  } catch (error) {
    console.error('Create sale error:', error);
    res.status(500).json({ 
      error: 'Failed to process sale',
      message: error.message 
    });
  }
};

const getAllSales = async (req, res) => {
  try {
    const {
      page = 1,
      limit = process.env.DEFAULT_PAGE_SIZE || 10,
      startDate,
      endDate,
      userId,
      paymentMethod,
      status
    } = req.query;

    const skip = (page - 1) * limit;
    const take = parseInt(limit);

    const where = {};

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) where.createdAt.lte = new Date(endDate);
    }
    if (userId) where.userId = userId;
    if (paymentMethod) where.paymentMethod = paymentMethod;
    if (status) where.status = status;

    const [sales, total] = await Promise.all([
      prisma.sale.findMany({
        where,
        skip,
        take,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  barcode: true
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.sale.count({ where })
    ]);

    res.json({
      data: sales,
      pagination: {
        page: parseInt(page),
        limit: take,
        total,
        pages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    console.error('Get sales error:', error);
    res.status(500).json({ error: 'Failed to fetch sales' });
  }
};

const getSaleById = async (req, res) => {
  try {
    const { id } = req.params;

    const sale = await prisma.sale.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                barcode: true,
                category: true
              }
            }
          }
        }
      }
    });

    if (!sale) {
      return res.status(404).json({ error: 'Sale not found' });
    }

    res.json(sale);
  } catch (error) {
    console.error('Get sale error:', error);
    res.status(500).json({ error: 'Failed to fetch sale' });
  }
};

const getSaleByInvoice = async (req, res) => {
  try {
    const { invoiceNo } = req.params;

    const sale = await prisma.sale.findUnique({
      where: { invoiceNo },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        items: {
          include: {
            product: true
          }
        }
      }
    });

    if (!sale) {
      return res.status(404).json({ error: 'Sale not found' });
    }

    res.json(sale);
  } catch (error) {
    console.error('Get sale by invoice error:', error);
    res.status(500).json({ error: 'Failed to fetch sale' });
  }
};

const getTodaySales = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const sales = await prisma.sale.findMany({
      where: {
        createdAt: {
          gte: today,
          lt: tomorrow
        },
        status: 'COMPLETED'
      },
      include: {
        items: true
      }
    });

    const totalSales = sales.reduce((sum, sale) => sum + sale.total, 0);
    const totalTransactions = sales.length;
    const averageTransaction = totalTransactions > 0 ? totalSales / totalTransactions : 0;

    res.json({
      date: today,
      totalSales,
      totalTransactions,
      averageTransaction,
      sales
    });
  } catch (error) {
    console.error('Get today sales error:', error);
    res.status(500).json({ error: 'Failed to fetch today sales' });
  }
};

const refundSale = async (req, res) => {
  try {
    const { id } = req.params;

    const sale = await prisma.sale.findUnique({
      where: { id },
      include: {
        items: true
      }
    });

    if (!sale) {
      return res.status(404).json({ error: 'Sale not found' });
    }

    if (sale.status !== 'COMPLETED') {
      return res.status(400).json({ error: 'Only completed sales can be refunded' });
    }

    const result = await prisma.$transaction(async (prisma) => {
      // Update sale status
      const refundedSale = await prisma.sale.update({
        where: { id },
        data: { status: 'REFUNDED' }
      });

      // Restore stock
      for (const item of sale.items) {
        await prisma.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              increment: item.quantity
            }
          }
        });
      }

      // Log activity
      await prisma.activityLog.create({
        data: {
          userId: req.user.id,
          action: 'REFUND_SALE',
          entity: 'Sale',
          entityId: sale.id,
          details: {
            invoiceNo: sale.invoiceNo,
            total: sale.total
          }
        }
      });

      return refundedSale;
    });

    res.json({
      message: 'Sale refunded successfully',
      sale: result
    });
  } catch (error) {
    console.error('Refund sale error:', error);
    res.status(500).json({ error: 'Failed to refund sale' });
  }
};

const voidSale = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const sale = await prisma.sale.findUnique({
      where: { id },
      include: {
        items: true
      }
    });

    if (!sale) {
      return res.status(404).json({ error: 'Sale not found' });
    }

    if (sale.status !== 'COMPLETED') {
      return res.status(400).json({ error: 'Only completed sales can be voided' });
    }

    const result = await prisma.$transaction(async (prisma) => {
      // Update sale status
      const voidedSale = await prisma.sale.update({
        where: { id },
        data: { 
          status: 'VOIDED',
          notes: reason ? `${sale.notes || ''}\nVoid reason: ${reason}` : sale.notes
        }
      });

      // Restore stock
      for (const item of sale.items) {
        await prisma.product.update({
          where: { id: item.productId },
          data: {
            stock: {
              increment: item.quantity
            }
          }
        });
      }

      // Log activity
      await prisma.activityLog.create({
        data: {
          userId: req.user.id,
          action: 'VOID_SALE',
          entity: 'Sale',
          entityId: sale.id,
          details: {
            invoiceNo: sale.invoiceNo,
            reason,
            total: sale.total
          }
        }
      });

      return voidedSale;
    });

    res.json({
      message: 'Sale voided successfully',
      sale: result
    });
  } catch (error) {
    console.error('Void sale error:', error);
    res.status(500).json({ error: 'Failed to void sale' });
  }
};

module.exports = {
  createSale,
  getAllSales,
  getSaleById,
  getSaleByInvoice,
  getTodaySales,
  refundSale,
  voidSale
};