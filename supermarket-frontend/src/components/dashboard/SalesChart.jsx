import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Line } from 'recharts';
import { dashboardService } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';

const SalesChart = ({ period = 'week' }) => {
  const { formatCurrency } = useSettings();

  // Fetch real sales chart data from backend
  const { data: chartResponse, isLoading, error } = useQuery({
    queryKey: ['salesChart', period],
    queryFn: async () => {
      const response = await dashboardService.getSalesChart(period);
      console.log('Sales chart API response:', response);
      return response;
    },
    refetchInterval: 30000,
  });

  // Extract the data array from the response
  // The response could be in different formats:
  // - Direct array: response.data
  // - Paginated: response.data.data
  // - Axios response: response.data.data
  let chartData = [];
  if (chartResponse) {
    if (Array.isArray(chartResponse)) {
      chartData = chartResponse;
    } else if (chartResponse.data && Array.isArray(chartResponse.data)) {
      chartData = chartResponse.data;
    } else if (chartResponse.data && chartResponse.data.data && Array.isArray(chartResponse.data.data)) {
      chartData = chartResponse.data.data;
    } else {
      console.warn('Unexpected chart data structure:', chartResponse);
      chartData = [];
    }
  }

  // Format the data for the chart
  const formattedData = chartData.map(item => ({
    date: item.date,
    sales: item.sales || item.revenue || item.total || 0,
    orders: item.orders || item.count || 0
  }));

  // Custom tooltip formatter
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-3">
          <p className="text-sm font-semibold text-gray-900 mb-1">{label}</p>
          <p className="text-sm text-blue-600">
            Sales: {formatCurrency(payload[0]?.value || 0)}
          </p>
          <p className="text-sm text-green-600">
            Orders: {payload[1]?.value || 0}
          </p>
        </div>
      );
    }
    return null;
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Sales Overview</h3>
        <div className="flex items-center justify-center h-[300px]">
          <div className="spinner-lg"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Sales Overview</h3>
        <div className="flex flex-col items-center justify-center h-[300px]">
          <p className="text-red-500 text-sm mb-2">Failed to load sales data</p>
          <button 
            onClick={() => window.location.reload()} 
            className="text-primary-600 text-sm hover:underline"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (formattedData.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Sales Overview</h3>
        <div className="flex flex-col items-center justify-center h-[300px]">
          <p className="text-gray-500 text-sm">No sales data available for this period</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Sales Overview</h3>
        {period && (
          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
            {period === 'week' ? 'Last 7 Days' : period === 'month' ? 'Last 30 Days' : 'Last 12 Months'}
          </span>
        )}
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={formattedData}>
          <defs>
            <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis 
            dataKey="date" 
            stroke="#6b7280" 
            tick={{ fontSize: 12 }}
          />
          <YAxis 
            yAxisId="left" 
            stroke="#6b7280" 
            tick={{ fontSize: 12 }}
            tickFormatter={(value) => formatCurrency(value).replace(/\.00$/, '')}
          />
          <YAxis 
            yAxisId="right" 
            orientation="right" 
            stroke="#6b7280" 
            tick={{ fontSize: 12 }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend />
          <Area 
            yAxisId="left" 
            type="monotone" 
            dataKey="sales" 
            stroke="#3b82f6" 
            fill="url(#colorSales)" 
            name="Sales" 
            strokeWidth={2}
          />
          <Line 
            yAxisId="right" 
            type="monotone" 
            dataKey="orders" 
            stroke="#10b981" 
            name="Orders" 
            strokeWidth={2} 
            dot={{ fill: '#10b981', r: 4 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default SalesChart;