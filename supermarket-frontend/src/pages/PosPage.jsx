import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  CreditCard, 
  Wallet, 
  Smartphone,
  X,
  ShoppingBag,
  Percent,
  CheckCircle,
  Loader2,
  Phone,
  Send
} from 'lucide-react';
import toast from 'react-hot-toast';
import { productService, saleService } from '../services/api';
import { useSettings } from '../context/SettingsContext';
import api from '../services/api';

const PosPage = () => {
  const [cart, setCart] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showMobileMoneyModal, setShowMobileMoneyModal] = useState(false);
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState('percentage');
  const [mobileMoneyDetails, setMobileMoneyDetails] = useState({
    provider: 'M-Pesa',
    phoneNumber: '',
    amount: 0
  });
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [checkoutRequestId, setCheckoutRequestId] = useState(null);
  const searchInputRef = useRef(null);
  const queryClient = useQueryClient();
  const { formatCurrency, convertToUSD, settings } = useSettings();

  // Fetch real products from backend (prices are in USD)
  const { data: productsResponse, isLoading: productsLoading, error: productsError } = useQuery({
    queryKey: ['products'],
    queryFn: async () => {
      const response = await productService.getAll({ isActive: true });
      return response.data?.data || [];
    },
    refetchInterval: 10000,
  });

  const products = Array.isArray(productsResponse) ? productsResponse : [];

  // Get unique categories from real products
  const categories = [
    { id: 'all', name: 'All' },
    ...new Map(products.map(p => [p.category, { id: p.category, name: p.category }])).values()
  ];

  // Create sale mutation
  const createSale = useMutation({
    mutationFn: (saleData) => saleService.create(saleData),
    onSuccess: () => {
      queryClient.invalidateQueries(['dashboardStats']);
      queryClient.invalidateQueries(['salesChart']);
      queryClient.invalidateQueries(['topProducts']);
      queryClient.invalidateQueries(['products']);
      setPaymentProcessing(false);
      setPaymentSuccess(true);
      setTimeout(() => {
        setPaymentSuccess(false);
        setShowMobileMoneyModal(false);
        setCart([]);
        setDiscount(0);
        setMobileMoneyDetails({ provider: 'M-Pesa', phoneNumber: '', amount: 0 });
      }, 3000);
      toast.success('Payment completed successfully!');
    },
    onError: (error) => {
      console.error('Sale error:', error);
      setPaymentProcessing(false);
      toast.error(error.response?.data?.message || 'Failed to process sale');
    }
  });

  // M-Pesa STK Push API call
  const initiateMpesaPayment = async (phoneNumber, amount) => {
    try {
      // Format phone number to international format (e.g., 2547XXXXXXXX)
      let formattedPhone = phoneNumber.replace(/\D/g, '');
      if (formattedPhone.startsWith('0')) {
        formattedPhone = '254' + formattedPhone.substring(1);
      }
      if (!formattedPhone.startsWith('254')) {
        formattedPhone = '254' + formattedPhone;
      }

      const response = await api.post('/payment/mpesa/stkpush', {
        phoneNumber: formattedPhone,
        amount: Math.round(amount),
        accountReference: `POS-${Date.now()}`,
        transactionDesc: 'Payment for supermarket purchase'
      });

      return response.data;
    } catch (error) {
      console.error('M-Pesa payment initiation error:', error);
      throw error;
    }
  };

  // Airtel Money payment simulation (replace with actual Airtel API)
  const initiateAirtelPayment = async (phoneNumber, amount) => {
    try {
      // Format phone number
      let formattedPhone = phoneNumber.replace(/\D/g, '');
      if (formattedPhone.startsWith('0')) {
        formattedPhone = '256' + formattedPhone.substring(1);
      }

      // Simulate Airtel API call - Replace with actual Airtel Money API
      // For production, you would use Airtel's API endpoint
      const response = await api.post('/payment/airtel/request', {
        phoneNumber: formattedPhone,
        amount: Math.round(amount),
        reference: `POS-${Date.now()}`
      });

      return response.data;
    } catch (error) {
      console.error('Airtel payment initiation error:', error);
      throw error;
    }
  };

  const processMobileMoneyPayment = async (e) => {
    e.preventDefault();
    
    if (!mobileMoneyDetails.phoneNumber || mobileMoneyDetails.phoneNumber.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }
    
    setPaymentProcessing(true);
    
    try {
      let paymentResponse;
      
      if (mobileMoneyDetails.provider === 'M-Pesa') {
        // Initiate M-Pesa STK Push
        paymentResponse = await initiateMpesaPayment(
          mobileMoneyDetails.phoneNumber,
          total
        );
        setCheckoutRequestId(paymentResponse.CheckoutRequestID);
        toast.success(`Payment initiated! Check your phone ${mobileMoneyDetails.phoneNumber} for the STK Push`);
        
        // Poll for payment status
        const pollInterval = setInterval(async () => {
          try {
            const statusResponse = await api.post('/payment/mpesa/status', {
              checkoutRequestID: paymentResponse.CheckoutRequestID
            });
            
            if (statusResponse.data.ResultCode === '0') {
              // Payment successful
              clearInterval(pollInterval);
              const saleData = {
                items: cart.map(item => ({
                  productId: item.id,
                  quantity: item.quantity,
                  price: item.price
                })),
                paymentMethod: 'MOBILE_MONEY',
                discount,
                discountType: discountType.toUpperCase(),
                subtotal: subtotal,
                tax: tax,
                total: total,
                mobileMoneyDetails: {
                  provider: mobileMoneyDetails.provider,
                  phoneNumber: mobileMoneyDetails.phoneNumber,
                  transactionId: statusResponse.data.MpesaReceiptNumber,
                  checkoutRequestId: paymentResponse.CheckoutRequestID
                }
              };
              createSale.mutate(saleData);
            } else if (statusResponse.data.ResultCode !== '1037') {
              // Payment failed
              clearInterval(pollInterval);
              setPaymentProcessing(false);
              toast.error(statusResponse.data.ResultDesc || 'Payment failed');
            }
          } catch (error) {
            console.error('Status check error:', error);
          }
        }, 3000);
        
        // Stop polling after 60 seconds
        setTimeout(() => {
          clearInterval(pollInterval);
          if (paymentProcessing) {
            setPaymentProcessing(false);
            toast.error('Payment timeout. Please try again.');
          }
        }, 60000);
        
      } else if (mobileMoneyDetails.provider === 'Airtel Money') {
        // Initiate Airtel Money payment
        paymentResponse = await initiateAirtelPayment(
          mobileMoneyDetails.phoneNumber,
          total
        );
        toast.success(`Payment initiated! Check your phone ${mobileMoneyDetails.phoneNumber}`);
        
        // For Airtel, you would similarly poll for status
        setTimeout(async () => {
          const saleData = {
            items: cart.map(item => ({
              productId: item.id,
              quantity: item.quantity,
              price: item.price
            })),
            paymentMethod: 'MOBILE_MONEY',
            discount,
            discountType: discountType.toUpperCase(),
            subtotal: subtotal,
            tax: tax,
            total: total,
            mobileMoneyDetails: {
              provider: mobileMoneyDetails.provider,
              phoneNumber: mobileMoneyDetails.phoneNumber,
              transactionId: paymentResponse.transactionId
            }
          };
          createSale.mutate(saleData);
        }, 5000);
      } else {
        // T-Kash or other providers
        toast.info(`${mobileMoneyDetails.provider} integration coming soon`);
        setPaymentProcessing(false);
      }
      
    } catch (error) {
      console.error('Payment initiation error:', error);
      setPaymentProcessing(false);
      toast.error(error.response?.data?.message || 'Failed to initiate payment');
    }
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.barcode?.includes(searchTerm);
    const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const addToCart = (product) => {
    if (product.stock <= 0) {
      toast.error(`${product.name} is out of stock!`);
      return;
    }
    
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.id === product.id);
      if (existingItem) {
        if (existingItem.quantity >= product.stock) {
          toast.error(`Only ${product.stock} ${product.name} available in stock!`);
          return prevCart;
        }
        return prevCart.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.price }
            : item
        );
      }
      return [...prevCart, { 
        ...product, 
        quantity: 1, 
        total: product.price,
        productId: product.id
      }];
    });
  };

  const updateQuantity = (productId, delta) => {
    setCart(prevCart => {
      const item = prevCart.find(i => i.id === productId);
      if (!item) return prevCart;
      
      const newQuantity = item.quantity + delta;
      
      if (newQuantity <= 0) {
        return prevCart.filter(i => i.id !== productId);
      }
      
      if (newQuantity > item.stock) {
        toast.error(`Only ${item.stock} ${item.name} available in stock!`);
        return prevCart;
      }
      
      return prevCart.map(i =>
        i.id === productId
          ? { ...i, quantity: newQuantity, total: newQuantity * i.price }
          : i
      );
    });
  };

  const removeItem = (productId) => {
    setCart(prevCart => prevCart.filter(i => i.id !== productId));
  };

  const subtotal = cart.reduce((sum, item) => sum + item.total, 0);
  const discountAmount = discountType === 'percentage' ? (subtotal * discount / 100) : discount;
  const taxableAmount = subtotal - discountAmount;
  const tax = taxableAmount * (settings.taxRate / 100);
  const total = taxableAmount + tax;

  const handlePayment = () => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }
    setShowPaymentModal(true);
  };

  const handleMobileMoneyClick = () => {
    setShowPaymentModal(false);
    setMobileMoneyDetails({
      ...mobileMoneyDetails,
      amount: total
    });
    setShowMobileMoneyModal(true);
  };

  const processPayment = async (paymentMethod) => {
    if (paymentMethod === 'MOBILE_MONEY') {
      handleMobileMoneyClick();
      return;
    }
    
    const saleData = {
      items: cart.map(item => ({
        productId: item.id,
        quantity: item.quantity,
        price: item.price
      })),
      paymentMethod: paymentMethod,
      discount,
      discountType: discountType.toUpperCase(),
      subtotal: subtotal,
      tax: tax,
      total: total
    };

    createSale.mutate(saleData);
    setShowPaymentModal(false);
  };

  const handleBarcodeScan = (e) => {
    if (e.key === 'Enter' && searchTerm) {
      const scannedProduct = products.find(p => p.barcode === searchTerm);
      if (scannedProduct) {
        addToCart(scannedProduct);
        setSearchTerm('');
      } else {
        toast.error('Product not found');
      }
    }
  };

  useEffect(() => {
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, []);

  if (productsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="spinner-lg"></div>
      </div>
    );
  }

  if (productsError) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600 mb-4">Failed to load products</p>
          <button onClick={() => window.location.reload()} className="btn-primary">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 mb-2">No products found</p>
          <p className="text-sm text-gray-400">Please add products to your inventory first</p>
        </div>
      </div>
    );
  }

  const getProductIcon = (category) => {
    const icons = {
      'Dairy': '🥛', 'Bakery': '🍞', 'Meat': '🍗', 'Grains': '🍚',
      'Beverages': '🥤', 'Snacks': '🍟', 'Fruits': '🍎', 'Vegetables': '🥬',
      'Household': '🧴', 'Personal Care': '🧼', 'Baby': '🍼', 'Pet': '🐕'
    };
    return icons[category] || '📦';
  };

  return (
    <div className="h-screen flex bg-gray-100">
      {/* Left Side - Products Grid */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="bg-white shadow-sm p-4">
          <div className="flex gap-4 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search by name or scan barcode..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={handleBarcodeScan}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-lg"
              />
            </div>
          </div>
          
          <div className="flex gap-2 overflow-x-auto pb-2">
            {categories.map(category => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`px-4 py-2 rounded-lg whitespace-nowrap transition-all ${
                  selectedCategory === category.id
                    ? 'bg-primary-600 text-white shadow-md'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredProducts.map(product => (
              <motion.button
                key={product.id}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => addToCart(product)}
                disabled={product.stock === 0}
                className={`bg-white rounded-xl shadow-md p-4 text-center hover:shadow-xl transition-all ${
                  product.stock === 0 ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                <div className="text-4xl mb-2">{getProductIcon(product.category)}</div>
                <h3 className="font-semibold text-gray-900 truncate">{product.name}</h3>
                <p className="text-primary-600 font-bold mt-1">{formatCurrency(product.price)}</p>
                <p className="text-xs text-gray-500 mt-1">Stock: {product.stock}</p>
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Side - Cart */}
      <div className="w-96 bg-white shadow-xl flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-primary-600" />
            <h2 className="text-lg font-semibold">Current Sale</h2>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <AnimatePresence>
            {cart.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No items in cart</p>
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map(item => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="bg-gray-50 rounded-lg p-3"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-medium text-gray-900">{item.name}</h3>
                        <p className="text-sm text-gray-600">{formatCurrency(item.price)} each</p>
                      </div>
                      <button onClick={() => removeItem(item.id)} className="text-red-500 hover:text-red-700">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <button onClick={() => updateQuantity(item.id, -1)} className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center hover:bg-gray-300">
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-8 text-center font-semibold">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.id, 1)} className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center hover:bg-gray-300">
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                      <span className="font-semibold text-gray-900">{formatCurrency(item.total)}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
        </div>

        {cart.length > 0 && (
          <div className="border-t border-gray-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Percent className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-600">Discount</span>
              </div>
              <div className="flex items-center gap-2">
                <select value={discountType} onChange={(e) => setDiscountType(e.target.value)} className="text-sm border rounded px-2 py-1">
                  <option value="percentage">%</option>
                  <option value="fixed">Fixed</option>
                </select>
                <input type="number" value={discount} onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)} className="w-20 px-2 py-1 border rounded text-right" min="0" />
              </div>
            </div>
            <div className="flex justify-between text-sm"><span>Subtotal:</span><span>{formatCurrency(subtotal)}</span></div>
            {discount > 0 && <div className="flex justify-between text-sm text-green-600"><span>Discount:</span><span>-{formatCurrency(discountAmount)}</span></div>}
            <div className="flex justify-between text-sm"><span>Tax ({settings.taxRate}%):</span><span>{formatCurrency(tax)}</span></div>
            <div className="flex justify-between text-xl font-bold pt-2 border-t"><span>Total:</span><span>{formatCurrency(total)}</span></div>
            <button onClick={handlePayment} disabled={createSale.isPending} className="w-full bg-primary-600 text-white py-3 rounded-lg font-semibold hover:bg-primary-700 transition-all">
              {createSale.isPending ? 'Processing...' : 'Checkout'}
            </button>
          </div>
        )}
      </div>

      {/* Payment Method Modal */}
      <AnimatePresence>
        {showPaymentModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="bg-white rounded-2xl p-6 max-w-md w-full mx-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold">Payment Method</h3>
                <button onClick={() => setShowPaymentModal(false)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
              </div>
              <div className="mb-6"><p className="text-gray-600">Total Amount:</p><p className="text-3xl font-bold text-primary-600">{formatCurrency(total)}</p></div>
              <div className="space-y-3">
                <button onClick={() => processPayment('CASH')} className="w-full flex items-center gap-3 p-4 border-2 border-gray-200 rounded-lg hover:border-primary-600 hover:bg-primary-50">
                  <Wallet className="w-6 h-6 text-green-600" /><div><p className="font-semibold">Cash</p><p className="text-sm text-gray-500">Pay with cash</p></div>
                </button>
                <button onClick={() => processPayment('CARD')} className="w-full flex items-center gap-3 p-4 border-2 border-gray-200 rounded-lg hover:border-primary-600 hover:bg-primary-50">
                  <CreditCard className="w-6 h-6 text-blue-600" /><div><p className="font-semibold">Card</p><p className="text-sm text-gray-500">Credit/Debit card</p></div>
                </button>
                <button onClick={() => processPayment('MOBILE_MONEY')} className="w-full flex items-center gap-3 p-4 border-2 border-gray-200 rounded-lg hover:border-primary-600 hover:bg-primary-50">
                  <Smartphone className="w-6 h-6 text-purple-600" /><div><p className="font-semibold">Mobile Money</p><p className="text-sm text-gray-500">M-Pesa, Airtel Money, etc.</p></div>
                </button>
              </div>
              <button onClick={() => setShowPaymentModal(false)} className="w-full mt-4 py-2 text-gray-600">Cancel</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Money Payment Modal */}
      <AnimatePresence>
        {showMobileMoneyModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="bg-white rounded-2xl p-6 max-w-md w-full mx-4">
              {paymentSuccess ? (
                <div className="text-center py-8">
                  <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Payment Successful!</h3>
                  <p className="text-gray-600">Your transaction has been completed successfully.</p>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold">Mobile Money Payment</h3>
                    <button onClick={() => setShowMobileMoneyModal(false)} disabled={paymentProcessing} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
                  </div>
                  <div className="mb-6"><p className="text-gray-600">Total Amount:</p><p className="text-3xl font-bold text-primary-600">{formatCurrency(total)}</p></div>
                  <form onSubmit={processMobileMoneyPayment} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Select Provider</label>
                      <select value={mobileMoneyDetails.provider} onChange={(e) => setMobileMoneyDetails({ ...mobileMoneyDetails, provider: e.target.value })} className="input-field" disabled={paymentProcessing} required>
                        <option value="M-Pesa">M-Pesa</option>
                        <option value="Airtel Money">Airtel Money</option>
                        <option value="T-Kash">T-Kash</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input type="tel" value={mobileMoneyDetails.phoneNumber} onChange={(e) => setMobileMoneyDetails({ ...mobileMoneyDetails, phoneNumber: e.target.value })} className="input-field pl-10" placeholder="07XX XXX XXX" disabled={paymentProcessing} required />
                      </div>
                      <p className="text-xs text-gray-500 mt-1">You will receive a payment prompt on this number</p>
                    </div>
                    {paymentProcessing && (
                      <div className="bg-blue-50 rounded-lg p-4">
                        <div className="flex items-center gap-3">
                          <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                          <div><p className="text-sm font-medium text-blue-800">Payment Initiated</p><p className="text-xs text-blue-600">Check your phone for the STK Push</p></div>
                        </div>
                      </div>
                    )}
                    <button type="submit" disabled={paymentProcessing} className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                      {paymentProcessing ? <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</> : <><Send className="w-5 h-5" /> Pay with {mobileMoneyDetails.provider}</>}
                    </button>
                    <button type="button" onClick={() => setShowMobileMoneyModal(false)} className="w-full mt-2 py-2 text-gray-600" disabled={paymentProcessing}>Cancel</button>
                  </form>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PosPage;