import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { DollarSign, ShoppingCart, Package, Users, TrendingUp, AlertTriangle } from 'lucide-react';
import { dashboardService } from '../services/api';
import { useSettings } from '../context/SettingsContext';
import StatCard from '../components/dashboard/StatCard';
import SalesChart from '../components/dashboard/SalesChart';
import TopProducts from '../components/dashboard/TopProducts';

const DashboardPage = () => {
  const [period, setPeriod] = useState('week');
  const { formatCurrency, formatNumber } = useSettings();

  // Fetch dashboard stats
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: dashboardService.getStats,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch sales chart data
  const { data: chartData } = useQuery({
    queryKey: ['salesChart', period],
    queryFn: () => dashboardService.getSalesChart(period),
  });

  // Fetch top products
  const { data: topProducts } = useQuery({
    queryKey: ['topProducts'],
    queryFn: () => dashboardService.getTopProducts(5),
  });

  if (statsLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-screen">
        <div className="spinner-lg"></div>
      </div>
    );
  }

  const statsData = [
    { 
      title: 'Today\'s Revenue', 
      value: formatCurrency(stats?.todaySales?.total || 0), 
      icon: DollarSign, 
      color: 'text-green-600',
      change: 12,
      changeType: 'up'
    },
    { 
      title: 'Today\'s Orders', 
      value: formatNumber(stats?.todayOrders || 0), 
      icon: ShoppingCart, 
      color: 'text-blue-600',
      change: 8,
      changeType: 'up'
    },
    { 
      title: 'Total Products', 
      value: formatNumber(stats?.totalProducts || 0), 
      icon: Package, 
      color: 'text-purple-600',
      change: -2,
      changeType: 'down'
    },
    { 
      title: 'Low Stock Items', 
      value: formatNumber(stats?.lowStockCount || 0), 
      icon: AlertTriangle, 
      color: 'text-orange-600',
      change: 5,
      changeType: 'up'
    },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-between items-center"
      >
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">
            Welcome back! Here's what's happening today.
          </p>
        </div>
        <div className="flex gap-3">
          <select 
            className="input-field w-32"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="year">This Year</option>
          </select>
          <button className="btn-primary">
            Export Report
          </button>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statsData.map((stat, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <StatCard {...stat} />
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-2"
        >
          <SalesChart data={chartData} period={period} />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <TopProducts data={topProducts || []} />
        </motion.div>
      </div>
    </div>
  );
};

export default DashboardPage;