import express, { Router } from 'express';
import { PaymentController } from '../controllers/payment.controller';

const router = Router();

// PhonePe V2 Standard Checkout (Web) & Android SDK Order Creation
router.post('/create-order', PaymentController.createOrder);
router.post('/sdk-order', PaymentController.createSdkOrder);

// Live PhonePe V2 Order Status Check & Verification (auto-fulfills atomically in MongoDB on COMPLETED)
router.get('/status/:merchantOrderId', PaymentController.checkOrderStatus);
router.post('/verify', PaymentController.verifyPayment);

// PhonePe Redirect Callback (GET/POST after user completes payment on PhonePe PayPage)
router.get('/callback', PaymentController.handleCallback);
router.post('/callback', express.urlencoded({ extended: true }), PaymentController.handleCallback);

// PhonePe Server-to-Server Webhook (raw body registered in backend/app.ts)
router.post('/webhook', PaymentController.handleWebhook);

export default router;
