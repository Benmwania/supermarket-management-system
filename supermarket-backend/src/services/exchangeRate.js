// Exchange rates (you can use a real API like exchangerate-api.com)
// For now, we'll use fixed rates for demonstration
const EXCHANGE_RATES = {
  USD: 1,
  KES: 130, // 1 USD = 130 KES
  EUR: 0.92,
  GBP: 0.79
};

// You can replace this with a real API call
export const getExchangeRate = async (fromCurrency, toCurrency) => {
  if (fromCurrency === toCurrency) return 1;
  
  // For production, use a real API:
  // const response = await fetch(`https://api.exchangerate-api.com/v4/latest/${fromCurrency}`);
  // const data = await response.json();
  // return data.rates[toCurrency];
  
  // For now, use fixed rates
  const rate = EXCHANGE_RATES[toCurrency] / EXCHANGE_RATES[fromCurrency];
  return rate;
};

export const convertCurrency = (amount, fromCurrency, toCurrency) => {
  if (!amount) return 0;
  if (fromCurrency === toCurrency) return amount;
  
  const rate = EXCHANGE_RATES[toCurrency] / EXCHANGE_RATES[fromCurrency];
  return amount * rate;
};