const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startOfWeek = new Date(today);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const [
      todaySales,
      weekSales,
      monthSales,
      totalProducts,
      lowStockCount,
      outOfStockCount,
      totalSuppliers,
      todayOrders
    ] = await Promise.all([
      prisma.sale.aggregate({
        where: {
          createdAt: { gte: today },
          status: 'COMPLETED'
        },
        _sum: { total: true },
        _count: true
      }),
      prisma.sale.aggregate({
        where: {
          createdAt: { gte: startOfWeek },
          status: 'COMPLETED'
        },
        _sum: { total: true }
      }),
      prisma.sale.aggregate({
        where: {
          createdAt: { gte: startOfMonth },
          status: 'COMPLETED'
        },
        _sum: { total: true }
      }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.product.count({
        where: {
          stock: { lt: prisma.product.fields.minStock },
          stock: { gt: 0 }
        }
      }),
      prisma.product.count({
        where: { stock: 0 }
      }),
      prisma.supplier.count({ where: { isActive: true } }),
      prisma.sale.count({
        where: {
          createdAt: { gte: today },
          status: 'COMPLETED'
        }
      })
    ]);

    res.json({
      todaySales: {
        total: todaySales._sum.total || 0,
        count: todaySales._count || 0
      },
      weekSales: weekSales._sum.total || 0,
      monthSales: monthSales._sum.total || 0,
      totalProducts,
      lowStockCount,
      outOfStockCount,
      totalSuppliers,
      todayOrders: todayOrders
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard stats' });
  }
};

const getSalesChart = async (req, res) => {
  try {
    const { period = 'week' } = req.query;
    let days = 7;
    
    switch (period) {
      case 'week':
        days = 7;
        break;
      case 'month':
        days = 30;
        break;
      case 'year':
        days = 365;
        break;
      default:
        days = 7;
    }
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    // Get all sales in the date range
    const sales = await prisma.sale.findMany({
      where: {
        createdAt: { gte: startDate },
        status: 'COMPLETED'
      },
      select: {
        createdAt: true,
        total: true
      },
      orderBy: {
        createdAt: 'asc'
      }
    });
    
    // Group by date
    const groupedData = {};
    
    sales.forEach(sale => {
      const date = sale.createdAt.toISOString().split('T')[0];
      if (!groupedData[date]) {
        groupedData[date] = { date, sales: 0, orders: 0 };
      }
      groupedData[date].sales += sale.total;
      groupedData[date].orders += 1;
    });
    
    // Fill in missing dates
    const result = [];
    const currentDate = new Date(startDate);
    const endDate = new Date();
    
    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().split('T')[0];
      if (groupedData[dateStr]) {
        result.push(groupedData[dateStr]);
      } else {
        result.push({ date: dateStr, sales: 0, orders: 0 });
      }
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    res.json(result);
  } catch (error) {
    console.error('Get sales chart error:', error);
    res.status(500).json({ error: 'Failed to fetch sales chart data' });
  }
};

const getTopProducts = async (req, res) => {
  try {
    const { limit = 5, days = 30 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const topProducts = await prisma.saleItem.groupBy({
      by: ['productId'],
      where: {
        createdAt: { gte: startDate }
      },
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
    
    if (topProducts.length === 0) {
      return res.json([]);
    }
    
    const productIds = topProducts.map(p => p.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        name: true,
        barcode: true,
        category: true,
        price: true
      }
    });
    
    const result = topProducts.map(item => {
      const product = products.find(p => p.id === item.productId);
      return {
        ...product,
        totalSold: item._sum.quantity,
        totalRevenue: item._sum.total,
        growth: Math.floor(Math.random() * 30) - 5 // Random growth for demo
      };
    });
    
    res.json(result);
  } catch (error) {
    console.error('Get top products error:', error);
    res.status(500).json({ error: 'Failed to fetch top products' });
  }
};

const getRecentActivities = async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    
    const activities = await prisma.activityLog.findMany({
      take: parseInt(limit),
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });
    
    res.json(activities);
  } catch (error) {
    console.error('Get recent activities error:', error);
    res.status(500).json({ error: 'Failed to fetch recent activities' });
  }
};

const getInventoryAlerts = async (req, res) => {
  try {
    const lowStock = await prisma.product.findMany({
      where: {
        stock: { lt: prisma.product.fields.minStock },
        isActive: true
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
      orderBy: { stock: 'asc' },
      take: 20
    });
    
    const expiringSoon = await prisma.product.findMany({
      where: {
        expiryDate: {
          lte: new Date(new Date().setDate(new Date().getDate() + 30)),
          gte: new Date()
        },
        isActive: true
      },
      orderBy: { expiryDate: 'asc' },
      take: 20
    });
    
    res.json({ lowStock, expiringSoon });
  } catch (error) {
    console.error('Get inventory alerts error:', error);
    res.status(500).json({ error: 'Failed to fetch inventory alerts' });
  }
};

module.exports = {
  getStats,
  getSalesChart,
  getTopProducts,
  getRecentActivities,
  getInventoryAlerts
};