const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getAllOrders = async (req, res) => {
  try {
    const orders = await prisma.purchaseOrder.findMany({
      include: {
        supplier: true,
        user: {
          select: { id: true, name: true }
        },
        items: {
          include: { product: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(orders);
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
};

const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        supplier: true,
        user: true,
        items: {
          include: { product: true }
        }
      }
    });
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json(order);
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
};

const createOrder = async (req, res) => {
  try {
    const { supplierId, items, expectedDate, notes } = req.body;
    
    let subtotal = 0;
    const orderItems = items.map(item => {
      const total = item.quantity * item.unitCost;
      subtotal += total;
      return {
        productId: item.productId,
        quantity: item.quantity,
        unitCost: item.unitCost,
        total
      };
    });
    
    const tax = subtotal * 0.16;
    const total = subtotal + tax;
    
    const poNumber = `PO-${Date.now()}`;
    
    const order = await prisma.purchaseOrder.create({
      data: {
        poNumber,
        supplierId,
        userId: req.user.id,
        expectedDate: expectedDate ? new Date(expectedDate) : null,
        subtotal,
        tax,
        total,
        notes,
        items: {
          create: orderItems
        }
      },
      include: {
        items: true,
        supplier: true
      }
    });
    
    res.status(201).json(order);
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    const order = await prisma.purchaseOrder.update({
      where: { id },
      data: { status }
    });
    res.json(order);
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
};

const receiveOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { items } = req.body;
    
    const order = await prisma.purchaseOrder.update({
      where: { id },
      data: {
        status: 'COMPLETED',
        receivedDate: new Date(),
        items: {
          updateMany: items.map(item => ({
            where: { id: item.id },
            data: { receivedQuantity: item.receivedQuantity }
          }))
        }
      }
    });
    
    // Update product stock
    for (const item of items) {
      await prisma.product.update({
        where: { id: item.productId },
        data: {
          stock: {
            increment: item.receivedQuantity
          }
        }
      });
    }
    
    res.json(order);
  } catch (error) {
    console.error('Receive order error:', error);
    res.status(500).json({ error: 'Failed to receive order' });
  }
};

const deleteOrder = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.purchaseOrder.delete({ where: { id } });
    res.json({ message: 'Order deleted successfully' });
  } catch (error) {
    console.error('Delete order error:', error);
    res.status(500).json({ error: 'Failed to delete order' });
  }
};

module.exports = {
  getAllOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
  receiveOrder,
  deleteOrder
};