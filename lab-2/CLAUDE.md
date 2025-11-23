# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ChillBill - A centralized POS and Booking Management system for catering and beauty industries with role-based access control (Admin, Employee, User).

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
