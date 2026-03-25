import React, { createContext, useState, useContext, useEffect } from 'react';

const SettingsContext = createContext();

// Exchange rates (base currency is USD)
const EXCHANGE_RATES = {
  USD: 1,
  KES: 130,    // 1 USD = 130 KES
  EUR: 0.92,   // 1 USD = 0.92 EUR
  GBP: 0.79    // 1 USD = 0.79 GBP
};

// Function to convert currency
const convertCurrency = (amount, fromCurrency, toCurrency) => {
  if (!amount && amount !== 0) return 0;
  if (fromCurrency === toCurrency) return amount;
  
  // Convert from source currency to USD first, then to target currency
  const amountInUSD = amount / EXCHANGE_RATES[fromCurrency];
  const amountInTarget = amountInUSD * EXCHANGE_RATES[toCurrency];
  
  return amountInTarget;
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within SettingsProvider');
  }
  return context;
};

export const SettingsProvider = ({ children }) => {
  // Base currency is always USD (what's stored in database)
  const BASE_CURRENCY = 'USD';
  
  const [settings, setSettings] = useState({
    displayCurrency: 'USD',  // Changed from 'currency' to 'displayCurrency'
    taxRate: 16,
    dateFormat: 'MM/DD/YYYY',
    timezone: 'America/New_York',
    receiptFooter: 'Thank you for shopping with us!',
    theme: 'light',
    notificationSettings: {
      emailNotifications: true,
      lowStockAlerts: true,
      saleAlerts: true,
      weeklyReports: false,
      promotionalEmails: false
    }
  });

  // Load settings from localStorage on mount
  useEffect(() => {
    const savedSettings = localStorage.getItem('appSettings');
    if (savedSettings) {
      const parsed = JSON.parse(savedSettings);
      // Handle legacy currency field
      if (parsed.currency && !parsed.displayCurrency) {
        parsed.displayCurrency = parsed.currency;
        delete parsed.currency;
        delete parsed.currencySymbol;
      }
      setSettings(prev => ({ ...prev, ...parsed }));
    }
  }, []);

  // Save settings to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('appSettings', JSON.stringify(settings));
  }, [settings]);

  const updateSettings = (newSettings) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  // Format currency with actual conversion from USD to display currency
  const formatCurrency = (amountInUSD) => {
    if (!amountInUSD && amountInUSD !== 0) return `${getCurrencySymbol()}0.00`;
    
    const { displayCurrency } = settings;
    // Convert from USD to display currency
    const convertedAmount = convertCurrency(amountInUSD, BASE_CURRENCY, displayCurrency);
    
    if (displayCurrency === 'KES') {
      return `KES ${convertedAmount.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    
    if (displayCurrency === 'USD') {
      return `$${convertedAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    
    if (displayCurrency === 'EUR') {
      return `€${convertedAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    
    if (displayCurrency === 'GBP') {
      return `£${convertedAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    
    return `${displayCurrency} ${convertedAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Convert a value from display currency to USD (for saving to database)
  const convertToUSD = (amountInDisplayCurrency) => {
    if (!amountInDisplayCurrency && amountInDisplayCurrency !== 0) return 0;
    const { displayCurrency } = settings;
    return convertCurrency(amountInDisplayCurrency, displayCurrency, BASE_CURRENCY);
  };

  // Convert a value from USD to display currency
  const convertFromUSD = (amountInUSD) => {
    if (!amountInUSD && amountInUSD !== 0) return 0;
    const { displayCurrency } = settings;
    return convertCurrency(amountInUSD, BASE_CURRENCY, displayCurrency);
  };

  const formatNumber = (value) => {
    return new Intl.NumberFormat('en-US').format(value || 0);
  };

  const formatDate = (date) => {
    const d = new Date(date);
    const { dateFormat } = settings;
    
    switch (dateFormat) {
      case 'DD/MM/YYYY':
        return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
      case 'YYYY-MM-DD':
        return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
      default:
        return `${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getDate().toString().padStart(2, '0')}/${d.getFullYear()}`;
    }
  };

  const getCurrencySymbol = () => {
    if (settings.displayCurrency === 'KES') return 'KES';
    if (settings.displayCurrency === 'USD') return '$';
    if (settings.displayCurrency === 'EUR') return '€';
    if (settings.displayCurrency === 'GBP') return '£';
    return '$';
  };

  const value = {
    settings,
    updateSettings,
    formatCurrency,
    convertToUSD,    // New: convert from display currency to USD
    convertFromUSD,  // New: convert from USD to display currency
    formatNumber,
    formatDate,
    getCurrencySymbol,
    BASE_CURRENCY,
    exchangeRates: EXCHANGE_RATES
  };

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
};