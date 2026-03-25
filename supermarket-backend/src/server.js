const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Import routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const productRoutes = require('./routes/product.routes');
const saleRoutes = require('./routes/sale.routes');
const supplierRoutes = require('./routes/supplier.routes');
const purchaseOrderRoutes = require('./routes/purchaseOrder.routes');
const paymentRoutes = require('./routes/payment.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const reportRoutes = require('./routes/report.routes');

// Import middleware
const { errorHandler } = require('./middleware/errorHandler');
const { rateLimiter } = require('./middleware/rateLimiter');

const app = express();

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS configuration
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
  optionsSuccessStatus: 200
}));

// Compression
app.use(compression());

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
app.use('/api/', rateLimiter);

// Root route - Welcome message
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Supermarket Management System API',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: '/health',
      auth: {
        login: 'POST /api/auth/login',
        register: 'POST /api/auth/register',
        refresh: 'POST /api/auth/refresh-token',
        logout: 'POST /api/auth/logout',
        changePassword: 'POST /api/auth/change-password'
      },
      products: {
        list: 'GET /api/products',
        create: 'POST /api/products',
        getById: 'GET /api/products/:id',
        getByBarcode: 'GET /api/products/barcode/:barcode',
        update: 'PUT /api/products/:id',
        delete: 'DELETE /api/products/:id'
      },
      sales: {
        list: 'GET /api/sales',
        create: 'POST /api/sales',
        getToday: 'GET /api/sales/today',
        refund: 'POST /api/sales/:id/refund'
      },
      dashboard: {
        stats: 'GET /api/dashboard/stats',
        salesChart: 'GET /api/dashboard/sales-chart',
        topProducts: 'GET /api/dashboard/top-products'
      },
      reports: {
        sales: 'GET /api/reports/sales',
        inventory: 'GET /api/reports/inventory',
        profitLoss: 'GET /api/reports/profit-loss'
      },
      users: 'GET /api/users',
      suppliers: 'GET /api/suppliers',
      purchaseOrders: 'GET /api/purchase-orders'
    },
    documentation: 'https://documentation-url.com',
    demoCredentials: {
      admin: {
        email: 'admin@supermarket.com',
        password: 'admin123'
      },
      cashier: {
        email: 'cashier@supermarket.com',
        password: 'cashier123'
      }
    }
  });
});

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    version: '1.0.0'
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/sales', saleRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/purchase-orders', purchaseOrderRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);

// 404 handler for undefined routes
app.use((req, res) => {
  res.status(404).json({ 
    error: 'Not Found',
    message: `Cannot ${req.method} ${req.url}`,
    availableEndpoints: {
      root: 'GET /',
      health: 'GET /health',
      api: {
        auth: '/api/auth',
        products: '/api/products',
        sales: '/api/sales',
        dashboard: '/api/dashboard',
        reports: '/api/reports',
        users: '/api/users',
        suppliers: '/api/suppliers',
        purchaseOrders: '/api/purchase-orders'
      }
    }
  });
});

// Error handler
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Supermarket Management System API`);
  console.log(`📍 Server running on http://localhost:${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 API URL: http://localhost:${PORT}/api`);
  console.log(`💚 Health check: http://localhost:${PORT}/health`);
  console.log(`📋 Demo login: admin@supermarket.com / admin123`);
});