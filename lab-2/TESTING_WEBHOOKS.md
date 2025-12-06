## Webhook Testing Guide

### Prerequisites
1. **Stripe Account** - Create at https://stripe.com
2. **Stripe CLI** - Download from https://stripe.com/docs/stripe-cli
3. **Backend Running** - Application running on `http://localhost:8080`

### Step 1: Get Stripe Credentials

1. Log into Stripe Dashboard: https://dashboard.stripe.com
2. Navigate to **Developers** → **API Keys**
3. Copy your **Secret Key** (starts with `sk_test_`)
4. Navigate to **Developers** → **Webhooks**
5. Copy your **Signing Secret** (starts with `whsec_`)

### Step 2: Configure Environment Variables

Update `.env` with your credentials:
```env
STRIPE_API_KEY=sk_test_YOUR_ACTUAL_SECRET_KEY
STRIPE_WEBHOOK_SECRET=whsec_YOUR_ACTUAL_SIGNING_SECRET
VITE_STRIPE_PUBLIC_KEY=pk_test_YOUR_ACTUAL_PUBLIC_KEY
```

### Step 3: Start the Backend

```bash
cd lab-2/backend
./mvnw.cmd spring-boot:run
```

The backend should start on `http://localhost:8080`

### Step 4: Forward Webhooks with Stripe CLI

Open a **new terminal** and run:

```bash
stripe listen --forward-to localhost:8080/api/payments/webhook
```

This command will:
- Output a Signing Secret (starting with `whsec_`)
- Forward all events from Stripe to your local webhook endpoint
- Display each event as it's received

**Important:** Copy the signing secret and update your `.env` file if different from dashboard.

### Step 5: Test Payment Intent Creation

#### Using cURL:
```bash
curl -X POST http://localhost:8080/api/payments/intent \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "orderId": "550e8400-e29b-41d4-a716-446655440000",
    "amountCents": 5000
  }'
```

Response should include:
```json
{
  "id": "pi_1234567890",
  "clientSecret": "pi_1234567890_secret_abcdef",
  "status": "requires_payment_method"
}
```

### Step 6: Trigger Webhook Events

In **another terminal**, trigger test events:

#### Success Event:
```bash
stripe trigger payment_intent.succeeded
```

Check the Stripe CLI terminal - you should see:
```
> event -> payment_intent.succeeded [evt_1234567890]
```

Check the backend console/logs - you should see:
```
INFO  Processing Stripe webhook event: payment_intent.succeeded
INFO  Successfully processed payment intent pi_1234567890 for order 550e8400-e29b-41d4-a716-446655440000
```

#### Failed Payment Event:
```bash
stripe trigger payment_intent.payment_failed
```

#### Refund Event:
```bash
stripe trigger charge.refunded
```

### Step 7: Verify Payment in Database

Connect to your database and check the `order_payments` table:

```sql
SELECT * FROM order_payments 
WHERE order_id = '550e8400-e29b-41d4-a716-446655440000'
ORDER BY created_at DESC;
```

You should see:
- `payment_method`: 'CARD'
- `gateway_ref_id`: The Stripe Payment Intent ID (starts with `pi_`)
- `amount_cents`: 5000
- `status`: 'CAPTURED'

### Step 8: Test Idempotent Processing

Trigger the same payment_intent.succeeded event again:

```bash
stripe trigger payment_intent.succeeded
```

Check the logs - you should see:
```
INFO  Payment for intent pi_1234567890 already processed, skipping
```

**No duplicate payment** should be created in the database. ✓

### Step 9: Test Cash Payment

```bash
curl -X POST http://localhost:8080/api/payments/cash/550e8400-e29b-41d4-a716-446655440000 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "amountCents": 3000
  }'
```

Response:
```json
{
  "id": "payment-uuid",
  "orderId": "550e8400-e29b-41d4-a716-446655440000",
  "paymentMethod": "CASH",
  "amountCents": 3000,
  "status": "CAPTURED",
  "createdAt": "2024-12-06T10:30:00"
}
```

Check database - payment should have:
- `payment_method`: 'CASH'
- `gateway_ref_id`: NULL
- `status`: 'CAPTURED'

### Common Issues

#### Issue: "Invalid webhook signature"
- **Cause**: Webhook secret doesn't match
- **Fix**: Use `stripe listen` output secret or verify in Stripe Dashboard

#### Issue: "Event deserialization failed"
- **Cause**: Old Stripe CLI version or event format mismatch
- **Fix**: Update Stripe CLI: `stripe update`

#### Issue: "Order not found" error
- **Cause**: Order ID in metadata doesn't exist in database
- **Fix**: Use a valid order UUID created in the system

#### Issue: Webhook events not being received
- **Cause**: Port 8080 not accessible from localhost or firewall issue
- **Fix**: Verify backend is running and accessible at `http://localhost:8080`

#### Issue: Duplicate payments still created
- **Cause**: `gatewayRefId` is null
- **Fix**: Check that Stripe PaymentIntent metadata contains orderId

### Advanced Testing

#### Test With Real Card (Test Mode)
1. Use Stripe test card: `4242 4242 4242 4242`
2. Use any future expiry date and any CVC
3. Complete the payment flow in your frontend
4. Webhook will automatically receive payment_intent.succeeded

#### Monitor All Webhooks
```bash
stripe logs tail
```

This shows all webhook attempts and responses.

#### Create Custom Events
```bash
stripe events create --type payment_intent.succeeded
```

### Debugging

Enable verbose logging in application.properties:
```properties
logging.level.com.sales.pos_system=DEBUG
logging.level.com.stripe=DEBUG
```

Then rebuild and run:
```bash
./mvnw.cmd clean spring-boot:run
```

### Webhook Delivery Guarantees

Stripe's webhook delivery model:
- **Exactly-once attempted**: Each event sent multiple times if needed
- **Idempotent processing**: We check for duplicates using `gatewayRefId`
- **Retry policy**: Stripe retries for 3 days if we don't return 200 OK
- **Timeout**: Must return within 30 seconds

Our implementation:
- ✓ Verifies signature (prevents spoofing)
- ✓ Processes events idempotently
- ✓ Always returns 200 OK (even if processing fails)
- ✓ Logs all processing for debugging
