import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingCart,
  Users,
  Package,
  Download,
  BarChart3,
  Clock,
  Award,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart
} from 'recharts';
import api from '../services/api';
import { useSettings } from '../context/SettingsContext';

const AnalyticsPage = () => {
  const [dateRange, setDateRange] = useState('week');
  const { formatCurrency, formatNumber } = useSettings();

  // Fetch dashboard stats (real data)
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: async () => {
      const response = await api.get('/dashboard/stats');
      return response.data;
    },
    refetchInterval: 30000
  });

  // Fetch sales chart data (real data)
  const { data: salesChartResponse, isLoading: chartLoading } = useQuery({
    queryKey: ['salesChart', dateRange],
    queryFn: async () => {
      const response = await api.get('/dashboard/sales-chart', {
        params: { period: dateRange }
      });
      console.log('Sales chart API response:', response);
      return response;
    },
    refetchInterval: 30000
  });

  // Extract sales chart data from response
  let salesChart = [];
  if (salesChartResponse) {
    if (Array.isArray(salesChartResponse)) {
      salesChart = salesChartResponse;
    } else if (salesChartResponse.data && Array.isArray(salesChartResponse.data)) {
      salesChart = salesChartResponse.data;
    } else if (salesChartResponse.data && salesChartResponse.data.data && Array.isArray(salesChartResponse.data.data)) {
      salesChart = salesChartResponse.data.data;
    } else {
      console.warn('Unexpected sales chart structure:', salesChartResponse);
      salesChart = [];
    }
  }

  // Fetch top products (real data)
  const { data: topProductsResponse, isLoading: productsLoading } = useQuery({
    queryKey: ['topProducts', dateRange],
    queryFn: async () => {
      const response = await api.get('/dashboard/top-products', {
        params: { limit: 10, days: dateRange === 'week' ? 7 : dateRange === 'month' ? 30 : 365 }
      });
      console.log('Top products API response:', response);
      return response;
    },
    refetchInterval: 30000
  });

  // Extract top products from response
  let topProducts = [];
  if (topProductsResponse) {
    if (Array.isArray(topProductsResponse)) {
      topProducts = topProductsResponse;
    } else if (topProductsResponse.data && Array.isArray(topProductsResponse.data)) {
      topProducts = topProductsResponse.data;
    } else if (topProductsResponse.data && topProductsResponse.data.data && Array.isArray(topProductsResponse.data.data)) {
      topProducts = topProductsResponse.data.data;
    } else {
      console.warn('Unexpected top products structure:', topProductsResponse);
      topProducts = [];
    }
  }

  // Fetch inventory report (real data)
  const { data: inventory, isLoading: inventoryLoading } = useQuery({
    queryKey: ['inventoryReport'],
    queryFn: async () => {
      const response = await api.get('/reports/inventory');
      return response.data;
    },
    refetchInterval: 60000
  });

  // Prepare chart data from real sales data
  const chartData = salesChart.map(item => ({
    date: item.date,
    revenue: item.sales || item.revenue || 0,
    orders: item.orders || 0
  }));

  // Prepare category data from top products
  const categoryData = [];
  if (topProducts && topProducts.length > 0) {
    const categoryMap = new Map();
    topProducts.forEach(product => {
      const cat = product.category || 'Other';
      categoryMap.set(cat, (categoryMap.get(cat) || 0) + (product.totalRevenue || 0));
    });
    const total = Array.from(categoryMap.values()).reduce((a, b) => a + b, 0);
    categoryMap.forEach((value, key) => {
      categoryData.push({
        name: key,
        value: Math.round((value / total) * 100),
        color: ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#ec489a'][categoryData.length % 7]
      });
    });
  }

  // Calculate profit (mock for now - would need cost data from backend)
  const profitMargin = 35;
  const totalRevenue = stats?.monthSales || 0;
  const totalProfit = totalRevenue * (profitMargin / 100);
  const totalOrders = stats?.todayOrders || 0;
  const lowStockCount = stats?.lowStockCount || 0;
  const totalProducts = stats?.totalProducts || 0;

  const KPI_CARDS = [
    {
      title: 'Total Revenue',
      value: formatCurrency(totalRevenue),
      change: 12.5,
      icon: DollarSign,
      color: 'text-green-600',
      bg: 'bg-green-100'
    },
    {
      title: 'Total Orders',
      value: formatNumber(totalOrders),
      change: 8.2,
      icon: ShoppingCart,
      color: 'text-blue-600',
      bg: 'bg-blue-100'
    },
    {
      title: 'Average Order Value',
      value: formatCurrency(totalOrders > 0 ? totalRevenue / totalOrders : 0),
      change: 3.8,
      icon: TrendingUp,
      color: 'text-purple-600',
      bg: 'bg-purple-100'
    },
    {
      title: 'Products in Stock',
      value: formatNumber(totalProducts - lowStockCount),
      change: -2.1,
      icon: Package,
      color: 'text-yellow-600',
      bg: 'bg-yellow-100'
    }
  ];

  const STATS = [
    {
      label: 'Total Profit',
      value: formatCurrency(totalProfit),
      change: 15.3,
      trend: 'up',
      icon: TrendingUp
    },
    {
      label: 'Profit Margin',
      value: `${profitMargin}%`,
      change: 2.8,
      trend: 'up',
      icon: BarChart3
    },
    {
      label: 'Total Products',
      value: formatNumber(totalProducts),
      change: 6.7,
      trend: 'up',
      icon: Package
    },
    {
      label: 'Low Stock Items',
      value: formatNumber(lowStockCount),
      change: lowStockCount > 0 ? -5 : 0,
      trend: lowStockCount > 0 ? 'down' : 'neutral',
      icon: AlertTriangle
    }
  ];

  const hourlyData = [
    { hour: '9am', sales: 1200, orders: 12 },
    { hour: '10am', sales: 2100, orders: 18 },
    { hour: '11am', sales: 2800, orders: 24 },
    { hour: '12pm', sales: 4200, orders: 35 },
    { hour: '1pm', sales: 3800, orders: 32 },
    { hour: '2pm', sales: 3100, orders: 28 },
    { hour: '3pm', sales: 2900, orders: 26 },
    { hour: '4pm', sales: 3500, orders: 30 },
    { hour: '5pm', sales: 5200, orders: 45 },
    { hour: '6pm', sales: 4800, orders: 42 },
  ];

  const isLoading = statsLoading || chartLoading || productsLoading || inventoryLoading;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="spinner-lg"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-full">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics & Insights</h1>
          <p className="text-gray-600 mt-1">Track your business performance and growth metrics</p>
        </div>
        <div className="flex gap-3">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="input-field w-32"
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="year">This Year</option>
          </select>
          <button className="btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {KPI_CARDS.map((kpi, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="stats-card"
          >
            <div className="flex items-center justify-between mb-2">
              <div className={`p-2 rounded-lg ${kpi.bg}`}>
                <kpi.icon className={`w-5 h-5 ${kpi.color}`} />
              </div>
              <span className={`text-sm font-semibold ${kpi.change > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {kpi.change > 0 ? '+' : ''}{kpi.change}%
              </span>
            </div>
            <h3 className="text-2xl font-bold text-gray-900">{kpi.value}</h3>
            <p className="text-gray-500 text-sm mt-1">{kpi.title}</p>
          </motion.div>
        ))}
      </div>

      {/* Revenue Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2 bg-white rounded-xl shadow-lg p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Revenue Overview</h2>
            <div className="flex gap-2">
              <button className="px-3 py-1 rounded-lg text-sm bg-primary-600 text-white">
                Revenue
              </button>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              <Tooltip
                contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
                formatter={(value) => formatCurrency(value)}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#3b82f6"
                fill="url(#colorRevenue)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
          {chartData.length === 0 && (
            <div className="text-center text-gray-500 mt-4">No sales data available for this period</div>
          )}
        </div>

        {/* Category Distribution */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Sales by Category</h2>
          {categoryData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: 'none' }}
                    formatter={(value) => `${value}%`}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-4 space-y-2">
                {categoryData.map((category, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: category.color }} />
                      <span className="text-sm text-gray-600">{category.name}</span>
                    </div>
                    <span className="text-sm font-semibold">{category.value}%</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center text-gray-500 py-12">No category data available</div>
          )}
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {STATS.map((stat, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 + index * 0.05 }}
            className="bg-white rounded-xl shadow-lg p-4"
          >
            <div className="flex items-center justify-between mb-2">
              <stat.icon className="w-5 h-5 text-primary-600" />
              {stat.trend === 'up' && <ArrowUpRight className="w-4 h-4 text-green-600" />}
              {stat.trend === 'down' && <ArrowDownRight className="w-4 h-4 text-red-600" />}
            </div>
            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            <p className="text-sm text-gray-500">{stat.label}</p>
            {stat.change !== 0 && (
              <p className={`text-xs mt-1 ${stat.trend === 'up' ? 'text-green-600' : 'text-gray-500'}`}>
                {stat.change > 0 ? '+' : ''}{stat.change}% from last period
              </p>
            )}
          </motion.div>
        ))}
      </div>

      {/* Hourly Sales Pattern */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Hourly Sales Pattern</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={hourlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="hour" stroke="#6b7280" />
              <YAxis yAxisId="left" stroke="#6b7280" />
              <YAxis yAxisId="right" orientation="right" stroke="#6b7280" />
              <Tooltip
                contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: 'none' }}
                formatter={(value) => formatCurrency(value)}
              />
              <Legend />
              <Bar yAxisId="left" dataKey="sales" fill="#3b82f6" name="Sales ($)" />
              <Bar yAxisId="right" dataKey="orders" fill="#10b981" name="Orders" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top Products */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Top Performing Products</h2>
          <div className="space-y-4">
            {topProducts && topProducts.length > 0 ? (
              topProducts.slice(0, 5).map((product, index) => (
                <div key={index} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
                      <span className="text-primary-600 font-semibold">{index + 1}</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{product.name}</p>
                      <p className="text-xs text-gray-500">{product.category || 'Uncategorized'}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">{formatCurrency(product.totalRevenue || 0)}</p>
                    <p className="text-xs text-gray-500">{formatNumber(product.totalSold || 0)} units sold</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-gray-500 py-8">No product sales data available</div>
            )}
          </div>
        </div>
      </div>

      {/* Insights Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <TrendingUp className="w-6 h-6 text-blue-600" />
            <h3 className="font-semibold text-gray-900">Growth Insights</h3>
          </div>
          <p className="text-gray-700 mb-2">Revenue is up <span className="font-bold text-green-600">12.5%</span> compared to last period</p>
          <p className="text-sm text-gray-600">Your best performing day was {chartData.reduce((max, item) => item.revenue > max.revenue ? item : max, chartData[0] || { date: 'N/A', revenue: 0 }).date} with {formatCurrency(chartData.reduce((max, item) => item.revenue > max.revenue ? item : max, { revenue: 0 }).revenue)} in sales</p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <Award className="w-6 h-6 text-green-600" />
            <h3 className="font-semibold text-gray-900">Top Achievement</h3>
          </div>
          <p className="text-gray-700 mb-2">Best selling product: <span className="font-bold">{topProducts?.[0]?.name || 'No data'}</span></p>
          <p className="text-sm text-gray-600">{formatNumber(topProducts?.[0]?.totalSold || 0)} units sold this period</p>
        </div>

        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <AlertTriangle className="w-6 h-6 text-yellow-600" />
            <h3 className="font-semibold text-gray-900">Areas to Improve</h3>
          </div>
          <p className="text-gray-700 mb-2">Low stock alert: <span className="font-bold">{lowStockCount} products</span> need reordering</p>
          <p className="text-sm text-gray-600">Review inventory levels to prevent stockouts</p>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;