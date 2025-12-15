# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Centralized Point of Sales (CPS) System - a full-stack SaaS application for small/medium businesses in catering (restaurants, cafes, bars) and beauty sectors (salons, barbershops, spas). Features subscription-based plans (FREE, BASIC, PRO) with feature gating.

## Development Commands

### Full Stack (Docker Compose)
```bash
docker-compose up --build          # Start both services
# Frontend: http://localhost:3000
# Backend: http://localhost:8080
```

### Backend Only
```bash
cd backend
./mvnw spring-boot:run             # Run dev server (port 8080)
./mvnw clean compile               # Compile
./mvnw test                        # Run tests
./mvnw test -Dtest=ClassName       # Run single test class
./mvnw test -Dtest=ClassName#method # Run single test method
```

### Frontend Only
```bash
cd frontend
npm install                        # Install dependencies
npm run dev                        # Dev server (port 3000)
npm run build                      # Production build
npm run lint                       # ESLint
```

## Architecture

### Backend (Java 21 + Spring Boot 3.5)
Domain-driven modular structure at `backend/src/main/java/com/sales/pos_system/`:

| Module | Purpose |
|--------|---------|
| `auth/` | JWT authentication, login |
| `user/` | Employee/user CRUD |
| `merchant/` | Business management |
| `catalog/` | Products, services, variations |
| `order/` | Order lifecycle |
| `payment/` | Stripe integration |
| `pricing/` | Tax rates, discounts |
| `reservation/` | Bookings/appointments |
| `inventory/` | Stock management (PRO) |
| `sms/` | Twilio notifications |
| `config/` | Security, CORS, JWT config |

Each module follows: `controller/` → `service/` → `repository/` → `entity/` with DTOs and mappers.

### Frontend (React 19 + Vite + MUI)
Structure at `frontend/src/`:

| Directory | Purpose |
|-----------|---------|
| `api/` | Axios API integration layer |
| `components/common/` | Reusable UI components |
| `components/forms/` | Form components |
| `components/layout/` | Layouts, Navbar, Sidebar, ProtectedRoute |
| `context/` | AuthContext, UserRoleContext |
| `pages/admin/` | OWNER/MANAGER pages |
| `pages/employee/` | Employee dashboard, orders, bookings |
| `pages/user/` | Customer-facing pages |
| `routes/` | AppRouter configuration |

### Database
- PostgreSQL on Supabase (managed)
- Migrations: `supabase/migrations/`
- Hibernate: validate mode (no auto-DDL)

## Key Patterns

1. **Employee Types**: `FOOD_SERVICE` (restaurants) vs `BEAUTY_SPA` (salons) - different UI themes and terminology
2. **Roles**: ADMIN, MANAGER, EMPLOYEE - route protection in frontend
3. **Versioned Tax Rates**: Immutable historical records for audit
4. **Two-Phase Inventory**: Reserve → Commit/Release pattern
5. **Price Snapshots**: Store prices at order time

## Environment Variables

Required in `.env`:
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` - Database
- `JWT_SECRET` - Authentication
- `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET` - Payments
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` - SMS

## Test Accounts

| Email | Password | Role |
|-------|----------|------|
| admin | 123 | ADMIN |
| employee | 123 | EMPLOYEE (FOOD_SERVICE) |
| stylist | 123 | EMPLOYEE (BEAUTY_SPA) |

## API Proxy

Frontend dev server proxies `/api/*` requests to `http://localhost:8080` (configured in `frontend/vite.config.js`).
