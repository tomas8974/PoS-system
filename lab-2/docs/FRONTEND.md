# Frontend Architecture Documentation

## Overview

CPS (Centralized Point of Sales) frontend is a React 19 single-page application (SPA) built with Vite 7. It provides role-based interfaces for Admin, Employee, and User personas.

## Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| React | 19 | UI Framework |
| Vite | 7 | Build Tool & Dev Server |
| Material-UI (MUI) | 7 | Component Library |
| React Router | 7 | Client-side Routing |
| Redux Toolkit | - | Global State (available but minimal use) |
| Zustand | - | Lightweight State Management |
| React Hook Form | - | Form Handling |
| Axios | - | HTTP Client |

## Project Structure

```
frontend/src/
├── api/                    # API integration modules
│   ├── authApi.js          # Authentication API
│   ├── merchantApi.js      # Merchant CRUD API
│   ├── userApi.js          # User/Employee CRUD API
│   ├── catalogApi.js       # Products, Services, Variations API
│   └── orderApi.js         # Order management API
├── components/
│   ├── common/             # Reusable UI components
│   │   ├── ActionButton.jsx
│   │   ├── DataTable.jsx
│   │   ├── EmployeeTypeChip.jsx  # Employee type indicator with icons
│   │   ├── SearchBar.jsx
│   │   └── StatusChip.jsx
│   ├── forms/              # Form components
│   │   ├── AddEmployeeForm.jsx
│   │   ├── AddProductForm.jsx
│   │   └── AddServiceForm.jsx
│   └── layout/             # Layout components
│       ├── AdminNavbar.jsx
│       ├── EmployeeNavbar.jsx
│       ├── Sidebar.jsx
│       └── UserNavbar.jsx
├── context/
│   ├── AuthContext.jsx     # Authentication state
│   └── UserRoleContext.jsx # Role mapping
├── hooks/                  # Custom React hooks
│   ├── useAuth.js
│   ├── useLocalStorage.js
│   └── useForm.js
├── pages/
│   ├── admin/              # Admin role pages
│   ├── auth/               # Login & Register
│   ├── employee/           # Employee role pages
│   └── user/               # Customer-facing pages
├── routes/
│   ├── AppRouter.jsx       # Main router configuration
│   └── ProtectedRoute.jsx  # Role-based route guard
├── theme/                  # MUI theme customization
├── utils/                  # Utility functions & constants
└── main.jsx               # Application entry point
```

## Pages by Role

### Authentication Pages (`pages/auth/`)

| Page | Route | Status |
|------|-------|--------|
| SignIn.jsx | `/signin` | Working (API integrated) |
| Register.jsx | `/register` | UI only (API not wired) |

### Admin Pages (`pages/admin/`)

| Page | Route | Purpose | Status |
|------|-------|---------|--------|
| EmployeeManagement.jsx | `/admin/employee-management` | Manage employees | **Functional UI** - View/Add/Edit/Delete modals |
| BusinessManagement.jsx | `/admin/business-management` | Manage merchants | **Functional UI** - View/Add/Edit/Delete modals |
| OrderManagement.jsx | `/admin/order-management` | View all orders | **Functional UI** - View/Create/Edit/Complete/Cancel modals |
| CatalogueManagement.jsx | `/admin/catalogue-management` | Products & services | **Functional UI** - Full CRUD + Variations |

### Employee Pages (`pages/employee/`)

| Page | Route | Purpose | Status |
|------|-------|---------|--------|
| Dashboard.jsx | `/employee/dashboard` | Daily appointments/orders | **Enhanced** - Type-specific UI |
| OrderManagement.jsx | `/employee/order-management` | Active order detail | UI with test data |
| PaymentFlow.jsx | `/employee/payment-flow` | Process payments | UI only |
| OrderHistory.jsx | `/employee/order-history` | Past orders | UI with test data |

**Employee Type-Specific Features:**
- **FOOD_SERVICE** (Restaurant): Orange theme, "Orders" terminology, table-based workflow
- **BEAUTY_SPA** (Salon): Pink theme, "Appointments" terminology, client-based workflow

### User Pages (`pages/user/`)

| Page | Route | Purpose | Status |
|------|-------|---------|--------|
| Home.jsx | `/user/home` | Landing page | UI with test data |
| SearchResults.jsx | `/user/search` | Search businesses | UI only |
| BusinessView.jsx | `/user/business/:id` | View business | UI only |
| Booking.jsx | `/user/booking` | Book appointment | UI only |
| Payment.jsx | `/user/payment` | Make payment | UI only |

## Authentication Flow

### Current Implementation

1. User submits credentials on SignIn page
2. `authApi.loginUser()` calls `POST /api/auth/login`
3. On success, user data stored in localStorage (`app_user` key)
4. `AuthContext` provides user state to app
5. `ProtectedRoute` checks role for route access

### AuthContext API

```javascript
const { user, login, logout, clearError, error, loading } = useAuth();

// User object structure
{
  id: "uuid",
  email: "user@example.com",
  name: "John Doe",
  role: "admin",        // Frontend role (admin, employee, user)
  backendRole: "OWNER", // Backend role (OWNER, MANAGER, EMPLOYEE, USER)
  employeeType: "FOOD_SERVICE" // Employee type (FOOD_SERVICE, BEAUTY_SPA) - only for employees
}
```

### Role Mapping

| Backend Role | Frontend Role | Access |
|--------------|---------------|--------|
| OWNER | admin | Full admin access |
| MANAGER | admin | Admin access |
| EMPLOYEE | employee | Employee dashboard |
| USER | user | Customer interface |

## API Integration

### Existing API Modules

#### authApi.js
```javascript
// Login user
loginUser(email, password) → { id, email, name, role }

// Role mapping helper
mapRole(backendRole) → frontendRole
```

#### merchantApi.js
```javascript
fetchMerchants()           → GET /api/merchants
fetchMerchantById(id)      → GET /api/merchants/{id}
createMerchant(data)       → POST /api/merchants
updateMerchant(id, data)   → PATCH /api/merchants/{id}
deleteMerchant(id)         → DELETE /api/merchants/{id}
```

#### userApi.js
```javascript
fetchUsers()                → GET /api/users
fetchUserById(id)           → GET /api/users/{id}
fetchUsersByMerchant(id)    → GET /api/users/merchant/{id}
createUser(data)            → POST /api/users
updateUser(id, data)        → PATCH /api/users/{id}
deleteUser(id)              → DELETE /api/users/{id}
```

#### catalogApi.js
```javascript
// Products
fetchProducts(merchantId)           → GET /api/products
fetchProductById(id)                → GET /api/products/{id}
createProduct(data)                 → POST /api/products
updateProduct(id, data)             → PATCH /api/products/{id}
deleteProduct(id)                   → DELETE /api/products/{id}

// Product Variations
fetchProductVariations(productId)   → GET /api/products/{id}/variations
createProductVariation(productId, data) → POST /api/products/{id}/variations

// Services
fetchServices(merchantId)           → GET /api/services
fetchServiceById(id)                → GET /api/services/{id}
createService(data)                 → POST /api/services
updateService(id, data)             → PATCH /api/services/{id}
deleteService(id)                   → DELETE /api/services/{id}
```

#### orderApi.js
```javascript
fetchOrders(merchantId)     → GET /api/orders
fetchOrderById(id)          → GET /api/orders/{id}
createOrder(data)           → POST /api/orders
updateOrder(id, data)       → PATCH /api/orders/{id}
updateOrderStatus(id, status) → PATCH /api/orders/{id}/status
closeOrder(id)              → POST /api/orders/{id}/close
cancelOrder(id)             → POST /api/orders/{id}/cancel
addOrderLine(id, lineData)  → POST /api/orders/{id}/lines
removeOrderLine(id, lineId) → DELETE /api/orders/{id}/lines/{lineId}
```

### Missing API Modules (Need Implementation)

| Module | Endpoints | Priority |
|--------|-----------|----------|
| `paymentApi.js` | Payments, Refunds | High |
| `reservationApi.js` | Reservations | High |
| `pricingApi.js` | Tax rates, Discounts | Medium |
| `inventoryApi.js` | Stock management | Low |

## Routing Configuration

### Route Protection

```jsx
<ProtectedRoute allowedRoles={['admin']}>
  <AdminPage />
</ProtectedRoute>
```

### Route Structure

```
/                       → Redirect based on role
/signin                 → SignIn (public)
/register               → Register (public)

/admin/*                → Admin routes (OWNER, MANAGER)
  /employee-management
  /business-management
  /order-management
  /catalogue-management

/employee/*             → Employee routes (EMPLOYEE)
  /dashboard
  /order-management
  /payment-flow
  /order-history

/user/*                 → User routes (USER)
  /home
  /search
  /business/:id
  /booking
  /payment
```

## Component Patterns

### DataTable Component

Used across admin pages for displaying tabular data.

```jsx
<DataTable
  columns={[
    { field: 'name', headerName: 'Name' },
    { field: 'email', headerName: 'Email' },
  ]}
  rows={data}
  onEdit={(row) => handleEdit(row)}
  onDelete={(row) => handleDelete(row)}
/>
```

### Form Components

Forms use React Hook Form pattern:

```jsx
const { register, handleSubmit, formState: { errors } } = useForm();

<TextField
  {...register('email', { required: true })}
  error={!!errors.email}
  helperText={errors.email?.message}
/>
```

### Layout Components

Each role has a specific navbar:
- `AdminNavbar` - Top navigation with Employee, Business, Order, Catalog tabs
- `EmployeeNavbar` - Side menu with New Order, Orders, Clock-In/Out
- `UserNavbar` - Header with search, profile, cart

## State Management

### Local State
- `useState` for UI toggles and form inputs
- `useReducer` for complex local state

### Authentication State
- `AuthContext` provides global auth state
- User persisted in localStorage

### Server State (Planned)
- React Query (TanStack Query) recommended for API data
- Currently using local state with test data

## Styling

### Theme Configuration

Located in `theme/` directory. Uses MUI's theming system.

```javascript
const theme = createTheme({
  palette: {
    primary: { main: '#1976d2' },
    secondary: { main: '#dc004e' },
  },
});
```

### Component Styling

Uses MUI's `sx` prop and styled components:

```jsx
<Box sx={{ p: 2, display: 'flex', gap: 2 }}>
  <Typography variant="h6">Title</Typography>
</Box>
```

## Development

### Start Development Server

```bash
cd frontend
npm install
npm run dev
```

Default port: `3000`

### Build for Production

```bash
npm run build
npm run preview  # Preview production build
```

### Linting

```bash
npm run lint
```

## API Proxy Configuration

Vite dev server proxies `/api/*` requests to backend:

```javascript
// vite.config.js
export default {
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
};
```

## Known Issues

1. **No JWT Token Handling** - Auth stores user data but not JWT tokens
2. **No Axios Interceptors** - Bearer token not automatically attached to requests
3. **Test Data on Non-Admin Pages** - Employee and User pages still use hardcoded data
4. **No Loading States** - Pages don't show loading indicators during API calls
5. **No Error Handling** - API errors not properly displayed to users
6. **Admin Pages Use Local State** - All admin pages have functional UI but use local state instead of API calls (ready to wire to backend)

## Recent Changes

### Employee Type System (November 2024)

Added employee type distinction to differentiate between food service and beauty/spa workers:

**New Components:**
- `EmployeeTypeChip.jsx` - Displays employee type with icon and color
  - FOOD_SERVICE: Restaurant icon, orange theme
  - BEAUTY_SPA: Spa icon, pink theme

**Updated Pages:**
- **Employee Dashboard** - Type-specific UI:
  - Different color themes (orange for food service, pink for spa)
  - Different terminology ("Orders" vs "Appointments", "Take Order" vs "Start Service")
  - Different sample data based on employee type
  - Employee type chip displayed in header
- **Admin EmployeeManagement** - Added "Type" column and selector in Add/Edit dialogs

**Backend Integration:**
- `EmployeeType` enum: `FOOD_SERVICE`, `BEAUTY_SPA`
- User entity includes `employeeType` field
- Login response includes `employeeType`
- AuthContext stores `employeeType`

### Admin Pages (November 2024)
All 4 admin pages now have fully functional UI with modals:

- **BusinessManagement**: View details, Add/Edit/Delete business with plan selection
- **EmployeeManagement**: View details, Add/Edit/Delete employee with role/status/type
- **CatalogueManagement**:
  - Products: View details (with variations), Add/Edit/Delete product, Add variation with price modifier
  - Services: View details, Add/Edit/Delete service with duration
- **OrderManagement**: View order details with items, Create/Edit order, Mark complete, Cancel order

All modals include:
- Form validation (required fields)
- Success notifications via Snackbar
- Confirmation dialogs for destructive actions
- Disabled actions for completed/cancelled orders
