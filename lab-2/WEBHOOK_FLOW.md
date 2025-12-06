# Webhook Flow Architecture

## Payment Intent Creation Flow

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        PAYMENT INTENT CREATION                          │
└─────────────────────────────────────────────────────────────────────────┘

Frontend                    Backend                    Stripe
   │                           │                          │
   │  POST /intent             │                          │
   ├──────────────────────────→│                          │
   │  {orderId, amount}        │  Create PaymentIntent   │
   │                           ├─────────────────────────→│
   │                           │  metadata: orderId      │
   │                           │                          │
   │                           │  ← PaymentIntent (with  │
   │  ← clientSecret           │    clientSecret)        │
   │────────────────────────────│                          │
   │                           │                          │
   │  Complete Payment                                    │
   │  (with clientSecret)      │                          │
   │═════════════════════════════════════════════════────→│
   │                           │                          │
   │                           │  ← Webhook Event       │
   │                           │←──────────────────────── │
   │                           │  payment_intent.       │
   │                           │  succeeded             │
```

## Webhook Processing Flow

```
┌────────────────────────────────────────────────────────────────────┐
│                    WEBHOOK VERIFICATION & PROCESSING               │
└────────────────────────────────────────────────────────────────────┘

Stripe Webhook         PaymentController      PaymentService
    │                        │                       │
    │ POST /webhook          │                       │
    ├─────────────────────────→ payload +            │
    │ Stripe-Signature       │   signature           │
    │                        │                       │
    │                        │ processWebhook()      │
    │                        ├──────────────────────→│
    │                        │                       │
    │                        │  1. Verify Signature  │
    │                        │  ├──────────────────→ Webhook.verify()
    │                        │  ←──────────────────  ✓ Valid
    │                        │                       │
    │                        │  2. Parse Event Type  │
    │                        │                       │
    │                        │  3. Route to Handler  │
    │                        │  switch(eventType)    │
    │                        │      ↓                │
    │                        │  handlePaymentIntent- │
    │                        │  Succeeded(event)     │
    │                        │  ├──────────────────→│
    │                        │  │ 1. Extract metadata│
    │                        │  │ 2. Get orderId     │
    │                        │  │ 3. Check idempotent│
    │                        │  │ 4. Create payment  │
    │                        │  │ 5. Update order    │
    │                        │  │ 6. Save to DB      │
    │                        │  ←──────────────────  ✓
    │                        │                       │
    │ ← 200 OK               │ 200 OK                │
    │────────────────────────┤←──────────────────────
    │ (Webhook acknowledged) │
    │                        │
```

## Idempotent Processing

```
┌────────────────────────────────────────────────────────────────────┐
│            DUPLICATE PREVENTION (Idempotent Processing)             │
└────────────────────────────────────────────────────────────────────┘

First Occurrence:
  Event: payment_intent.succeeded [pi_abc123]
    ↓
  Query DB: SELECT * WHERE gateway_ref_id = 'pi_abc123'
    ↓
  No record found
    ↓
  ✓ CREATE new OrderPayment
  ✓ Save to database

Duplicate Occurrence (Stripe retries):
  Event: payment_intent.succeeded [pi_abc123]
    ↓
  Query DB: SELECT * WHERE gateway_ref_id = 'pi_abc123'
    ↓
  Record already exists!
    ↓
  ✓ LOG: "Payment already processed, skipping"
  ✓ NO DUPLICATE CREATED
```

## Data Flow Through System

```
┌─────────────────────────────────────────────────────────────────────┐
│                   COMPLETE DATA FLOW DIAGRAM                        │
└─────────────────────────────────────────────────────────────────────┘

1. Frontend
   └─ POST /api/payments/intent
      └─ PaymentIntentRequest
         ├─ orderId
         └─ amountCents

2. PaymentController
   └─ createPaymentIntent()
      └─ paymentService.createPaymentIntent()

3. PaymentService
   └─ Order lookup: orderRepository.findById(orderId)
   └─ Stripe API Call:
      ├─ PaymentIntentCreateParams
      │  ├─ amount (in cents)
      │  ├─ currency: "usd"
      │  └─ metadata:
      │     ├─ orderId
      │     └─ merchantId
      └─ Returns: PaymentIntent (with clientSecret)

4. Frontend receives clientSecret
   └─ Initiate payment with Stripe Elements

5. Stripe processes payment
   └─ Generates webhook events

6. Webhook Received
   └─ POST /api/payments/webhook
      ├─ payload (raw JSON)
      └─ Stripe-Signature header

7. PaymentController (webhook)
   └─ paymentService.processWebhook(payload, signature)

8. PaymentService (webhook processing)
   ├─ Verify signature with stripeWebhookSecret
   ├─ Parse event type
   ├─ Route based on event:
   │  ├─ payment_intent.succeeded
   │  │  ├─ Extract PaymentIntent from event
   │  │  ├─ Get orderId from metadata
   │  │  ├─ Check idempotency (gatewayRefId)
   │  │  ├─ Create OrderPayment entity:
   │  │  │  ├─ paymentMethod: CARD
   │  │  │  ├─ gatewayRefId: payment_intent.id
   │  │  │  ├─ amountCents: payment_intent.amount
   │  │  │  └─ status: CAPTURED
   │  │  ├─ Save to database
   │  │  ├─ Update Order.paymentStatus
   │  │  └─ Log success
   │  │
   │  ├─ payment_intent.payment_failed
   │  │  └─ Log failure
   │  │
   │  └─ charge.refunded
   │     └─ Log refund
   │
   └─ Return 200 OK (always)

9. Database Update
   └─ order_payments table:
      ├─ id: UUID
      ├─ order_id: UUID (FK)
      ├─ payment_method: "CARD"
      ├─ gateway_ref_id: "pi_abc123..."
      ├─ amount_cents: 5000
      ├─ status: "CAPTURED"
      └─ created_at: timestamp

10. Order Status Update
    └─ orders table:
       ├─ payment_status: PAID (if fully paid)
       └─ payment_status: PARTIALLY_PAID (if partially paid)
```

## Error Handling Flow

```
┌────────────────────────────────────────────────────────────────────┐
│                      ERROR HANDLING FLOW                            │
└────────────────────────────────────────────────────────────────────┘

Error Scenarios:

1. Invalid Webhook Signature
   └─ Verify signature fails
      └─ Throw SignatureVerificationException
         └─ Log: "Invalid Stripe webhook signature"
            └─ Return 400 Bad Request

2. Event Deserialization Error
   └─ Caught in processWebhook() catch block
      └─ Log error
         └─ DO NOT THROW (Stripe will retry)
            └─ Return 200 OK

3. Order Not Found
   └─ orderRepository.findById() returns empty
      └─ Throw ResourceNotFoundException
         └─ Caught in processWebhook() catch block
            └─ Log warning
               └─ Return 200 OK (no throw)

4. Database Save Failure
   └─ Caught in transaction
      └─ Rollback transaction
         └─ Caught in processWebhook() catch block
            └─ Log error
               └─ Return 200 OK (Stripe will retry)

All webhook methods return 200 OK to prevent Stripe retries
unless signature verification fails (which returns early)
```

## Event Processing Sequence

```
┌────────────────────────────────────────────────────────────────────┐
│               WEBHOOK EVENT PROCESSING SEQUENCE                     │
└────────────────────────────────────────────────────────────────────┘

Time ──→

T=0     Customer completes payment
        │
T=0.1   Stripe creates PaymentIntent (status: succeeded)
        │
T=0.2   Stripe queues webhook event: payment_intent.succeeded
        │
T=0.5   Webhook received by our system
        ├─ Verify signature ✓
        ├─ Parse event type: "payment_intent.succeeded"
        ├─ Extract PaymentIntent
        ├─ Query: is payment already recorded?
        │         └─ NO (first time)
        ├─ Create OrderPayment record
        ├─ Update Order.paymentStatus = PAID
        ├─ Commit transaction
        └─ Return 200 OK

T=0.6   Stripe confirms delivery
        │
T=1.0   (If T=0.5 had failed, Stripe would retry)
        │
        Duplicate event arrives (Stripe retry):
        ├─ Verify signature ✓
        ├─ Parse event type: "payment_intent.succeeded"
        ├─ Extract PaymentIntent
        ├─ Query: is payment already recorded?
        │         └─ YES (same pi_abc123)
        ├─ Log: "Payment already processed, skipping"
        └─ Return 200 OK (no duplicate created)
```
