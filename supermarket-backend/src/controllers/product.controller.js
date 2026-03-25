const { PrismaClient } = require('@prisma/client');
const { validationResult } = require('express-validator');
const prisma = new PrismaClient();

const getAllProducts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = process.env.DEFAULT_PAGE_SIZE || 10,
      search,
      category,
      supplierId,
      minStock,
      isActive
    } = req.query;

    const skip = (page - 1) * limit;
    const take = parseInt(limit);

    // Build where clause
    const where = {};
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { barcode: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } }
      ];
    }
    
    if (category) where.category = category;
    if (supplierId) where.supplierId = supplierId;
    if (minStock) where.stock = { lt: parseInt(minStock) };
    if (isActive !== undefined) where.isActive = isActive === 'true';

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take,
        include: {
          supplier: {
            select: {
              id: true,
              name: true,
              code: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.product.count({ where })
    ]);

    res.json({
      data: products,
      pagination: {
        page: parseInt(page),
        limit: take,
        total,
        pages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
};

const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        supplier: true,
        saleItems: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            sale: true
          }
        }
      }
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json(product);
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
};

const getProductByBarcode = async (req, res) => {
  try {
    const { barcode } = req.params;

    const product = await prisma.product.findUnique({
      where: { barcode },
      include: {
        supplier: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json(product);
  } catch (error) {
    console.error('Get product by barcode error:', error);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
};

const createProduct = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      barcode,
      name,
      description,
      category,
      subcategory,
      brand,
      unit,
      price,
      cost,
      stock,
      minStock,
      maxStock,
      expiryDate,
      location,
      supplierId
    } = req.body;

    // Check if barcode exists
    const existingProduct = await prisma.product.findUnique({
      where: { barcode }
    });

    if (existingProduct) {
      return res.status(400).json({ error: 'Product with this barcode already exists' });
    }

    // Check if supplier exists
    const supplier = await prisma.supplier.findUnique({
      where: { id: supplierId }
    });

    if (!supplier) {
      return res.status(400).json({ error: 'Supplier not found' });
    }

    const product = await prisma.product.create({
      data: {
        barcode,
        name,
        description,
        category,
        subcategory,
        brand,
        unit,
        price,
        cost,
        stock: stock || 0,
        minStock: minStock || 10,
        maxStock,
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        location,
        supplierId
      },
      include: {
        supplier: true
      }
    });

    // Log activity
    await prisma.activityLog.create({
      data: {
        userId: req.user.id,
        action: 'CREATE_PRODUCT',
        entity: 'Product',
        entityId: product.id,
        details: { name: product.name, barcode: product.barcode }
      }
    });

    res.status(201).json(product);
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ error: 'Failed to create product' });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Check if product exists
    const existingProduct = await prisma.product.findUnique({
      where: { id }
    });

    if (!existingProduct) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // If updating barcode, check uniqueness
    if (updateData.barcode && updateData.barcode !== existingProduct.barcode) {
      const barcodeExists = await prisma.product.findUnique({
        where: { barcode: updateData.barcode }
      });
      if (barcodeExists) {
        return res.status(400).json({ error: 'Barcode already exists' });
      }
    }

    const product = await prisma.product.update({
      where: { id },
      data: updateData,
      include: {
        supplier: true
      }
    });

    // Log activity
    await prisma.activityLog.create({
      data: {
        userId: req.user.id,
        action: 'UPDATE_PRODUCT',
        entity: 'Product',
        entityId: product.id,
        details: { name: product.name }
      }
    });

    res.json(product);
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ error: 'Failed to update product' });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if product has sales
    const salesCount = await prisma.saleItem.count({
      where: { productId: id }
    });

    if (salesCount > 0) {
      return res.status(400).json({ 
        error: 'Cannot delete product with existing sales history' 
      });
    }

    await prisma.product.delete({
      where: { id }
    });

    // Log activity
    await prisma.activityLog.create({
      data: {
        userId: req.user.id,
        action: 'DELETE_PRODUCT',
        entity: 'Product',
        entityId: id
      }
    });

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
};

const adjustStock = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, reason, reference } = req.body;

    const product = await prisma.product.findUnique({
      where: { id }
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const newStock = product.stock + quantity;

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: { stock: newStock }
    });

    // Log stock adjustment
    await prisma.activityLog.create({
      data: {
        userId: req.user.id,
        action: 'ADJUST_STOCK',
        entity: 'Product',
        entityId: product.id,
        details: {
          previousStock: product.stock,
          newStock,
          quantity,
          reason,
          reference
        }
      }
    });

    res.json({
      message: 'Stock adjusted successfully',
      product: updatedProduct
    });
  } catch (error) {
    console.error('Adjust stock error:', error);
    res.status(500).json({ error: 'Failed to adjust stock' });
  }
};

const getLowStockProducts = async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      where: {
        stock: {
          lt: prisma.product.fields.minStock
        }
      },
      include: {
        supplier: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        }
      },
      orderBy: {
        stock: 'asc'
      }
    });

    res.json(products);
  } catch (error) {
    console.error('Get low stock products error:', error);
    res.status(500).json({ error: 'Failed to fetch low stock products' });
  }
};

const getExpiringProducts = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const expiryThreshold = new Date();
    expiryThreshold.setDate(expiryThreshold.getDate() + parseInt(days));

    const products = await prisma.product.findMany({
      where: {
        expiryDate: {
          lte: expiryThreshold,
          gte: new Date()
        }
      },
      include: {
        supplier: true
      },
      orderBy: {
        expiryDate: 'asc'
      }
    });

    res.json(products);
  } catch (error) {
    console.error('Get expiring products error:', error);
    res.status(500).json({ error: 'Failed to fetch expiring products' });
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  getProductByBarcode,
  createProduct,
  updateProduct,
  deleteProduct,
  adjustStock,
  getLowStockProducts,
  getExpiringProducts
};