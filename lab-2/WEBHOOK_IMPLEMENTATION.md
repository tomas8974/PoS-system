## Webhook Implementation Summary

### Overview
The webhook system has been fully implemented in the Payment Service to handle Stripe payment events asynchronously. This enables real-time payment confirmation and order status updates without the frontend needing to constantly poll for payment results.

### Key Components

#### 1. **StripeConfiguration** (`config/StripeConfiguration.java`)
- Initializes the Stripe SDK with the API key from environment variables
- Runs on application startup to configure Stripe globally
- Ensures all Stripe API calls use the correct authentication key

#### 2. **PaymentServiceImpl Webhook Handler** (`payment/service/PaymentServiceImpl.java`)

##### **processWebhook(String payload, String signature)**
Main entry point for all webhook events from Stripe.

Steps:
1. **Signature Verification** - Verifies that the webhook truly came from Stripe using the webhook secret and signature header
2. **Event Type Parsing** - Extracts the event type (e.g., `payment_intent.succeeded`)
3. **Event Routing** - Routes to appropriate handler based on event type
4. **Error Handling** - Logs errors without throwing (Stripe may retry)

Supported Events:
- `payment_intent.succeeded` - Payment completed successfully
- `payment_intent.payment_failed` - Payment failed
- `charge.refunded` - Refund processed

##### **handlePaymentIntentSucceeded(Event event)**
Processes successful card payments.

Steps:
1. Extracts PaymentIntent from webhook event
2. Retrieves orderId from payment metadata
3. **Idempotent Handling** - Checks if payment already processed via gatewayRefId (prevents duplicate charges)
4. Creates OrderPayment record with:
   - Payment method: CARD
   - Gateway reference (Stripe ID)
   - Amount in cents
   - Status: CAPTURED
5. Updates Order payment status

##### **updateOrderPaymentStatus(Order order)**
Updates the order's payment status based on total paid vs. order total.

Currently supports:
- PAID: When payments have been captured
- (TODO) PARTIALLY_PAID: When total paid < order total
- (TODO) UNPAID: When no payments

#### 3. **PaymentController Webhook Endpoint** (`payment/controller/PaymentController.java`)
```
POST /api/payments/webhook
- Receives raw payload and Stripe-Signature header
- Forwards to PaymentService.processWebhook()
- Returns 200 OK to acknowledge receipt
```

### Payment Methods Implemented

#### Cash Payment
```
POST /api/payments/cash/{orderId}
- Creates OrderPayment with method=CASH
- Status immediately set to CAPTURED
- Updates order payment status
```

#### Card Payment (Stripe)
```
POST /api/payments/intent
- Creates Stripe PaymentIntent
- Returns client_secret to frontend for card tokenization
- Frontend completes payment with Stripe
- Webhook receives notification automatically
```

### Idempotent Processing
The webhook handler is **idempotent** - it can safely process the same event multiple times without creating duplicate payments:
- Uses `gatewayRefId` (Stripe Payment Intent ID) as unique identifier
- Checks if payment already exists before creating new record
- Logs duplicate attempts but doesn't fail

### Configuration
Required environment variables in `.env`:
```env
STRIPE_API_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

These must be configured in application.properties as:
```properties
stripe.api.key=${STRIPE_API_KEY}
stripe.webhook.secret=${STRIPE_WEBHOOK_SECRET}
```

### Database Schema
Payments are stored in `order_payments` table:
- `id` - UUID primary key
- `order_id` - Foreign key to orders
- `payment_method` - CARD, CASH, GIFT_CARD
- `gateway_ref_id` - Stripe Payment Intent ID (null for cash)
- `amount_cents` - Amount in cents
- `status` - AUTHORIZED, CAPTURED, FAILED
- `created_at` - Timestamp

### Error Handling
- Webhook signature verification failures are logged and rejected
- Event deserialization failures are logged but don't fail the request
- Stripe may retry failed webhooks - idempotent design handles this
- Database transaction rollback on any error

### Testing Webhook Locally
1. Get webhook signing secret from Stripe dashboard
2. Use Stripe CLI to forward webhook events:
```bash
stripe listen --forward-to localhost:8080/api/payments/webhook
```
3. Trigger test events:
```bash
stripe trigger payment_intent.succeeded
```

### Future Enhancements
1. **Gift Card Payments** - Validate gift card balance and track deductions
2. **Refund Processing** - Handle refund webhook events and track refund status
3. **Payment Reconciliation** - Periodic audit of webhook vs. database consistency
4. **Webhook Retry Logic** - Automatic retry for failed webhook processing
5. **Order Total Calculation** - Link with pricing service to calculate totals
6. **Event Logging** - Store all webhook events for audit trail
