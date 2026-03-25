const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const mpesaService = require('../services/mpesa.service');

// Initiate M-Pesa STK Push
router.post('/mpesa/stkpush', authenticateToken, async (req, res) => {
  try {
    const { phoneNumber, amount, accountReference, transactionDesc } = req.body;
    
    const result = await mpesaService.stkPush(
      phoneNumber,
      amount,
      accountReference,
      transactionDesc
    );
    
    res.json({
      success: true,
      CheckoutRequestID: result.CheckoutRequestID,
      ResponseCode: result.ResponseCode,
      ResponseDescription: result.ResponseDescription,
      CustomerMessage: result.CustomerMessage
    });
  } catch (error) {
    console.error('Payment error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Check payment status
router.post('/mpesa/status', authenticateToken, async (req, res) => {
  try {
    const { checkoutRequestID } = req.body;
    const result = await mpesaService.queryStatus(checkoutRequestID);
    
    res.json({
      success: true,
      ResultCode: result.ResultCode,
      ResultDesc: result.ResultDesc,
      CheckoutRequestID: result.CheckoutRequestID,
      MpesaReceiptNumber: result.CallbackMetadata?.Item?.find(
        item => item.Name === 'MpesaReceiptNumber'
      )?.Value
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// M-Pesa Callback (webhook)
router.post('/mpesa/callback', async (req, res) => {
  console.log('📞 M-Pesa Callback:', JSON.stringify(req.body, null, 2));
  
  const callbackData = req.body;
  const resultCode = callbackData.Body?.stkCallback?.ResultCode;
  const resultDesc = callbackData.Body?.stkCallback?.ResultDesc;
  const checkoutRequestID = callbackData.Body?.stkCallback?.CheckoutRequestID;
  const mpesaReceiptNumber = callbackData.Body?.stkCallback?.CallbackMetadata?.Item?.find(
    item => item.Name === 'MpesaReceiptNumber'
  )?.Value;

  if (resultCode === 0) {
    console.log(`✅ Payment successful! Receipt: ${mpesaReceiptNumber}`);
  } else {
    console.log(`❌ Payment failed: ${resultDesc}`);
  }

  res.json({ ResultCode: 0, ResultDesc: 'Success' });
});

module.exports = router;