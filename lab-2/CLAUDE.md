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
- `config/` - Security, CORS, JWT configuration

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

### Backend Services - Partially Implemented

| Service | Status | Details |
|---------|--------|---------|
| ReservationServiceImpl | Read-Only | `getReservationById()`, `getReservationsByMerchant()`, `getReservationsByEmployee()`, `isEmployeeAvailable()`. TODO: `createReservation()`, `updateReservationStatus()`, `cancelReservation()`, `generateOrderFromReservation()` |
| PricingServiceImpl | Not Started | All 7 methods throw `UnsupportedOperationException`: `computeTotals()`, `createTaxRate()`, `getTaxRateById()`, `getActiveTaxRates()`, `createDiscount()`, `validateDiscountCode()`, `applyDiscount()` |

### Security & Authentication - Complete

| Component | Status | Details |
|-----------|--------|---------|
| JwtTokenProvider | Complete | `generateAccessToken()`, `generateRefreshToken()`, `validateToken()`, claims extraction |
| JwtAuthenticationFilter | Complete | Extends `OncePerRequestFilter`, extracts Bearer token, sets SecurityContext |
| SecurityConfig | Complete | CSRF disabled, CORS enabled, stateless sessions, public endpoints configured, JWT filter wired |
| Role-Based Access | Complete | `@PreAuthorize` annotations on controllers (OWNER, MANAGER, EMPLOYEE roles) |

**Public Endpoints**: `/api/auth/**`, `/api/payments/webhook`, `/api/merchants/public/**`, `POST /api/merchants`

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
| paymentApi.js | Complete | `createPaymentIntent()`, `recordGiftCardPayment()`, `getPaymentById()` |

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
| Employee/PaymentFlow.jsx | Complete | Not wired |
| User/Booking.jsx | Complete | Uses hardcoded data |
| User/Payment.jsx | Complete | Not wired |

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
- [x] Frontend API files for core modules (user, catalog, order, payment, merchant)
- [x] Employee type distinction (FOOD_SERVICE, BEAUTY_SPA)
- [x] EmployeeTypeChip component with icons
- [x] Type-specific Employee Dashboard UI
- [x] JWT authentication filter implementation
- [x] JwtTokenProvider with access/refresh tokens
- [x] `@PreAuthorize` annotations on controllers
- [x] Axios interceptors for JWT auth + token refresh
- [ ] Wire admin pages to backend APIs
- [ ] Wire employee/user pages to backend APIs
- [ ] Implement PricingService
- [ ] Implement ReservationService write operations
- [ ] Unit and integration tests

---

## Remaining Development Phases

### Phase 1: Wire Frontend to Backend APIs (HIGH PRIORITY)
**Dependencies:** None - Backend is ready
**Estimated Effort:** Frontend-focused

The backend services are complete but admin pages use hardcoded mock data. This is the critical gap.

#### Tasks
1. **Admin/EmployeeManagement.jsx**
   - Replace mock `employees` state with `useEffect` fetch from `userApi.fetchEmployees()`
   - Wire Add Employee form to `userApi.createEmployee()`
   - Wire Edit to `userApi.updateEmployee()`
   - Wire Delete to `userApi.deleteEmployee()`

2. **Admin/CatalogueManagement.jsx**
   - Replace mock products/services with API calls
   - Wire CRUD operations to `catalogApi.js`

3. **Admin/OrderManagement.jsx**
   - Replace mock orders with API calls
   - Wire order lifecycle to `orderApi.js`

4. **Admin/BusinessManagement.jsx**
   - Wire to `merchantApi.js`

5. **Employee/Dashboard.jsx**
   - Fetch today's orders/appointments from API
   - Wire order actions to backend

6. **Employee/PaymentFlow.jsx**
   - Integrate with `paymentApi.createPaymentIntent()`
   - Handle Stripe.js for card payments

#### Files to Modify
```
frontend/src/pages/admin/EmployeeManagement.jsx
frontend/src/pages/admin/CatalogueManagement.jsx
frontend/src/pages/admin/OrderManagement.jsx
frontend/src/pages/admin/BusinessManagement.jsx
frontend/src/pages/employee/Dashboard.jsx
frontend/src/pages/employee/PaymentFlow.jsx
```

---

### Phase 2: Pricing Service Implementation (MEDIUM PRIORITY)
**Dependencies:** None
**Estimated Effort:** Backend-focused

Currently all 7 methods throw `UnsupportedOperationException`.

#### Backend Tasks
1. `createTaxRate()` - set `effective_from`, leave `effective_to` null
2. `updateTaxRate()` - close current (set `effective_to`), create new version
3. `getTaxRateById()` / `getActiveTaxRates()` - query methods
4. `computeTotals(orderLines)` - calculate subtotal, tax, service charge, total
5. `createDiscount()` / `validateDiscountCode()` / `applyDiscount()` - discount management

#### Files to Modify
```
backend/src/main/java/.../pricing/service/PricingServiceImpl.java
```

---

### Phase 3: Reservation Service Write Operations (MEDIUM PRIORITY)
**Dependencies:** Phase 2 (for pricing), Phase 1 (for frontend)
**Estimated Effort:** Backend + Frontend

#### Backend Tasks
1. `createReservation()` - validate service, employee, availability, store customer contact
2. `updateReservationStatus()` - state machine: BOOKED → CONFIRMED → IN_PROGRESS → COMPLETED
3. `cancelReservation()` - set status, optionally send notification
4. `generateOrderFromReservation()` - create Order with service line

#### Frontend Tasks
1. Create `reservationApi.js`
2. Wire `/user/booking` page to backend
3. Wire `/employee/dashboard` appointments section

#### Files to Modify
```
backend/src/main/java/.../reservation/service/ReservationServiceImpl.java
frontend/src/api/reservationApi.js (new)
frontend/src/pages/user/Booking.jsx
frontend/src/pages/employee/Dashboard.jsx
```

---

### Phase 4: Inventory Management (LOW PRIORITY - PRO Feature)
**Dependencies:** None
**Estimated Effort:** Minimal

#### Backend Tasks
1. Implement missing `updateStock()` method
2. Create `createStockItem()` for new products

#### Frontend Tasks
1. Create `inventoryApi.js`
2. Add inventory section to Catalog Management (PRO merchants only)
3. Show stock levels and low-stock warnings

#### Files to Modify
```
backend/src/main/java/.../inventory/service/InventoryServiceImpl.java
frontend/src/api/inventoryApi.js (new)
frontend/src/pages/admin/CatalogueManagement.jsx
```

---

### Phase 5: Testing & Quality (ONGOING)
**Dependencies:** All phases
**Estimated Effort:** Continuous

#### Backend Tasks
1. **Unit Tests** - Service layer tests with `@MockBean` repositories
2. **Integration Tests** - Controller tests with `@WebMvcTest`, full flow with `@SpringBootTest` + H2
3. **Test Coverage Goals** - Services: 80%+, Controllers: 70%+, Critical paths: 100%

#### Frontend Tasks
1. Add form validation with React Hook Form + Yup/Zod
2. Implement error toasts/alerts for API failures
3. Add loading states to all data-fetching components
4. Add empty states for lists

---

## Phase Prioritization Summary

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

1. **Wire Admin pages to APIs** - Backend is ready, just need to replace mock data with API calls
2. **Create reservationApi.js** - Unlocks booking functionality
3. **Implement PricingService** - Enables tax/discount calculations
4. **Add tests** - No tests currently exist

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
