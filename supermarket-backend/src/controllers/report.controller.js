const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getSalesReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const where = {};
    if (startDate && endDate) {
      where.createdAt = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    }
    
    const sales = await prisma.sale.findMany({
      where,
      include: {
        items: true,
        user: true
      },
      orderBy: { createdAt: 'desc' }
    });
    
    const total = sales.reduce((sum, sale) => sum + sale.total, 0);
    
    res.json({
      sales,
      summary: {
        total,
        count: sales.length,
        average: sales.length > 0 ? total / sales.length : 0
      }
    });
  } catch (error) {
    console.error('Get sales report error:', error);
    res.status(500).json({ error: 'Failed to generate sales report' });
  }
};

const getInventoryReport = async (req, res) => {
  try {
    const products = await prisma.product.findMany({
      include: {
        supplier: true
      },
      orderBy: { stock: 'asc' }
    });
    
    const totalValue = products.reduce((sum, p) => sum + (p.stock * p.cost), 0);
    const lowStock = products.filter(p => p.stock <= p.minStock);
    const outOfStock = products.filter(p => p.stock === 0);
    
    res.json({
      products,
      summary: {
        totalProducts: products.length,
        totalValue,
        lowStockCount: lowStock.length,
        outOfStockCount: outOfStock.length
      }
    });
  } catch (error) {
    console.error('Get inventory report error:', error);
    res.status(500).json({ error: 'Failed to generate inventory report' });
  }
};

const getProfitLossReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const where = {};
    if (startDate && endDate) {
      where.createdAt = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    }
    
    const sales = await prisma.sale.findMany({
      where,
      include: {
        items: true
      }
    });
    
    const totalRevenue = sales.reduce((sum, sale) => sum + sale.total, 0);
    const totalCost = sales.reduce((sum, sale) => 
      sum + sale.items.reduce((itemSum, item) => itemSum + (item.cost * item.quantity), 0), 0);
    const grossProfit = totalRevenue - totalCost;
    
    res.json({
      period: { startDate, endDate },
      summary: {
        totalRevenue,
        totalCost,
        grossProfit,
        profitMargin: totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0
      }
    });
  } catch (error) {
    console.error('Get profit/loss report error:', error);
    res.status(500).json({ error: 'Failed to generate profit/loss report' });
  }
};

const getTopProductsReport = async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    const topProducts = await prisma.saleItem.groupBy({
      by: ['productId'],
      _sum: {
        quantity: true,
        total: true
      },
      orderBy: {
        _sum: {
          total: 'desc'
        }
      },
      take: parseInt(limit)
    });
    
    const productIds = topProducts.map(p => p.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, category: true, price: true }
    });
    
    const result = topProducts.map(item => ({
      ...products.find(p => p.id === item.productId),
      totalSold: item._sum.quantity,
      totalRevenue: item._sum.total
    }));
    
    res.json(result);
  } catch (error) {
    console.error('Get top products report error:', error);
    res.status(500).json({ error: 'Failed to generate top products report' });
  }
};

module.exports = {
  getSalesReport,
  getInventoryReport,
  getProfitLossReport,
  getTopProductsReport
};