import { useQuery } from '@tanstack/react-query';
import { TrendingUp, Package } from 'lucide-react';
import { dashboardService } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';

const TopProducts = () => {
  const { formatCurrency } = useSettings();

  // Fetch real top products from backend
  const { data: productsResponse, isLoading, error } = useQuery({
    queryKey: ['topProducts'],
    queryFn: async () => {
      const response = await dashboardService.getTopProducts(10);
      console.log('Top products API response:', response);
      return response;
    },
    refetchInterval: 30000,
  });

  // Extract products array from the response
  let products = [];
  if (productsResponse) {
    if (Array.isArray(productsResponse)) {
      products = productsResponse;
    } else if (productsResponse.data && Array.isArray(productsResponse.data)) {
      products = productsResponse.data;
    } else if (productsResponse.data && productsResponse.data.data && Array.isArray(productsResponse.data.data)) {
      products = productsResponse.data.data;
    } else {
      console.warn('Unexpected top products structure:', productsResponse);
      products = [];
    }
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Top Selling Products</h3>
          <TrendingUp className="w-5 h-5 text-green-600" />
        </div>
        <div className="space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center justify-between p-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gray-200 rounded-lg animate-pulse"></div>
                <div>
                  <div className="h-4 w-32 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-3 w-20 bg-gray-200 rounded mt-1 animate-pulse"></div>
                </div>
              </div>
              <div className="text-right">
                <div className="h-4 w-16 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-3 w-12 bg-gray-200 rounded mt-1 animate-pulse"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Top Selling Products</h3>
          <TrendingUp className="w-5 h-5 text-green-600" />
        </div>
        <div className="text-center py-8">
          <p className="text-red-500 text-sm">Failed to load products</p>
          <button 
            onClick={() => window.location.reload()} 
            className="mt-2 text-primary-600 text-sm hover:underline"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!products || products.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Top Selling Products</h3>
          <TrendingUp className="w-5 h-5 text-green-600" />
        </div>
        <div className="text-center py-8">
          <p className="text-gray-500 text-sm">No sales data available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Top Selling Products</h3>
        <TrendingUp className="w-5 h-5 text-green-600" />
      </div>
      <div className="space-y-4">
        {products.slice(0, 5).map((product, index) => (
          <div key={product.id || index} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
                <Package className="w-4 h-4 text-primary-600" />
              </div>
              <div>
                <p className="font-medium text-gray-900 truncate max-w-[120px]">{product.name}</p>
                <p className="text-xs text-gray-500">{product.category || 'Uncategorized'}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-semibold text-gray-900">{formatCurrency(product.totalRevenue || product.sales || 0)}</p>
              <p className={`text-xs ${(product.growth || 0) > 0 ? 'text-green-600' : (product.growth || 0) < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                {(product.growth || 0) > 0 ? '+' : ''}{product.growth || 0}%
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TopProducts;