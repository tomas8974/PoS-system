# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

CPS (Centralized Point of Sales) - A POS and Booking Management system for catering and beauty industries with role-based access control (Admin, Employee, User).

## Tech Stack

- **Frontend**: React 19 + Vite 7, Material-UI 7, React Router 7, Redux Toolkit, Zustand, React Hook Form, Axios
- **Backend**: Spring Boot 3.5.7, Java 21, Maven, PostgreSQL/H2, Spring Security, JWT, Stripe SDK

## Build & Run Commands

### Frontend (from `/frontend`)
```bash
npm run dev      # Start dev server on port 3000
npm run build    # Production build
npm run lint     # ESLint check
npm run preview  # Preview production build
```

### Backend (from `/backend`)
```bash
./mvnw spring-boot:run                    # Start on port 8080 (H2 dev mode)
./mvnw spring-boot:run -Dspring.profiles.active=prod  # Start with PostgreSQL
./mvnw clean install                      # Build with tests
./mvnw test                               # Run tests only
```

## Architecture

### Frontend Structure
- `src/pages/{admin,employee,user}/` - Role-specific page components
- `src/components/common/` - Reusable UI components
- `src/components/forms/` - Form components
- `src/components/layout/` - Navigation and layout
- `src/routes/AppRouter.jsx` - Route definitions with role-based protection
- `src/context/AuthContext.jsx` - Authentication state management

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
- `common/` - BaseEntity, enums, exceptions
- `config/` - Security, CORS configuration

### Database
- **Development**: H2 in-memory (default profile `dev`), accessible at `/h2-console`
- **Production**: PostgreSQL (profile `prod`)

### API Integration
Frontend proxies `/api/*` to `http://localhost:8080`. API spec in `/implementation-documents/APIs.yaml`.

## Key Design Patterns

- **Versioned Tax Rates**: Tax rates are immutable; new versions created for changes
- **Order Line Price Snapshots**: Prices stored at time of sale for historical accuracy
- **Two-Phase Inventory**: Reserve on order creation, commit on close, release on cancel
- **Feature Gating**: Features enabled based on merchant subscription plan

## Documentation

Detailed documentation is available in the `/docs` folder:
- `BACKEND.md` - Backend architecture, modules, and implementation status
- `FRONTEND.md` - Frontend architecture, pages, and component patterns
- `API.md` - API endpoint documentation with request/response examples
Update the files as frequently as needed.
---

## Current Implementation Status

### What's Working

| Component | Status | Details |
|-----------|--------|---------|
| Backend Scaffolding | Complete | All 11 domains have entities, controllers, repositories |
| Database Entities | Complete | 14 JPA entities mapped, H2/PostgreSQL configured |
| Authentication Login | Working | `AuthServiceImpl` with BCrypt password encoding |
| Global Exception Handler | Working | `GlobalExceptionHandler` returns standardized errors |
| User Service (Read) | Working | `getUserById()`, `getUsersByMerchant()` |
| Merchant Service (Read) | Working | `getMerchantById()`, `getAllMerchants()`, feature gating |
| Inventory Service | Mostly Working | 7/8 methods implemented (reserve, commit, release, restock) |
| Audit Service | Partially Working | `logAction()` creates ActionLog records |
| Reservation Service (Read) | Working | Queries + `isEmployeeAvailable()` |
| Frontend Login | Working | SignIn page wired to API |
| Frontend Routes | Working | Role-based routing with `ProtectedRoute` |
| Frontend Admin Pages | Working | All 4 admin pages have functional View/Add/Edit/Delete modals |
| Frontend API Files | Partial | `authApi.js`, `merchantApi.js`, `userApi.js`, `catalogApi.js`, `orderApi.js` |
| Employee Type System | Working | Backend enum + User entity field + DTOs + Frontend components |
| Employee Dashboard | Enhanced | Type-specific UI (colors, icons, terminology) for Food Service vs Beauty Spa |

### What's NOT Working / Scaffolded Only

| Component | Status | Notes |
|-----------|--------|-------|
| JWT Authentication Filter | Not Started | `SecurityConfig` allows all requests |
| User Service (Write) | TODO | `createUser()`, `updateUser()`, `deleteUser()` |
| Merchant Service (Write) | TODO | `createMerchant()`, `updateMerchant()`, `deleteMerchant()` |
| Catalog Service | All TODO | All 8 methods throw `UnsupportedOperationException` |
| Order Service | All TODO | All 8 methods throw `UnsupportedOperationException` |
| Payment Service | All TODO | All 6 methods throw `UnsupportedOperationException` |
| Pricing Service | All TODO | All 7 methods throw `UnsupportedOperationException` |
| Reservation Service (Write) | TODO | `createReservation()`, `updateStatus()`, `generateOrder()` |
| Frontend API Files | Partial | Missing `paymentApi.js`, `reservationApi.js`, `pricingApi.js`, `inventoryApi.js` |
| Frontend Employee/User Pages | UI Only | Employee and User pages still use hardcoded test data |
| Admin Pages Backend Integration | Pending | Admin pages use local state, need to wire to backend APIs |

### Infrastructure Checklist

- [x] Spring Boot 3.5.7 + Java 21 configured
- [x] H2 (dev) / PostgreSQL (prod) database profiles
- [x] React 19 + Vite 7 frontend scaffold
- [x] Axios client with `/api` proxy
- [x] Material-UI 7 component library
- [x] Stripe SDK dependency in `pom.xml`
- [x] JWT (jjwt) dependency in `pom.xml`
- [x] Test users auto-created (`DataInitializer`)
- [x] Global exception handler (`GlobalExceptionHandler`)
- [x] Frontend admin page modals (View/Add/Edit/Delete)
- [x] Frontend API files for core modules (user, catalog, order)
- [x] Employee type distinction (FOOD_SERVICE, BEAUTY_SPA)
- [x] EmployeeTypeChip component with icons
- [x] Type-specific Employee Dashboard UI
- [ ] JWT authentication filter implementation
- [ ] `@PreAuthorize` annotations on controllers
- [ ] Audit logging interceptor
- [ ] Wire admin pages to backend APIs

---

## Remaining Development Phases

### Phase 1: Core Authentication & Security (HIGH PRIORITY)
**Dependencies:** None
**Estimated Effort:** Backend-heavy

#### Backend Tasks
1. **JWT Authentication Filter**
   - Create `JwtAuthenticationFilter` extending `OncePerRequestFilter`
   - Wire into `SecurityConfig` filter chain before `UsernamePasswordAuthenticationFilter`
   - Generate JWT on successful login in `AuthServiceImpl`
   - Add `/api/auth/refresh` endpoint for token refresh

2. **UserService Write Operations**
   - `createUser()` - hash password with BCrypt, validate merchant exists, assign role
   - `updateUser()` - partial update support, cannot change own role
   - `deleteUser()` - soft delete by setting `status=TERMINATED`

3. **Role-Based Access Control**
   - Add `@PreAuthorize` annotations to all controllers
   - OWNER: full access to merchant resources
   - MANAGER: manage employees, orders, catalog
   - EMPLOYEE: create/manage orders, view catalog

#### Frontend Tasks
1. Update `authApi.js` to store JWT token in localStorage
2. Create Axios interceptor to attach `Authorization: Bearer <token>` header
3. Handle 401 responses globally (redirect to login)
4. Wire Registration page to `POST /api/users`
5. ~~Create `userApi.js` for employee CRUD~~ **DONE**
6. ~~Implement Employee Management UI~~ **DONE** - View/Add/Edit/Delete modals
7. Wire `/admin/employee-management` to backend API (replace local state)

#### Files to Modify
```
backend/src/main/java/.../config/SecurityConfig.java
backend/src/main/java/.../auth/service/impl/AuthServiceImpl.java
backend/src/main/java/.../user/service/UserServiceImpl.java
frontend/src/pages/admin/EmployeeManagement.jsx (wire to API)
frontend/src/context/AuthContext.jsx
```

---

### Phase 2: Catalog Management (HIGH PRIORITY)
**Dependencies:** None (can run parallel with Phase 1)
**Estimated Effort:** Backend + Frontend

#### Backend Tasks
1. **CatalogService Implementation**
   - `createProduct()` - validate merchant, set default tax rate
   - `getProductById()` / `getProductsByMerchant()`
   - `updateProduct()` - partial updates only
   - `deleteProduct()` - soft delete or check for order references
   - `createProductVariation()` - size/color with price modifiers
   - Mirror all operations for `Service` entity

2. **PricingService - Tax Rate Management**
   - `createTaxRate()` - set `effective_from`, leave `effective_to` null
   - `updateTaxRate()` - close current (set `effective_to`), create new version
   - `getCurrentTaxRate(merchantId)` - query by current timestamp

#### Frontend Tasks
1. ~~Create `catalogApi.js`~~ **DONE** - Full CRUD for products, services, variations
2. ~~Implement Add Product / Add Service forms~~ **DONE** - Modal dialogs with validation
3. ~~Display product variations with price modifiers~~ **DONE** - View dialog shows variations with Chips
4. Wire `/admin/catalogue-management` page to backend API (replace local state)

#### Files to Modify
```
backend/src/main/java/.../catalog/service/CatalogServiceImpl.java
backend/src/main/java/.../pricing/service/PricingServiceImpl.java
frontend/src/pages/admin/CatalogueManagement.jsx (wire to API)
```

---

### Phase 3: Merchant Management (MEDIUM PRIORITY)
**Dependencies:** None (can run parallel with Phase 1, 2)
**Estimated Effort:** Backend + Frontend

#### Backend Tasks
1. **MerchantService Write Operations**
   - `createMerchant()` - assign owner user, set default plan (FREE)
   - `updateMerchant()` - update plan, contact info
   - `deleteMerchant()` - cascade delete considerations (soft delete recommended)

2. **Feature Gating** (Already partially implemented)
   - Extend `isFeatureEnabled(merchantId, feature)` for all features
   - Feature flags: `INVENTORY`, `SMS_NOTIFICATIONS`, `ADVANCED_REPORTS`, `MULTI_LOCATION`
   - Plan hierarchy: FREE < BASIC < PRO

#### Frontend Tasks
1. ~~Extend `merchantApi.js` with create/update/delete~~ **DONE** - Already exists
2. ~~Implement Add/Edit/Delete Business forms~~ **DONE** - Modal dialogs with plan selection
3. ~~Display plan badges~~ **DONE** - Pro/Basic/Free with color coding
4. Wire `/admin/business-management` page to backend API (replace local state)
5. Show feature availability per plan

#### Files to Modify
```
backend/src/main/java/.../merchant/service/MerchantServiceImpl.java
frontend/src/pages/admin/BusinessManagement.jsx (wire to API)
```

---

### Phase 4: Order Lifecycle Management (HIGH PRIORITY)
**Dependencies:** Phase 2 (Catalog must be implemented)
**Estimated Effort:** Backend-heavy, complex business logic

#### Backend Tasks
1. **OrderService Implementation**
   - `createOrder()` - create OPEN order, assign createdBy employee
   - `addOrderLine()`:
     - Lookup product/service from CatalogService
     - Snapshot `unit_price_cents` at time of add
     - Reference current `tax_rate_id` (immutable)
     - Call InventoryService.reserveStock() if PRO
   - `removeOrderLine()` - recalculate totals, release stock
   - `updateOrderStatus()` - state machine validation:
     - OPEN → CLOSED (only if payment_status=PAID)
     - OPEN → CANCELLED (release all reservations)
   - `closeOrder()` - validate payments, set `closed_at`, commit inventory
   - `cancelOrder()` - release inventory, set status

2. **PricingService - Calculations**
   - `computeTotals(orderLines)` → { subtotal, tax, serviceCharge, total }
   - Tax calculation per line using referenced tax rate version

3. **Order from Reservation**
   - `createOrderFromReservation(reservationId)` - pre-populate with service line

#### Frontend Tasks
1. ~~Create `orderApi.js` with full CRUD~~ **DONE** - Full lifecycle operations
2. ~~Implement `/admin/order-management` UI~~ **DONE** - View/Create/Edit/Complete/Cancel modals
3. Wire `/admin/order-management` page to backend API (replace local state)
4. Wire `/employee/order-management` - active order detail
5. Wire `/employee/dashboard` - today's orders list
6. Implement "Add to Order" flow from catalog selection

#### Files to Modify
```
backend/src/main/java/.../order/service/OrderServiceImpl.java
backend/src/main/java/.../pricing/service/PricingServiceImpl.java
frontend/src/pages/admin/OrderManagement.jsx (wire to API)
frontend/src/pages/employee/OrderManagement.jsx
frontend/src/pages/employee/Dashboard.jsx
```

---

### Phase 5: Payment Processing (HIGH PRIORITY)
**Dependencies:** Phase 4 (Orders must exist)
**Estimated Effort:** Backend + Stripe integration

#### Backend Tasks
1. **Cash Payment**
   - `recordCashPayment(orderId, amountCents)` - create OrderPayment with method=CASH
   - Update order.payment_status based on total paid vs total due

2. **Card Payment (Stripe)**
   - `createPaymentIntent(orderId, amountCents)`:
     - Call Stripe API to create PaymentIntent
     - Return `client_secret` to frontend
   - `handleStripeWebhook(payload, signature)`:
     - Verify webhook signature
     - Process `payment_intent.succeeded` event
     - Create OrderPayment record with `gateway_ref_id`
     - Idempotent handling (check for duplicate events)

3. **Gift Card Payment** (Optional)
   - `validateGiftCard(code)` - check balance
   - `redeemGiftCard(orderId, code, amountCents)` - deduct balance

4. **Split Payments**
   - Allow multiple OrderPayment records per Order
   - Track: UNPAID → PARTIALLY_PAID → PAID
   - Auto-close order when sum(payments) >= order.total

5. **Refunds**
   - `createRefund(orderId, paymentId, amountCents, reason)`
   - If method=CARD, call Stripe Refund API
   - Create Refund record

#### Frontend Tasks
1. Create `paymentApi.js`
2. Integrate Stripe.js SDK for card tokenization
3. Wire `/employee/payment-flow`:
   - Payment method selection (Card/Cash/Gift Card)
   - Split payment UI
   - Receipt generation
4. Wire `/user/payment` for reservation pre-payment

#### Files to Modify
```
backend/src/main/java/.../payment/service/PaymentServiceImpl.java
backend/src/main/java/.../payment/controller/PaymentController.java
frontend/src/api/paymentApi.js (new)
frontend/src/pages/employee/PaymentFlow.jsx
frontend/src/pages/user/Payment.jsx
```

---

### Phase 6: Reservation & Booking (MEDIUM PRIORITY)
**Dependencies:** Phase 2 (Services must exist)
**Estimated Effort:** Backend + Frontend

#### Backend Tasks
1. **ReservationService Write Operations**
   - `createReservation()`:
     - Validate service exists
     - Validate employee belongs to merchant
     - Check `isEmployeeAvailable()` (already implemented)
     - Store customer_contact JSON
     - Set status=BOOKED
   - `updateReservationStatus()`:
     - BOOKED → CONFIRMED → IN_PROGRESS → COMPLETED
     - BOOKED/CONFIRMED → CANCELLED
   - `cancelReservation()` - set status, send notification (if SMS enabled)
   - `generateOrderFromReservation(reservationId)`:
     - Create new Order
     - Add OrderLine with service details
     - Link reservation to order

#### Frontend Tasks
1. Create `reservationApi.js`
2. Wire `/user/booking`:
   - Service selection
   - Employee selection (or "any available")
   - Date/time picker with availability checking
   - Customer contact form
3. Wire `/employee/dashboard` with appointment list
4. Implement "Start Service" → "Complete" → "Generate Order" workflow

#### Files to Modify
```
backend/src/main/java/.../reservation/service/ReservationServiceImpl.java
frontend/src/api/reservationApi.js (new)
frontend/src/pages/user/Booking.jsx
frontend/src/pages/employee/Dashboard.jsx
```

---

### Phase 7: Inventory Management (LOW PRIORITY - PRO Feature)
**Dependencies:** Phase 3 (Feature gating), Phase 4 (Orders)
**Estimated Effort:** Mostly complete, minor additions

#### Backend Tasks (Mostly Done)
1. **Already Implemented:**
   - `reserveStock()` ✓
   - `commitReservation()` ✓
   - `releaseReservation()` ✓
   - `restockItem()` ✓
   - `hasAvailableStock()` ✓

2. **Remaining:**
   - `updateStock()` - manual stock adjustment
   - `createStockItem()` - initial stock for new products
   - Feature gate enforcement in OrderService

#### Frontend Tasks
1. Create `inventoryApi.js`
2. Add inventory section to Catalog Management (PRO merchants only)
3. Show stock levels and low-stock warnings on product cards
4. Add restock form

#### Files to Modify
```
backend/src/main/java/.../inventory/service/InventoryServiceImpl.java
frontend/src/api/inventoryApi.js (new)
frontend/src/pages/admin/CatalogueManagement.jsx
```

---

### Phase 8: Audit & Logging (LOW PRIORITY)
**Dependencies:** Integrated incrementally across all phases
**Estimated Effort:** Cross-cutting

#### Backend Tasks
1. **Extend AuditService** (Partially implemented)
   - Add audit calls to all service write operations:
     - `order.created`, `order.closed`, `order.cancelled`
     - `payment.captured`, `payment.refunded`
     - `user.created`, `user.updated`, `user.terminated`
     - `product.created`, `product.updated`
   - Store `data_before` and `data_after` JSON

2. **Query Methods**
   - `getLogsByTarget(targetType, targetId)` - entity history
   - `getLogsByActor(userId, dateRange)` - user activity

3. **AOP Interceptor (Optional Enhancement)**
   - Create `@Audited` annotation
   - Auto-log service method calls

#### Frontend Tasks
1. Create `auditApi.js`
2. Add audit log viewer in Admin panel (optional)

---

### Phase 9: Testing & Quality (ONGOING)
**Dependencies:** All phases
**Estimated Effort:** Continuous

#### Backend Tasks
1. **Unit Tests**
   - Service layer tests with `@MockBean` repositories
   - Use `@ExtendWith(MockitoExtension.class)`

2. **Integration Tests**
   - Controller tests with `@WebMvcTest`
   - Full flow tests with `@SpringBootTest` + H2

3. **Test Coverage Goals**
   - Services: 80%+
   - Controllers: 70%+
   - Critical paths: 100% (order lifecycle, payments)

#### Frontend Tasks
1. Add form validation with React Hook Form + Yup/Zod
2. Implement error toasts/alerts for API failures
3. Add loading states to all data-fetching components
4. Add empty states for lists

---

## Phase Prioritization Summary

```
MUST HAVE (MVP):
├── Phase 1: Authentication & Security ████████████
├── Phase 2: Catalog Management       ████████████
├── Phase 4: Order Lifecycle          ████████████
└── Phase 5: Payment Processing       ████████████

SHOULD HAVE:
├── Phase 3: Merchant Management      ████████
└── Phase 6: Reservations & Booking   ████████

NICE TO HAVE:
├── Phase 7: Inventory (PRO)          ████
└── Phase 8: Audit Logging            ████

CONTINUOUS:
└── Phase 9: Testing & Quality        ████████████████████████
```

## Quick Wins

1. ~~**Create frontend API files** - `catalogApi.js`, `orderApi.js`, etc. (unlocks frontend integration)~~ **DONE**
2. **Wire JWT filter** - Secures all API endpoints
3. **Implement UserService CRUD** - Enables employee management
4. **Connect Admin pages to APIs** - Replace local state with API calls (API files ready)
5. **Implement backend services** - CatalogService, OrderService to enable full integration

## Test Credentials (DataInitializer)

| Email | Password | Role | Employee Type | Access |
|-------|----------|------|---------------|--------|
| admin | 123 | OWNER | - | Full admin access |
| employee | 123 | EMPLOYEE | FOOD_SERVICE | Employee dashboard (Restaurant) |
| stylist | 123 | EMPLOYEE | BEAUTY_SPA | Employee dashboard (Salon) |
| user | 123 | USER | - | Customer interface |

### Employee Types
- **FOOD_SERVICE** - Restaurant, catering, food service workers (orange theme)
- **BEAUTY_SPA** - Salon, spa, wellness service workers (pink theme)
