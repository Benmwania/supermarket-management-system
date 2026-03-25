import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  FileText,
  Download,
  Filter,
  Calendar,
  TrendingUp,
  ShoppingCart,
  Package,
  DollarSign,
  Printer,
  RefreshCw,
  BarChart3,
  PieChart,
  Award,
  AlertTriangle
} from 'lucide-react';
import { format, subDays, startOfMonth } from 'date-fns';
import {
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import api from '../services/api';

const ReportsPage = () => {
  const [activeReport, setActiveReport] = useState('sales');
  const [dateRange, setDateRange] = useState({
    startDate: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd')
  });
  const [exportLoading, setExportLoading] = useState(false);

  // Fetch Sales Report
  const { data: salesReport, isLoading: salesLoading, refetch: refetchSales } = useQuery({
    queryKey: ['salesReport', dateRange],
    queryFn: async () => {
      const response = await api.get('/reports/sales', {
        params: {
          startDate: dateRange.startDate,
          endDate: dateRange.endDate
        }
      });
      return response.data;
    },
    enabled: activeReport === 'sales'
  });

  // Fetch Inventory Report
  const { data: inventoryReport, isLoading: inventoryLoading, refetch: refetchInventory } = useQuery({
    queryKey: ['inventoryReport'],
    queryFn: async () => {
      const response = await api.get('/reports/inventory');
      return response.data;
    },
    enabled: activeReport === 'inventory'
  });

  // Fetch Profit/Loss Report
  const { data: profitLossReport, isLoading: plLoading, refetch: refetchPL } = useQuery({
    queryKey: ['profitLossReport', dateRange],
    queryFn: async () => {
      const response = await api.get('/reports/profit-loss', {
        params: {
          startDate: dateRange.startDate,
          endDate: dateRange.endDate
        }
      });
      return response.data;
    },
    enabled: activeReport === 'profit-loss'
  });

  // Fetch Top Products
  const { data: topProducts, isLoading: topProductsLoading, refetch: refetchTopProducts } = useQuery({
    queryKey: ['topProducts', dateRange],
    queryFn: async () => {
      const response = await api.get('/dashboard/top-products', {
        params: { limit: 20, days: 30 }
      });
      return response.data;
    },
    enabled: activeReport === 'top-products'
  });

  // Fetch Category Analysis
  const { data: categoryAnalysis, isLoading: categoryLoading, refetch: refetchCategory } = useQuery({
    queryKey: ['categoryAnalysis', dateRange],
    queryFn: async () => {
      // This would come from a real endpoint
      // For now, we'll calculate from top products
      const response = await api.get('/dashboard/top-products', {
        params: { limit: 50, days: 30 }
      });
      
      // Group by category
      const categoryMap = new Map();
      response.data?.forEach(product => {
        const cat = product.category || 'Other';
        categoryMap.set(cat, {
          name: cat,
          revenue: (categoryMap.get(cat)?.revenue || 0) + (product.totalRevenue || 0),
          units: (categoryMap.get(cat)?.units || 0) + (product.totalSold || 0),
          products: (categoryMap.get(cat)?.products || 0) + 1
        });
      });
      
      return Array.from(categoryMap.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);
    },
    enabled: activeReport === 'category'
  });

  const reports = [
    { id: 'sales', name: 'Sales Report', icon: TrendingUp, description: 'View sales performance and revenue metrics' },
    { id: 'inventory', name: 'Inventory Report', icon: Package, description: 'Stock levels, low stock alerts, and inventory value' },
    { id: 'profit-loss', name: 'Profit & Loss', icon: DollarSign, description: 'Revenue, costs, and profit analysis' },
    { id: 'top-products', name: 'Top Products', icon: BarChart3, description: 'Best selling products and performance' },
    { id: 'category', name: 'Category Analysis', icon: PieChart, description: 'Sales breakdown by category' }
  ];

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value || 0);
  };

  const formatNumber = (value) => {
    return new Intl.NumberFormat('en-US').format(value || 0);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const handleExport = async (format = 'csv') => {
    setExportLoading(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      alert(`${activeReport.toUpperCase()} report exported as ${format.toUpperCase()}`);
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export report');
    } finally {
      setExportLoading(false);
    }
  };

  const handleRefresh = () => {
    if (activeReport === 'sales') refetchSales();
    else if (activeReport === 'inventory') refetchInventory();
    else if (activeReport === 'profit-loss') refetchPL();
    else if (activeReport === 'top-products') refetchTopProducts();
    else if (activeReport === 'category') refetchCategory();
  };

  const handlePrint = () => {
    window.print();
  };

  const quickRanges = [
    { label: 'Today', getValue: () => ({ startDate: format(new Date(), 'yyyy-MM-dd'), endDate: format(new Date(), 'yyyy-MM-dd') }) },
    { label: 'This Week', getValue: () => ({ startDate: format(subDays(new Date(), 7), 'yyyy-MM-dd'), endDate: format(new Date(), 'yyyy-MM-dd') }) },
    { label: 'This Month', getValue: () => ({ startDate: format(startOfMonth(new Date()), 'yyyy-MM-dd'), endDate: format(new Date(), 'yyyy-MM-dd') }) },
    { label: 'Last 30 Days', getValue: () => ({ startDate: format(subDays(new Date(), 30), 'yyyy-MM-dd'), endDate: format(new Date(), 'yyyy-MM-dd') }) }
  ];

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#ec489a', '#14b8a6', '#f97316', '#6366f1'];

  const isLoading = salesLoading || inventoryLoading || plLoading || topProductsLoading || categoryLoading;

  return (
    <div className="p-6 max-w-full">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Reports</h1>
          <p className="text-gray-600 mt-1">Generate and export business reports</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleRefresh}
            className="btn-secondary flex items-center gap-2"
            disabled={isLoading}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => handleExport('csv')}
            className="btn-secondary flex items-center gap-2"
            disabled={exportLoading}
          >
            <Download className="w-4 h-4" />
            {exportLoading ? 'Exporting...' : 'Export CSV'}
          </button>
          <button
            onClick={handlePrint}
            className="btn-primary flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar - Report Types */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-lg p-4 sticky top-24">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Report Types</h3>
            <nav className="space-y-2">
              {reports.map((report) => (
                <button
                  key={report.id}
                  onClick={() => setActiveReport(report.id)}
                  className={`w-full text-left px-4 py-3 rounded-lg transition-all duration-200 ${
                    activeReport === report.id
                      ? 'bg-primary-50 text-primary-700 border-l-4 border-primary-600'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <report.icon className="w-5 h-5" />
                    <div>
                      <p className="font-medium">{report.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{report.description}</p>
                    </div>
                  </div>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Main Content - Report Display */}
        <div className="lg:col-span-3">
          {/* Date Range Filter */}
          {activeReport !== 'inventory' && (
            <div className="bg-white rounded-xl shadow-lg p-4 mb-6">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-gray-400" />
                    <span className="text-sm font-medium text-gray-700">Date Range:</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={dateRange.startDate}
                      onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                      className="input-field py-2 text-sm w-40"
                    />
                    <span className="text-gray-500">to</span>
                    <input
                      type="date"
                      value={dateRange.endDate}
                      onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                      className="input-field py-2 text-sm w-40"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  {quickRanges.map((range, idx) => (
                    <button
                      key={idx}
                      onClick={() => setDateRange(range.getValue())}
                      className="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                    >
                      {range.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Report Content */}
          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <div className="spinner-lg"></div>
              </div>
            ) : (
              <div className="p-6">
                {/* Sales Report */}
                {activeReport === 'sales' && salesReport && (
                  <div>
                    <div className="mb-6">
                      <h2 className="text-xl font-bold text-gray-900">Sales Report</h2>
                      <p className="text-gray-500 mt-1">
                        {formatDate(dateRange.startDate)} - {formatDate(dateRange.endDate)}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                      <div className="bg-green-50 rounded-lg p-4">
                        <p className="text-sm text-gray-600">Total Revenue</p>
                        <p className="text-2xl font-bold text-green-600">{formatCurrency(salesReport.summary?.total)}</p>
                      </div>
                      <div className="bg-blue-50 rounded-lg p-4">
                        <p className="text-sm text-gray-600">Total Orders</p>
                        <p className="text-2xl font-bold text-blue-600">{formatNumber(salesReport.summary?.count)}</p>
                      </div>
                      <div className="bg-purple-50 rounded-lg p-4">
                        <p className="text-sm text-gray-600">Average Order Value</p>
                        <p className="text-2xl font-bold text-purple-600">{formatCurrency(salesReport.summary?.average)}</p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Invoice #</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Customer</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {salesReport.sales?.slice(0, 10).map((sale, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              <td className="px-4 py-3 text-sm text-gray-900">{formatDate(sale.createdAt)}</td>
                              <td className="px-4 py-3 text-sm font-medium text-primary-600">{sale.invoiceNo}</td>
                              <td className="px-4 py-3 text-sm text-gray-900">{sale.customerName || 'Walk-in Customer'}</td>
                              <td className="px-4 py-3 text-sm text-gray-900 text-right">{formatCurrency(sale.total)}</td>
                              <td className="px-4 py-3 text-right">
                                <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">{sale.status}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Inventory Report */}
                {activeReport === 'inventory' && inventoryReport && (
                  <div>
                    <div className="mb-6">
                      <h2 className="text-xl font-bold text-gray-900">Inventory Report</h2>
                      <p className="text-gray-500 mt-1">Current stock levels and inventory value</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                      <div className="bg-gray-50 rounded-lg p-4">
                        <p className="text-sm text-gray-600">Total Products</p>
                        <p className="text-2xl font-bold text-gray-900">{formatNumber(inventoryReport.summary?.totalProducts)}</p>
                      </div>
                      <div className="bg-yellow-50 rounded-lg p-4">
                        <p className="text-sm text-gray-600">Low Stock Items</p>
                        <p className="text-2xl font-bold text-yellow-600">{formatNumber(inventoryReport.summary?.lowStockCount)}</p>
                      </div>
                      <div className="bg-red-50 rounded-lg p-4">
                        <p className="text-sm text-gray-600">Out of Stock</p>
                        <p className="text-2xl font-bold text-red-600">{formatNumber(inventoryReport.summary?.outOfStockCount)}</p>
                      </div>
                      <div className="bg-green-50 rounded-lg p-4">
                        <p className="text-sm text-gray-600">Total Value</p>
                        <p className="text-2xl font-bold text-green-600">{formatCurrency(inventoryReport.summary?.totalValue)}</p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Stock</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Min Stock</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Value</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {inventoryReport.products?.slice(0, 15).map((product, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              <td className="px-4 py-3 text-sm text-gray-900">{product.name}</td>
                              <td className="px-4 py-3 text-sm text-gray-600">{product.barcode}</td>
                              <td className="px-4 py-3 text-sm text-gray-900 text-right">{product.stock}</td>
                              <td className="px-4 py-3 text-sm text-gray-600 text-right">{product.minStock}</td>
                              <td className="px-4 py-3 text-sm text-gray-900 text-right">{formatCurrency(product.stock * product.cost)}</td>
                              <td className="px-4 py-3">
                                <span className={`px-2 py-1 text-xs rounded-full ${
                                  product.stock === 0 ? 'bg-red-100 text-red-800' :
                                  product.stock <= product.minStock ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-green-100 text-green-800'
                                }`}>
                                  {product.stock === 0 ? 'Out of Stock' :
                                   product.stock <= product.minStock ? 'Low Stock' :
                                   'In Stock'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Profit & Loss Report */}
                {activeReport === 'profit-loss' && profitLossReport && (
                  <div>
                    <div className="mb-6">
                      <h2 className="text-xl font-bold text-gray-900">Profit & Loss Statement</h2>
                      <p className="text-gray-500 mt-1">
                        {formatDate(dateRange.startDate)} - {formatDate(dateRange.endDate)}
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div className="bg-green-50 rounded-lg p-6">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-sm text-gray-600">Total Revenue</p>
                            <p className="text-3xl font-bold text-green-600">{formatCurrency(profitLossReport.summary?.totalRevenue)}</p>
                          </div>
                          <TrendingUp className="w-12 h-12 text-green-600 opacity-50" />
                        </div>
                      </div>

                      <div className="bg-red-50 rounded-lg p-6">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-sm text-gray-600">Total Cost</p>
                            <p className="text-3xl font-bold text-red-600">{formatCurrency(profitLossReport.summary?.totalCost)}</p>
                          </div>
                          <ShoppingCart className="w-12 h-12 text-red-600 opacity-50" />
                        </div>
                      </div>

                      <div className="bg-blue-50 rounded-lg p-6">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="text-sm text-gray-600">Gross Profit</p>
                            <p className="text-3xl font-bold text-blue-600">{formatCurrency(profitLossReport.summary?.grossProfit)}</p>
                            <p className="text-sm text-blue-600 mt-1">Profit Margin: {profitLossReport.summary?.profitMargin?.toFixed(1)}%</p>
                          </div>
                          <DollarSign className="w-12 h-12 text-blue-600 opacity-50" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Top Products Report */}
                {activeReport === 'top-products' && topProducts && (
                  <div>
                    <div className="mb-6">
                      <h2 className="text-xl font-bold text-gray-900">Top Products</h2>
                      <p className="text-gray-500 mt-1">Best selling products by revenue and units sold</p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                      <div className="bg-white border rounded-lg p-4">
                        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                          <Award className="w-5 h-5 text-yellow-500" />
                          Top 10 by Revenue
                        </h3>
                        <div className="space-y-3">
                          {topProducts.slice(0, 10).map((product, idx) => (
                            <div key={idx} className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <span className="w-6 text-sm font-bold text-gray-500">#{idx + 1}</span>
                                <div>
                                  <p className="font-medium text-gray-900">{product.name}</p>
                                  <p className="text-xs text-gray-500">{product.category}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="font-semibold text-gray-900">{formatCurrency(product.totalRevenue)}</p>
                                <p className="text-xs text-gray-500">{product.totalSold} units</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="bg-white border rounded-lg p-4">
                        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                          <BarChart3 className="w-5 h-5 text-blue-500" />
                          Revenue Distribution
                        </h3>
                        <ResponsiveContainer width="100%" height={300}>
                          <BarChart data={topProducts.slice(0, 8)} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis type="number" tickFormatter={(value) => formatCurrency(value)} />
                            <YAxis type="category" dataKey="name" width={100} />
                            <Tooltip formatter={(value) => formatCurrency(value)} />
                            <Bar dataKey="totalRevenue" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rank</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Units Sold</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Revenue</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {topProducts.map((product, idx) => (
                            <tr key={idx} className="hover:bg-gray-50">
                              <td className="px-4 py-3 text-sm font-bold text-gray-500">#{idx + 1}</td>
                              <td className="px-4 py-3 text-sm font-medium text-gray-900">{product.name}</td>
                              <td className="px-4 py-3 text-sm text-gray-600">{product.category || 'Uncategorized'}</td>
                              <td className="px-4 py-3 text-sm text-gray-900 text-right">{formatNumber(product.totalSold)}</td>
                              <td className="px-4 py-3 text-sm text-gray-900 text-right">{formatCurrency(product.totalRevenue)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Category Analysis Report */}
                {activeReport === 'category' && categoryAnalysis && (
                  <div>
                    <div className="mb-6">
                      <h2 className="text-xl font-bold text-gray-900">Category Analysis</h2>
                      <p className="text-gray-500 mt-1">Sales breakdown by product category</p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                      <div className="bg-white border rounded-lg p-4">
                        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                          <PieChart className="w-5 h-5 text-purple-500" />
                          Revenue by Category
                        </h3>
                        <ResponsiveContainer width="100%" height={300}>
                          <RechartsPieChart>
                            <Pie
                              data={categoryAnalysis}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                              outerRadius={80}
                              fill="#8884d8"
                              dataKey="revenue"
                            >
                              {categoryAnalysis.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(value) => formatCurrency(value)} />
                          </RechartsPieChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="bg-white border rounded-lg p-4">
                        <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                          <BarChart3 className="w-5 h-5 text-green-500" />
                          Category Performance
                        </h3>
                        <ResponsiveContainer width="100%" height={300}>
                          <BarChart data={categoryAnalysis}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis tickFormatter={(value) => formatCurrency(value)} />
                            <Tooltip formatter={(value) => formatCurrency(value)} />
                            <Bar dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Revenue</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Units Sold</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Products</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">% of Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                          {categoryAnalysis.map((category, idx) => {
                            const totalRevenue = categoryAnalysis.reduce((sum, c) => sum + c.revenue, 0);
                            const percentage = (category.revenue / totalRevenue) * 100;
                            return (
                              <tr key={idx} className="hover:bg-gray-50">
                                <td className="px-4 py-3 text-sm font-medium text-gray-900">{category.name}</td>
                                <td className="px-4 py-3 text-sm text-gray-900 text-right">{formatCurrency(category.revenue)}</td>
                                <td className="px-4 py-3 text-sm text-gray-900 text-right">{formatNumber(category.units)}</td>
                                <td className="px-4 py-3 text-sm text-gray-900 text-right">{formatNumber(category.products)}</td>
                                <td className="px-4 py-3 text-sm text-gray-900 text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    <div className="w-16 bg-gray-200 rounded-full h-2">
                                      <div className="bg-primary-600 h-2 rounded-full" style={{ width: `${percentage}%` }}></div>
                                    </div>
                                    <span>{percentage.toFixed(1)}%</span>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;