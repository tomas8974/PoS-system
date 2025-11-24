# Backend Architecture Documentation

## Overview

CPS (Centralized Point of Sales) backend is a Spring Boot 3.5.7 application built with Java 21, following a layered architecture pattern. It serves as the API backend for a Point of Sale (POS) and Booking Management system.

## Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| Java | 21 | Runtime |
| Spring Boot | 3.5.7 | Application Framework |
| Spring Security | 6.x | Authentication & Authorization |
| Spring Data JPA | 3.x | Data Persistence |
| H2 Database | - | Development Database |
| PostgreSQL | - | Production Database |
| JWT (jjwt) | 0.12.x | Token-based Authentication |
| Stripe SDK | - | Payment Processing |
| Maven | - | Build Tool |

## Package Structure

```
src/main/java/com/sales/pos_system/
├── auth/           # Authentication & Login
├── user/           # User Management
├── merchant/       # Business/Merchant Management
├── catalog/        # Products & Services
├── order/          # Order Lifecycle
├── payment/        # Payment Processing
├── pricing/        # Tax Rates & Discounts
├── reservation/    # Booking/Appointments
├── inventory/      # Stock Management (PRO feature)
├── audit/          # Action Logging
├── common/         # Shared utilities
│   ├── entity/     # BaseEntity
│   ├── enums/      # Shared enumerations
│   ├── exception/  # Custom exceptions
│   └── config/     # Configuration classes
└── CPSApplication.java
```

## Domain Modules

### 1. Auth Module (`auth/`)

**Purpose:** Handles user authentication and login.

**Components:**
- `AuthController` - POST `/api/auth/login`
- `AuthService` / `AuthServiceImpl` - Login logic with BCrypt password validation
- `LoginRequest` / `LoginResponse` DTOs

**Implementation Status:** Working

### 2. User Module (`user/`)

**Purpose:** Manages employee profiles within a merchant's organization.

**Components:**
- `User` entity with fields: id, merchantId, email, fullName, role, employeeType, passwordHash, hireDate, salary, status
- `UserController` - CRUD endpoints at `/api/users`
- `UserService` / `UserServiceImpl`
- `UserResponse`, `UserCreateRequest`, `UserUpdateRequest` DTOs

**Roles:** `OWNER`, `MANAGER`, `EMPLOYEE`, `USER`

**Employee Types:** `FOOD_SERVICE`, `BEAUTY_SPA`
- Used to distinguish between restaurant workers and salon/spa workers
- Affects frontend UI theming and terminology
- Stored as nullable field (only relevant for EMPLOYEE role)

**Implementation Status:**
- Read operations: Working
- Create/Update/Delete: Working (includes employeeType)

### 3. Merchant Module (`merchant/`)

**Purpose:** Manages business profiles and subscription plans.

**Components:**
- `Merchant` entity with fields: id, name, ownerUserId, address, phone, email, plan
- `MerchantController` - CRUD endpoints at `/api/merchants`
- `MerchantService` / `MerchantServiceImpl`

**Plans:** `FREE`, `BASIC`, `PRO`

**Feature Gating Methods:**
- `isInventoryEnabled(merchantId)` - PRO only
- `isSmsEnabled(merchantId)` - PRO only

**Implementation Status:**
- Read operations: Working
- Feature gating: Working
- Create/Update/Delete: Not implemented (TODO)

### 4. Catalog Module (`catalog/`)

**Purpose:** Repository for all sellable items - products and services.

**Components:**
- `Product` entity - Physical items for sale
- `ProductVariation` entity - Size/color variants with price modifiers
- `Service` entity - Bookable services (haircuts, appointments)
- `CatalogController` - Endpoints at `/api/catalog/products` and `/api/catalog/services`
- `CatalogService` / `CatalogServiceImpl`

**Implementation Status:** Scaffolded only (all methods throw UnsupportedOperationException)

### 5. Order Module (`order/`)

**Purpose:** Manages the entire order lifecycle (OPEN → CLOSED/CANCELLED).

**Components:**
- `Order` entity - Main order with status, paymentStatus, totals
- `OrderLine` entity - Individual items with price snapshots
- `OrderController` - Endpoints at `/api/orders`
- `OrderService` / `OrderServiceImpl`

**Order Status:** `OPEN`, `CLOSED`, `CANCELLED`
**Payment Status:** `UNPAID`, `PARTIALLY_PAID`, `PAID`

**Key Design Pattern:** Price snapshots - `unit_price_cents` is stored at time of sale

**Implementation Status:** Scaffolded only (all methods throw UnsupportedOperationException)

### 6. Payment Module (`payment/`)

**Purpose:** Handles payment processing with multiple methods.

**Components:**
- `OrderPayment` entity - Individual payment records
- `Refund` entity - Refund tracking
- `PaymentController` - Endpoints at `/api/payments`
- `PaymentService` / `PaymentServiceImpl`
- `StripeAdapter` (placeholder) - Payment gateway integration

**Payment Methods:** `CARD`, `CASH`, `GIFT_CARD`
**Payment Status:** `AUTHORIZED`, `CAPTURED`, `FAILED`

**Implementation Status:** Scaffolded only (Stripe integration not complete)

### 7. Pricing Module (`pricing/`)

**Purpose:** Tax rate management and pricing calculations.

**Components:**
- `TaxRate` entity - Versioned, immutable tax rates
- `Discount` entity - Order/item discounts
- `PricingController` - Endpoints at `/api/pricing`
- `PricingService` / `PricingServiceImpl`

**Key Design Pattern:** Tax rates are versioned with `effective_from` and `effective_to` dates. Historical orders reference specific tax rate versions.

**Implementation Status:** Scaffolded only

### 8. Reservation Module (`reservation/`)

**Purpose:** Manages appointments and bookings.

**Components:**
- `Reservation` entity - Appointment with service, employee, customer contact, time slot
- `ReservationController` - Endpoints at `/api/reservations`
- `ReservationService` / `ReservationServiceImpl`

**Reservation Status:** `BOOKED`, `CANCELLED`, `COMPLETED`

**Implementation Status:**
- Read operations: Working
- Availability checking: Working
- Create/Update/Cancel: Not implemented (TODO)

### 9. Inventory Module (`inventory/`)

**Purpose:** Stock management (PRO feature only).

**Components:**
- `StockItem` entity - Tracks quantity_on_hand and reserved_quantity
- `InventoryController` - Endpoints at `/api/inventory`
- `InventoryService` / `InventoryServiceImpl`

**Two-Phase Stock Pattern:**
1. `reserveStock()` - Decrements available stock when item added to order
2. `commitReservation()` - Decrements on-hand when order closes
3. `releaseReservation()` - Restores stock when order cancelled

**Implementation Status:** Mostly working (7/8 methods implemented)

### 10. Audit Module (`audit/`)

**Purpose:** Action logging for compliance and security.

**Components:**
- `ActionLog` entity - Records actor, action_type, target, before/after data
- `AuditService` / `AuditServiceImpl`

**Action Types:** `order.created`, `payment.captured`, `user.updated`, etc.

**Implementation Status:** Partially working (basic logging works)

## Database Configuration

### Development (H2)
```properties
spring.profiles.active=dev
spring.datasource.url=jdbc:h2:mem:cps
spring.h2.console.enabled=true
spring.h2.console.path=/h2-console
```
Access H2 console at: `http://localhost:8080/h2-console`

### Production (PostgreSQL)
```properties
spring.profiles.active=prod
spring.datasource.url=jdbc:postgresql://localhost:5432/cps
```

## Security Configuration

**Current State:** All endpoints are permitted (no JWT filtering active)

**Location:** `config/SecurityConfig.java`

**Configured:**
- BCrypt password encoder
- CORS configuration
- Stateless session management
- CSRF disabled (for API usage)

**Not Yet Implemented:**
- JWT Authentication Filter
- `@PreAuthorize` annotations on endpoints

## Exception Handling

**Global Handler:** `GlobalExceptionHandler` with `@RestControllerAdvice`

**Handled Exceptions:**
- `ResourceNotFoundException` → 404 NOT FOUND
- `BusinessException` → 400 BAD REQUEST
- Generic exceptions → 500 INTERNAL SERVER ERROR

**Response Format:**
```json
{
  "timestamp": "2025-01-15T10:30:00",
  "status": 404,
  "error": "Not Found",
  "message": "User not found with id: xyz"
}
```

## Test Data Initialization

`DataInitializer.java` creates test users on startup:

| Email | Password | Role | Employee Type |
|-------|----------|------|---------------|
| admin | 123 | OWNER | - |
| employee | 123 | EMPLOYEE | FOOD_SERVICE |
| stylist | 123 | EMPLOYEE | BEAUTY_SPA |
| user | 123 | USER | - |

All users belong to "CPS Admin" merchant with PRO plan.

### Enums

**UserRole:** `OWNER`, `MANAGER`, `EMPLOYEE`, `USER`

**EmployeeType:** `FOOD_SERVICE`, `BEAUTY_SPA`
- `FOOD_SERVICE` - Restaurant, catering, food service workers
- `BEAUTY_SPA` - Salon, spa, wellness service workers

## Entity Relationships

```
Merchant (1) ─────< (N) User
    │
    ├──< Product ─────< ProductVariation
    │
    ├──< Service
    │
    ├──< TaxRate
    │
    ├──< Order ─────< OrderLine
    │       │              │
    │       │              └── references TaxRate (immutable snapshot)
    │       │
    │       └──< OrderPayment
    │               │
    │               └──< Refund
    │
    ├──< Reservation
    │
    └──< StockItem
```

## Running the Backend

```bash
# Development mode (H2)
./mvnw spring-boot:run

# Production mode (PostgreSQL)
./mvnw spring-boot:run -Dspring.profiles.active=prod

# Build with tests
./mvnw clean install

# Run tests only
./mvnw test
```

Default port: `8080`
