# API Documentation

## Base URL

- Development: `http://localhost:8080/api`
- Production: `https://api.example.com/api`

## Authentication

### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@admin",
  "password": "123"
}
```

**Response (200 OK):**
```json
{
  "id": "uuid",
  "merchantId": "uuid",
  "email": "admin",
  "fullName": "Admin User",
  "role": "OWNER",
  "employeeType": null,
  "accessToken": "jwt-token",
  "refreshToken": "refresh-token",
  "message": "Login successful"
}
```

**Employee Type Values:** `FOOD_SERVICE`, `BEAUTY_SPA` (null for non-employees)

**Note:** JWT authentication is not yet implemented. Currently all endpoints are publicly accessible.

---

## Users

### Get All Users
```http
GET /api/users?merchantId={merchantId}
```

**Response (200 OK):**
```json
[
  {
    "id": "uuid",
    "email": "employee@example.com",
    "fullName": "John Doe",
    "role": "EMPLOYEE",
    "employeeType": "FOOD_SERVICE",
    "status": "ACTIVE"
  }
]
```

**Employee Types:**
- `FOOD_SERVICE` - Restaurant, catering, food service workers
- `BEAUTY_SPA` - Salon, spa, wellness service workers
- `null` - Non-employee users (OWNER, MANAGER, USER)

### Get User by ID
```http
GET /api/users/{id}
```

### Create User
```http
POST /api/users
Content-Type: application/json

{
  "email": "new@example.com",
  "fullName": "Jane Doe",
  "password": "password123",
  "role": "EMPLOYEE",
  "employeeType": "BEAUTY_SPA",
  "merchantId": "uuid"
}
```

### Update User
```http
PATCH /api/users/{id}
Content-Type: application/json

{
  "fullName": "Updated Name",
  "email": "updated@example.com",
  "employeeType": "FOOD_SERVICE"
}
```

### Delete User
```http
DELETE /api/users/{id}
```
**Note:** Soft delete - sets user status to TERMINATED

---

## Merchants

### Get All Merchants
```http
GET /api/merchants
```

**Response (200 OK):**
```json
[
  {
    "id": "uuid",
    "name": "CPS Admin",
    "email": "admin@cps.com",
    "phone": "+1234567890",
    "plan": "PRO"
  }
]
```

### Get Merchant by ID
```http
GET /api/merchants/{id}
```

### Create Merchant (Not Implemented)
```http
POST /api/merchants
Content-Type: application/json

{
  "name": "New Business",
  "email": "contact@business.com",
  "phone": "+1234567890",
  "plan": "BASIC",
  "ownerUserId": "uuid"
}
```

### Update Merchant (Not Implemented)
```http
PATCH /api/merchants/{id}
Content-Type: application/json

{
  "name": "Updated Name",
  "plan": "PRO"
}
```

### Delete Merchant (Not Implemented)
```http
DELETE /api/merchants/{id}
```

---

## Catalog - Products

### Get All Products
```http
GET /api/catalog/products?merchantId={merchantId}
```

**Response (200 OK):**
```json
[
  {
    "id": "uuid",
    "name": "Premium Hair Gel",
    "sku": "GEL-PRO-001",
    "description": "Professional-grade styling gel",
    "basePrice": 24.99,
    "taxRateId": "uuid",
    "merchantId": "uuid"
  }
]
```

### Get Product by ID (Not Implemented)
```http
GET /api/catalog/products/{id}
```

### Create Product (Not Implemented)
```http
POST /api/catalog/products
Content-Type: application/json

{
  "name": "New Product",
  "sku": "PROD-001",
  "basePrice": 19.99,
  "taxRateId": "uuid",
  "merchantId": "uuid"
}
```

### Update Product (Not Implemented)
```http
PATCH /api/catalog/products/{id}
Content-Type: application/json

{
  "name": "Updated Product",
  "basePrice": 24.99
}
```

---

## Catalog - Services

### Get All Services
```http
GET /api/catalog/services?merchantId={merchantId}
```

**Response (200 OK):**
```json
[
  {
    "id": "uuid",
    "name": "Haircut & Style",
    "description": "Professional haircut with styling",
    "durationMinutes": 45,
    "basePriceCents": 4500,
    "taxRateId": "uuid",
    "merchantId": "uuid"
  }
]
```

### Create Service (Not Implemented)
```http
POST /api/catalog/services
Content-Type: application/json

{
  "name": "New Service",
  "description": "Service description",
  "durationMinutes": 60,
  "basePriceCents": 5000,
  "taxRateId": "uuid",
  "merchantId": "uuid"
}
```

---

## Orders

### Get All Orders
```http
GET /api/orders?merchantId={merchantId}
```

**Response (200 OK):**
```json
[
  {
    "id": "uuid",
    "merchantId": "uuid",
    "createdBy": "uuid",
    "status": "OPEN",
    "paymentStatus": "UNPAID",
    "createdAt": "2025-01-15T10:00:00Z"
  }
]
```

### Get Order by ID
```http
GET /api/orders/{id}
```

### Create Order (Not Implemented)
```http
POST /api/orders
Content-Type: application/json

{
  "merchantId": "uuid",
  "createdBy": "uuid"
}
```

### Add Order Line (Not Implemented)
```http
POST /api/orders/{id}/lines
Content-Type: application/json

{
  "productId": "uuid",
  "quantity": 2
}
```

or for services:
```json
{
  "serviceId": "uuid",
  "employeeId": "uuid",
  "quantity": 1
}
```

### Update Order Status (Not Implemented)
```http
PATCH /api/orders/{id}
Content-Type: application/json

{
  "status": "CLOSED"
}
```

### Delete Order (Not Implemented)
```http
DELETE /api/orders/{id}
```

---

## Payments

### Create Payment Intent (Not Implemented)
```http
POST /api/payments/intent
Content-Type: application/json

{
  "orderId": "uuid",
  "amount": 10000,
  "method": "card"
}
```

**Response (201 Created):**
```json
{
  "id": "uuid",
  "clientSecret": "pi_xxx_secret_xxx",
  "status": "requires_payment_method"
}
```

### Process Webhook (Not Implemented)
```http
POST /api/payments/webhook
Content-Type: application/json

{
  "type": "payment_intent.succeeded",
  "data": { ... }
}
```

---

## Reservations

### Get All Reservations
```http
GET /api/reservations?merchantId={merchantId}
GET /api/reservations?employeeId={employeeId}&date={date}
```

**Response (200 OK):**
```json
[
  {
    "id": "uuid",
    "merchantId": "uuid",
    "serviceId": "uuid",
    "employeeId": "uuid",
    "customerContact": {
      "name": "Jane Customer",
      "phone": "+1234567890",
      "email": "jane@example.com"
    },
    "startTime": "2025-01-15T10:00:00Z",
    "endTime": "2025-01-15T10:45:00Z",
    "status": "BOOKED"
  }
]
```

### Get Reservation by ID
```http
GET /api/reservations/{id}
```

### Check Employee Availability
```http
GET /api/reservations/availability?employeeId={employeeId}&startTime={startTime}&durationMinutes={duration}
```

**Response (200 OK):**
```json
{
  "available": true
}
```

### Create Reservation (Not Implemented)
```http
POST /api/reservations
Content-Type: application/json

{
  "merchantId": "uuid",
  "serviceId": "uuid",
  "employeeId": "uuid",
  "customerContact": {
    "name": "Jane Customer",
    "phone": "+1234567890"
  },
  "startTime": "2025-01-15T10:00:00Z"
}
```

### Update Reservation Status (Not Implemented)
```http
PATCH /api/reservations/{id}
Content-Type: application/json

{
  "status": "COMPLETED"
}
```

### Generate Order from Reservation (Not Implemented)
```http
POST /api/reservations/{id}/generate-order
```

---

## Inventory (PRO Feature)

### Get Stock by Product
```http
GET /api/inventory/product/{productId}
```

**Response (200 OK):**
```json
{
  "id": "uuid",
  "productId": "uuid",
  "merchantId": "uuid",
  "quantityOnHand": 100,
  "reservedQuantity": 5
}
```

### Get Stock by Merchant
```http
GET /api/inventory?merchantId={merchantId}
```

### Reserve Stock
```http
POST /api/inventory/reserve
Content-Type: application/json

{
  "productId": "uuid",
  "quantity": 2
}
```

### Commit Reservation
```http
POST /api/inventory/commit
Content-Type: application/json

{
  "productId": "uuid",
  "quantity": 2
}
```

### Release Reservation
```http
POST /api/inventory/release
Content-Type: application/json

{
  "productId": "uuid",
  "quantity": 2
}
```

### Restock Item
```http
POST /api/inventory/restock
Content-Type: application/json

{
  "productId": "uuid",
  "quantity": 50
}
```

---

## Pricing

### Compute Totals (Not Implemented)
```http
POST /api/pricing/compute
Content-Type: application/json

{
  "items": [
    { "productId": "uuid", "quantity": 2, "price": 1999 },
    { "serviceId": "uuid", "quantity": 1, "price": 4500 }
  ]
}
```

**Response (200 OK):**
```json
{
  "subtotal": 8498,
  "tax": 680,
  "serviceCharge": 0,
  "total": 9178
}
```

### Get Tax Rates (Not Implemented)
```http
GET /api/pricing/tax-rates?merchantId={merchantId}
```

### Create Tax Rate (Not Implemented)
```http
POST /api/pricing/tax-rates
Content-Type: application/json

{
  "merchantId": "uuid",
  "name": "VAT 21%",
  "ratePercent": 21.00,
  "effectiveFrom": "2025-01-01T00:00:00Z"
}
```

---

## Error Responses

All endpoints return standardized error responses:

**400 Bad Request:**
```json
{
  "timestamp": "2025-01-15T10:30:00",
  "status": 400,
  "error": "Bad Request",
  "message": "Invalid input data"
}
```

**401 Unauthorized:**
```json
{
  "timestamp": "2025-01-15T10:30:00",
  "status": 401,
  "error": "Unauthorized",
  "message": "Authentication required"
}
```

**404 Not Found:**
```json
{
  "timestamp": "2025-01-15T10:30:00",
  "status": 404,
  "error": "Not Found",
  "message": "Resource not found with id: xyz"
}
```

**500 Internal Server Error:**
```json
{
  "timestamp": "2025-01-15T10:30:00",
  "status": 500,
  "error": "Internal Server Error",
  "message": "An unexpected error occurred"
}
```

---

## Implementation Status Summary

| Endpoint Group | GET | POST | PATCH | DELETE |
|----------------|-----|------|-------|--------|
| Auth | - | Working | - | - |
| Users | Working | Working | Working | Working |
| Merchants | Working | TODO | TODO | TODO |
| Catalog/Products | Scaffolded | TODO | TODO | - |
| Catalog/Services | Scaffolded | TODO | TODO | - |
| Orders | Scaffolded | TODO | TODO | TODO |
| Payments | - | TODO | - | - |
| Reservations | Working | TODO | TODO | - |
| Inventory | Working | Working | - | - |
| Pricing | - | TODO | - | - |
