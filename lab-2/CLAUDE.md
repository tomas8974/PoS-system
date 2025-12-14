# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

CPS (Centralized Point of Sales) - A POS and Booking Management system for catering and beauty industries with role-based access control (Admin, Employee, User).

## Tech Stack

- **Frontend**: React 19 + Vite 7, Material-UI 7, React Router 7, Redux Toolkit, Zustand, React Hook Form, Axios
- **Backend**: Spring Boot 3.5.7, Java 21, Maven, PostgreSQL (Supabase), Spring Security, JWT, Stripe SDK, Twilio SDK
- **Database**: Supabase PostgreSQL (Session Pooler)
- **Migrations**: Supabase CLI

## Build & Run Commands

### Database Migrations (Supabase CLI)
```bash
# Link project (one-time)
supabase link --project-ref <project-ref>

# Create new migration
supabase migration new <migration_name>

# Push migrations to database
supabase db push
```

### Docker (Production)
```bash
docker compose up --build     # Build and start all services
docker compose down           # Stop services
docker compose logs -f        # View logs
```

### Frontend (from `/frontend`)
```bash
npm run dev      # Start dev server on port 3000
npm run build    # Production build
npm run lint     # ESLint check
```

### Backend (from `/backend`)
```bash
./mvnw spring-boot:run        # Start on port 8080 (requires .env sourced)
./mvnw clean install          # Build with tests
./mvnw test                   # Run tests only
```

## Architecture

### Frontend Structure
- `src/pages/{admin,employee,user}/` - Role-specific page components
- `src/components/common/` - Reusable UI components
- `src/components/forms/` - Form components
- `src/components/layout/` - Navigation and layout
- `src/routes/AppRouter.jsx` - Route definitions with role-based protection
- `src/context/AuthContext.jsx` - Authentication state management
- `src/api/` - API client files (authApi, userApi, catalogApi, orderApi, paymentApi, merchantApi)
- `src/utils/apiClient.js` - Axios client with JWT interceptors

### Backend Structure
Each domain follows: `entity/`, `repository/`, `service/`, `controller/`, `dto/`

- `user/` - User management, authentication (OWNER, MANAGER, EMPLOYEE roles)
- `merchant/` - Business management, subscription plans (FREE, BASIC, PRO)
- `catalog/` - Products, Services, ProductVariations
- `order/` - Orders, OrderLines, order lifecycle (OPEN, CLOSED, CANCELLED)
- `payment/` - OrderPayments, Refunds, Stripe integration
- `pricing/` - TaxRates (versioned), Discounts, pricing calculations
- `reservation/` - Appointments/bookings for beauty services
- `inventory/` - StockItem tracking (optional, feature-gated by merchant plan)
- `audit/` - ActionLog for audit trail
- `sms/` - Twilio SMS integration (feature-gated by merchant plan)
- `common/` - BaseEntity, enums, exceptions
- `config/` - Security, CORS, JWT, Stripe, Twilio configuration

### Database
- **Supabase PostgreSQL** via Session Pooler (IPv4 compatible)
- Migrations managed via Supabase CLI (`supabase/migrations/`)
- `ddl-auto=validate` - Hibernate validates schema, does not modify

### API Integration
- Frontend uses relative `/api` paths
- nginx proxies `/api/*` to backend on port 8080
- Both containers use `network_mode: host`

## Environment Variables

Required in `.env` at project root:
```bash
# Database (Supabase Session Pooler)
DB_HOST=aws-0-region.pooler.supabase.com
DB_PORT=5432
DB_DATABASE=postgres
DB_USER=postgres.<project-ref>
DB_PASSWORD=<password>

# Stripe
STRIPE_API_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
VITE_STRIPE_PUBLIC_KEY=pk_test_...

# Security
JWT_SECRET=<32+ char secret>

# Twilio SMS
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=<auth_token>
TWILIO_PHONE_NUMBER=+1xxxxxxxxxx
PERSONAL_PHONE_NUMBER=+xxxxxxxxxxx  # For testing SMS

# Frontend
VITE_API_URL=http://localhost:8080/api
```

## Key Design Patterns

- **Versioned Tax Rates**: Tax rates are immutable; new versions created for changes
- **Order Line Price Snapshots**: Prices stored at time of sale for historical accuracy
- **Two-Phase Inventory**: Reserve on order creation, commit on close, release on cancel
- **Feature Gating**: Features enabled based on merchant subscription plan

---

## Current Implementation Status

### Backend Services - Fully Implemented

| Service | Status | Details |
|---------|--------|---------|
| UserServiceImpl | Complete | `createUser()`, `getUserById()`, `getUserByEmail()`, `getUsersByMerchant()`, `updateUser()`, `deleteUser()` (soft delete) |
| OrderServiceImpl | Complete | Full order lifecycle: `createOrder()`, `addLineToOrder()`, `removeLineFromOrder()`, `updateOrderStatus()`, `closeOrder()`, `cancelOrder()`, inventory integration |
| PaymentServiceImpl | Complete | Stripe integration: `createPaymentIntent()`, `processWebhook()`, `recordGiftCardPayment()`, idempotent webhook handling |
| CatalogServiceImpl | Complete | Full CRUD for products/services: `createProduct()`, `updateProduct()`, `deleteProduct()`, `createService()`, `updateService()`, `deleteService()`, `resolveItems()` |
| MerchantServiceImpl | Complete | `createMerchant()` with owner user creation, `updateMerchant()`, `deleteMerchant()`, `isInventoryEnabled()`, `isSmsEnabled()` |
| InventoryServiceImpl | 90% Complete | `reserveStock()`, `commitReservation()`, `releaseReservation()`, `restockItem()`, `hasAvailableStock()`. Missing: `updateStock()` |
| AuditServiceImpl | Basic | `logAction()` creates ActionLog records, `getLogById()` |
| TwilioSmsServiceImpl | Complete | `sendSms()`, `sendReservationConfirmation()`, `sendReservationCancellation()`, `sendOrderCompletionNotification()`, `sendOrderCancellationNotification()`. Feature-gated by merchant plan (BASIC/PRO) |

### Backend Services - Partially Implemented

| Service | Status | Details |
|---------|--------|---------|
| ReservationServiceImpl | Complete | `createReservation()`, `getReservationById()`, `getReservationsByMerchant()`, `getReservationsByEmployee()`, `updateReservationStatus()`, `cancelReservation()`, `generateOrderFromReservation()`, `isEmployeeAvailable()`. Includes SMS notifications and audit logging. |
| PricingServiceImpl | Not Started | All 7 methods throw `UnsupportedOperationException`: `computeTotals()`, `createTaxRate()`, `getTaxRateById()`, `getActiveTaxRates()`, `createDiscount()`, `validateDiscountCode()`, `applyDiscount()` |

### Security & Authentication - Complete

| Component | Status | Details |
|-----------|--------|---------|
| JwtTokenProvider | Complete | `generateAccessToken()`, `generateRefreshToken()`, `validateToken()`, claims extraction |
| JwtAuthenticationFilter | Complete | Extends `OncePerRequestFilter`, extracts Bearer token, sets SecurityContext |
| SecurityConfig | Complete | CSRF disabled, CORS enabled, stateless sessions, public endpoints configured, JWT filter wired |
| Role-Based Access | Complete | `@PreAuthorize` annotations on controllers (OWNER, MANAGER, EMPLOYEE roles) |

**Public Endpoints**: `/api/auth/**`, `/api/payments/webhook`, `/api/merchants/public/**`, `POST /api/merchants`, `/api/sms/test`

### Frontend - Complete

| Component | Status | Details |
|-----------|--------|---------|
| AuthContext | Complete | JWT storage, `login()`, `logout()`, `isAuthenticated()`, `getAccessToken()`, role mapping |
| API Client (axios) | Complete | Request interceptor adds `Authorization: Bearer <token>`, response interceptor handles 401 with token refresh |
| authApi.js | Complete | `loginUser()`, `refreshToken()`, `registerUser()`, role mapping |
| catalogApi.js | Complete | Full CRUD for products, services, variations |
| orderApi.js | Complete | Full order lifecycle operations |
| userApi.js | Complete | Employee CRUD operations |
| merchantApi.js | Complete | Merchant CRUD operations |
| paymentApi.js | Complete | `createPaymentIntent(orderId, amountCents, method)`, `recordGiftCardPayment()`, `getPaymentById()` |

### Frontend - Missing API Files

| File | Status |
|------|--------|
| reservationApi.js | Not Created |
| inventoryApi.js | Not Created |
| pricingApi.js | Not Created |

### Frontend Pages - UI Complete, Not Wired to APIs

| Page | UI Status | API Integration |
|------|-----------|-----------------|
| SignIn.jsx | Complete | Wired to `authApi.loginUser()` |
| Register.jsx | Complete | Wired to `authApi.registerUser()` |
| Admin/EmployeeManagement.jsx | Complete | Uses hardcoded mock data |
| Admin/CatalogueManagement.jsx | Complete | Uses hardcoded mock data |
| Admin/OrderManagement.jsx | Complete | Uses hardcoded mock data |
| Admin/BusinessManagement.jsx | Complete | Uses hardcoded mock data |
| Employee/Dashboard.jsx | Complete | Uses sample data (type-specific UI working) |
| Employee/OrderManagement.jsx | Complete | Uses hardcoded data |
| Employee/PaymentFlow.jsx | Complete | Wired to `paymentApi.js` - Full checkout with order summary, Stripe card payments |
| User/Booking.jsx | Complete | Uses hardcoded data |
| User/Payment.jsx | Complete | Not wired |

### Infrastructure Checklist

- [x] Spring Boot 3.5.7 + Java 21 configured
- [x] Supabase PostgreSQL (Session Pooler)
- [x] Supabase CLI migrations
- [x] React 19 + Vite 7 frontend
- [x] Axios client with `/api` proxy
- [x] Material-UI 7 component library
- [x] Stripe SDK in `pom.xml`
- [x] Twilio SDK in `pom.xml`
- [x] JWT authentication complete
- [x] `@PreAuthorize` annotations on controllers
- [x] Axios interceptors for JWT auth + token refresh
- [x] Docker Compose with `network_mode: host`
- [x] nginx reverse proxy for frontend
- [ ] Wire admin pages to backend APIs
- [ ] Wire employee/user pages to backend APIs
- [ ] Implement PricingService
- [ ] Implement ReservationService write operations
- [ ] Unit and integration tests

---

## Remaining Development Phases

### Phase 1: Wire Frontend to Backend APIs (HIGH PRIORITY)
**Dependencies:** None - Backend is ready

The backend services are complete but admin pages use hardcoded mock data.

#### Tasks
1. **Admin/EmployeeManagement.jsx** - Wire to `userApi.js`
2. **Admin/CatalogueManagement.jsx** - Wire to `catalogApi.js`
3. **Admin/OrderManagement.jsx** - Wire to `orderApi.js`
4. **Admin/BusinessManagement.jsx** - Wire to `merchantApi.js`
5. **Employee/Dashboard.jsx** - Fetch from API
6. ~~**Employee/PaymentFlow.jsx** - Integrate with `paymentApi.js`~~ DONE

---

### Phase 2: Pricing Service Implementation (MEDIUM PRIORITY)

All 7 methods currently throw `UnsupportedOperationException`.

#### Backend Tasks
1. `createTaxRate()` - set `effective_from`, leave `effective_to` null
2. `updateTaxRate()` - close current, create new version
3. `getTaxRateById()` / `getActiveTaxRates()` - query methods
4. `computeTotals(orderLines)` - calculate subtotal, tax, service charge, total
5. `createDiscount()` / `validateDiscountCode()` / `applyDiscount()` - discount management

---

### Phase 3: Reservation Service Write Operations (MEDIUM PRIORITY)

#### Backend Tasks
1. `createReservation()` - validate service, employee, availability
2. `updateReservationStatus()` - state machine: BOOKED → CONFIRMED → IN_PROGRESS → COMPLETED
3. `cancelReservation()` - set status
4. `generateOrderFromReservation()` - create Order with service line

#### Frontend Tasks
1. Create `reservationApi.js`
2. Wire `/user/booking` page
3. Wire `/employee/dashboard` appointments section

---

### Phase 4: Inventory Management (LOW PRIORITY - PRO Feature)

#### Backend Tasks
1. Implement missing `updateStock()` method

#### Frontend Tasks
1. Create `inventoryApi.js`
2. Add inventory section to Catalog Management (PRO merchants only)

---

### Phase 5: Testing & Quality (ONGOING)

#### Backend Tasks
1. Unit tests with `@MockBean` repositories
2. Integration tests with `@SpringBootTest`

#### Frontend Tasks
1. Form validation with React Hook Form + Yup/Zod
2. Error toasts for API failures
3. Loading states

---

## Phase Prioritization

```
CRITICAL (MVP):
└── Phase 1: Wire Frontend to Backend ████████████████

IMPORTANT:
├── Phase 2: Pricing Service          ████████████
└── Phase 3: Reservation Write Ops    ████████████

NICE TO HAVE:
└── Phase 4: Inventory (PRO)          ████

CONTINUOUS:
└── Phase 5: Testing & Quality        ████████████████████████
```

## Quick Wins

1. **Wire Admin pages to APIs** - Backend is ready, replace mock data with API calls
2. **Create reservationApi.js** - Unlocks booking functionality
3. **Implement PricingService** - Enables tax/discount calculations
4. **Add tests** - No tests currently exist

## Employee Types
- **FOOD_SERVICE** - Restaurant, catering, food service workers (orange theme)
- **BEAUTY_SPA** - Salon, spa, wellness service workers (pink theme)

---

## Frontend Layout System (Implemented)

### Shared Layout Components
Located in `src/components/layout/`:

| Component | Purpose | Used By |
|-----------|---------|---------|
| `AdminLayout.jsx` | AppBar with navigation tabs (Employee, Business, Order, Catalogue), consistent styling | All admin pages |
| `EmployeeLayout.jsx` | Floating sidebar + AppBar with employee type chip, dynamic theming based on employee type | All employee pages |
| `UserLayout.jsx` | Search bar, cart icon, profile avatar in AppBar | User pages (available but not yet wired) |

### Employee Type Theming
The `EmployeeLayout` component automatically applies type-specific colors:
- **FOOD_SERVICE**: Orange theme (`#ff9800` / `#fff3e0`)
- **BEAUTY_SPA**: Pink theme (`#e91e63` / `#fce4ec`)

### Layout Wiring Status
| Page Type | Layout Status |
|-----------|---------------|
| Admin pages | Fully wired to `AdminLayout` |
| Employee pages | Fully wired to `EmployeeLayout` |
| User pages | `UserLayout` created, pages not yet refactored |

---

## H2 Console Decision

**Decision: REMOVED** (Dec 2025)

H2 in-memory database was only configured for development profile (`application-dev.properties`). Since the project uses Supabase PostgreSQL exclusively and no local development environment is needed:

- Removed `/h2-console/**` permitAll from `SecurityConfig.java`
- Removed frame options configuration (was only for H2 console)
- Deleted `application-dev.properties` build artifact
- H2 dependency was never in `pom.xml`

All data persists directly to Supabase PostgreSQL.

---

## Stripe Implementation Notes

### Current Status: Functional with Known Limitations

**Working Features:**
- `createPaymentIntent()` - Creates Stripe PaymentIntent with metadata
- `processWebhook()` - Handles webhook events with idempotency
- `handlePaymentIntentSucceeded()` - Records successful payments
- EUR currency hardcoded

**Known Issues to Address:**

| Issue | File | Line | Severity |
|-------|------|------|----------|
| Gift card validation not implemented | `PaymentServiceImpl.java` | 138 | MEDIUM |
| Payment exceptions not in GlobalExceptionHandler | `GlobalExceptionHandler.java` | - | LOW |
| Webhook errors silently logged | `PaymentServiceImpl.java` | 112-115 | MEDIUM |
| Currency hardcoded to EUR | `PaymentServiceImpl.java` | 238, 299 | LOW |

**Gift Card TODO:**
```java
// PaymentServiceImpl.java:138
// TODO: Integrate with GiftCardService for validation and balance deduction
```
Currently records any gift card payment as CAPTURED without validating the card code or balance.

**Recommended Fixes:**
1. Add `PaymentProcessingException` handler to `GlobalExceptionHandler`
2. Add `PaymentWebhookException` handler to `GlobalExceptionHandler`
3. Implement `GiftCardService` for gift card validation
4. Consider multi-currency support if needed

---

## Employee Checkout Flow (Implemented)

### Overview
Employees can process customer card payments via Stripe from the checkout page.

### Flow
```
Employee Dashboard → View Order → OrderManagement → "Go to Payment" → PaymentFlow (Checkout)
                                                                            ↓
                                                              Order Summary (items, qty, prices)
                                                              Subtotal / Tax (8%) / Total
                                                              Stripe Card Form
                                                              [Pay €X.XX] [Cancel]
                                                                            ↓
                                                              Success → Redirect to Dashboard
```

### Files Involved
| File | Purpose |
|------|---------|
| `src/pages/employee/PaymentFlow.jsx` | Checkout page with order summary and Stripe form |
| `src/components/forms/StripePaymentForm.jsx` | Stripe CardElement form, handles payment confirmation |
| `src/api/paymentApi.js` | `createPaymentIntent(orderId, amountCents, method)` API call |
| `src/config/stripe.js` | Loads `VITE_STRIPE_PUBLIC_KEY` for Stripe.js |

### Data Format Support
The checkout handles both mock data format and backend API format:

| Field | Mock Format | Backend Format |
|-------|-------------|----------------|
| Items array | `order.items` | `order.lines` |
| Item name | `item.name` | `item.itemName` |
| Quantity | `item.qty` | `item.quantity` |
| Unit price | `item.price` (EUR) | `item.unitPriceCents` |
| Line total | calculated | `item.lineTotalCents` |

### Tax Calculation
- Tax rate: 8% (hardcoded in frontend)
- Calculated as: `taxCents = Math.round(subtotalCents * 0.08)`
- When `PricingService` is implemented, consider fetching tax rates from backend

---

## Twilio SMS Implementation (Dec 2025)

### Overview
SMS notifications for reservation confirmations and order notifications, feature-gated by merchant subscription plan.

### Module Structure
```
sms/
├── config/TwilioConfiguration.java    # Initializes Twilio SDK on startup
├── controller/SmsTestController.java  # Test endpoint: POST /api/sms/test
├── dto/
│   ├── SmsRequest.java                # toPhoneNumber, message
│   └── SmsResponse.java               # messageId, status, success, errorMessage
├── exception/SmsDeliveryException.java
├── service/
│   ├── SmsService.java                # Interface (provider-agnostic)
│   └── TwilioSmsServiceImpl.java      # Twilio implementation
└── template/SmsTemplates.java         # Message templates
```

### Feature Gating
- SMS enabled for **BASIC** and **PRO** merchant plans only
- FREE plan merchants have SMS calls silently skipped
- Uses `MerchantService.isSmsEnabled(merchantId)` for checking

### Available Methods
| Method | Purpose |
|--------|---------|
| `sendSms(SmsRequest)` | Low-level SMS send |
| `sendReservationConfirmation(...)` | Reservation booked notification |
| `sendReservationCancellation(...)` | Reservation cancelled notification |
| `sendOrderCompletionNotification(...)` | Order completed notification |
| `sendOrderCancellationNotification(...)` | Order cancelled notification |

### Test Endpoint
```bash
# Uses PERSONAL_PHONE_NUMBER from .env
curl -X POST "http://localhost:8080/api/sms/test"

# With custom message
curl -X POST "http://localhost:8080/api/sms/test?message=Hello%20World"

# To specific phone
curl -X POST "http://localhost:8080/api/sms/test?phone=+1234567890"
```

### Integration Points (Future)
When reservation write operations are implemented:
1. Inject `SmsService` into `ReservationServiceImpl`
2. Call `sendReservationConfirmation()` after `createReservation()`
3. Call `sendReservationCancellation()` after `cancelReservation()`
4. Extract phone from `customerContact.get("phone")`

### Environment Variables
```bash
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=<auth_token>
TWILIO_PHONE_NUMBER=+1xxxxxxxxxx      # Twilio sender number
PERSONAL_PHONE_NUMBER=+xxxxxxxxxxx    # For test endpoint
```

### Docker Compose
Twilio variables must be passed to the backend container in `docker-compose.yml`:
```yaml
environment:
  - TWILIO_ACCOUNT_SID=${TWILIO_ACCOUNT_SID}
  - TWILIO_AUTH_TOKEN=${TWILIO_AUTH_TOKEN}
  - TWILIO_PHONE_NUMBER=${TWILIO_PHONE_NUMBER}
  - PERSONAL_PHONE_NUMBER=${PERSONAL_PHONE_NUMBER}
```
