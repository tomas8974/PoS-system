# Implementation Plan: Separate Order/Reservation Flows with Subvariants

## Overview

Split the NewBooking page into two distinct flows and add product/service subvariant support:

1. **NewOrder.jsx** (FOOD_SERVICE) - Simple product selection with accordion menu, stock display, immediate order creation → payment
2. **NewReservation.jsx** (BEAUTY_SPA) - Full booking flow with services, date/time picker, staff assignment
3. **Subvariant system** - Products/services with parent-child hierarchy shown as expandable accordions
4. **Seed data** - Add product hierarchy examples (Burger → Spicy Burger, etc.)

---

## Phase 1: Seed Data with Hierarchy

### Step 1.1: Add product hierarchy to seed data

**File:** `supabase/migrations/00000000000001_seed_data.sql`

Update products to use parent-child hierarchy:

**CPS Food - Product Categories with Variants:**
```
Burgers (parent, $0 - not orderable directly)
  ├── Classic Burger ($10.99)
  ├── Spicy Burger ($11.99)
  └── Cheese Burger ($12.49)

Pizza (parent)
  ├── Margherita ($14.99)
  ├── Pepperoni ($16.99)
  └── Veggie ($15.99)

Drinks (parent)
  ├── Soda ($2.99)
  ├── Coffee ($3.99)
  ├── Beer ($5.99)
  └── Milkshake ($4.99)

Sides (parent)
  ├── Fries ($4.99)
  ├── Nachos ($9.99)
  └── Salad ($8.99)

Desserts (parent)
  ├── Ice Cream ($5.99)
  └── Cheesecake ($6.99)
```

**CPS Beauty - Service Categories:**
```
Hair Services (parent)
  ├── Haircut ($25, 30min)
  ├── Hair Coloring ($75, 90min)
  ├── Balayage ($120, 120min)
  └── Beard Trim ($15, 15min)

Nail Services (parent)
  ├── Manicure ($35, 45min)
  ├── Pedicure ($45, 60min)
  └── Gel Nails ($50, 60min)

Body Treatments (parent)
  ├── Massage ($60, 60min)
  ├── Deep Tissue Massage ($80, 75min)
  └── Facial ($55, 45min)
```

### Step 1.2: Update stock items for new products

Create stock items for all child products (not parents).

---

## Phase 2: New Order Page (FOOD_SERVICE)

### Step 2.1: Create NewOrder.jsx

**File:** `frontend/src/pages/employee/NewOrder.jsx` (NEW)

**Design:**
- Accordion-style category menu (expandable)
- Click category → expand to show variants
- Each variant shows: name, price, stock level
- Click variant → add to cart
- Cart shows selected items with quantity controls
- Stock limit enforced (can't exceed available)
- No date/time selection needed (order is for now)
- "Create Order" button → creates OPEN order → navigates to PaymentFlow

**UI Layout:**
```
┌─────────────────────────────────────────────────────────────┐
│  New Order                                                  │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────┐  ┌──────────────────────────┐ │
│  │ MENU                    │  │ ORDER SUMMARY            │ │
│  │                         │  │                          │ │
│  │ ▼ Burgers               │  │ 2x Spicy Burger   $23.98 │ │
│  │   Classic Burger $10.99 │  │ 1x Fries          $4.99  │ │
│  │   ├─ Stock: 50          │  │ 3x Soda           $8.97  │ │
│  │   Spicy Burger $11.99   │  │ ────────────────────────  │ │
│  │   ├─ Stock: 35 [Add]    │  │ Subtotal:        $37.94  │ │
│  │   Cheese Burger $12.49  │  │                          │ │
│  │   ├─ Stock: 25 [Add]    │  │ [Create Order & Pay]     │ │
│  │                         │  │                          │ │
│  │ ► Pizza                 │  └──────────────────────────┘ │
│  │ ► Drinks                │                               │
│  │ ► Sides                 │                               │
│  │ ► Desserts              │                               │
│  └─────────────────────────┘                               │
└─────────────────────────────────────────────────────────────┘
```

**Key Features:**
- Fetch products grouped by parent
- Display as MUI Accordion components
- Show stock level next to each item
- Disable "Add" if stock = 0
- Limit quantity to available stock
- Immediate order creation flow

### Step 2.2: Order creation flow

```jsx
const handleCreateOrder = async () => {
  // Build order items from cart
  const orderItems = cartItems.map(item => ({
    productId: item.id,
    quantity: item.quantity,
  }));

  // Create order
  const order = await createOrder(merchantId, user.id, { items: orderItems });

  // Navigate to payment with the new order
  navigate("/employee/payment", { state: { order } });
};
```

---

## Phase 3: New Reservation Page (BEAUTY_SPA)

### Step 3.1: Create NewReservation.jsx

**File:** `frontend/src/pages/employee/NewReservation.jsx` (NEW)

**Design:**
- Accordion-style service menu (expandable by category)
- Single service selection (reservations are for one service)
- Date/time picker
- Staff assignment dropdown
- Customer contact form
- "Create Reservation" button

**UI Layout:**
```
┌─────────────────────────────────────────────────────────────┐
│  New Reservation                                            │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────┐  ┌──────────────────────────┐ │
│  │ SERVICES                │  │ BOOKING DETAILS          │ │
│  │                         │  │                          │ │
│  │ ▼ Hair Services         │  │ Selected: Haircut        │ │
│  │   ○ Haircut $25 (30min) │  │ Duration: 30 min         │ │
│  │   ○ Hair Coloring $75   │  │ Price: $25.00            │ │
│  │   ○ Balayage $120       │  │                          │ │
│  │   ○ Beard Trim $15      │  │ Staff: [Dropdown]        │ │
│  │                         │  │ Date:  [Date Picker]     │ │
│  │ ► Nail Services         │  │ Time:  [Time Slots]      │ │
│  │ ► Body Treatments       │  │                          │ │
│  │                         │  │ ─────────────────────────│ │
│  └─────────────────────────┘  │ CUSTOMER INFO            │ │
│                               │ Name: [____________]     │ │
│                               │ Phone: [____________]    │ │
│                               │ Email: [____________]    │ │
│                               │                          │ │
│                               │ [Create Reservation]     │ │
│                               └──────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

**Key Features:**
- Radio button selection (only one service)
- Services grouped by parent category
- Show duration for each service
- Full booking details panel

---

## Phase 4: Update Navigation & Routes

### Step 4.1: Update EmployeeLayout sidebar

**File:** `frontend/src/components/layout/EmployeeLayout.jsx`

Change navigation button based on employee type:
```jsx
<Button
  onClick={() => navigate(
    isFoodService ? "/employee/new-order" : "/employee/new-reservation"
  )}
>
  {isFoodService ? "New Order" : "New Booking"}
</Button>
```

### Step 4.2: Add routes

**File:** `frontend/src/routes/AppRouter.jsx`

Add new routes:
```jsx
<Route path="/employee/new-order" element={<NewOrder />} />
<Route path="/employee/new-reservation" element={<NewReservation />} />
```

Keep `/employee/new-booking` for backwards compatibility, redirect based on type.

---

## Phase 5: Reusable Components

### Step 5.1: Create ProductMenu component

**File:** `frontend/src/components/employee/ProductMenu.jsx` (NEW)

Reusable accordion menu for products:
```jsx
function ProductMenu({ products, stockData, onAddItem }) {
  // Group products by parent
  const grouped = groupByParent(products);

  return (
    <Box>
      {grouped.map(category => (
        <Accordion key={category.id}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography fontWeight="bold">{category.name}</Typography>
          </AccordionSummary>
          <AccordionDetails>
            {category.children.map(product => (
              <ProductItem
                key={product.id}
                product={product}
                stock={stockData[product.id]}
                onAdd={() => onAddItem(product)}
              />
            ))}
          </AccordionDetails>
        </Accordion>
      ))}
    </Box>
  );
}
```

### Step 5.2: Create ServiceMenu component

**File:** `frontend/src/components/employee/ServiceMenu.jsx` (NEW)

Similar accordion menu for services with radio selection.

---

## Files to Create/Modify

| File | Action | Description |
|------|--------|-------------|
| `supabase/migrations/00000000000001_seed_data.sql` | Modify | Add product/service hierarchy |
| `frontend/src/pages/employee/NewOrder.jsx` | Create | Order flow for FOOD_SERVICE |
| `frontend/src/pages/employee/NewReservation.jsx` | Create | Reservation flow for BEAUTY_SPA |
| `frontend/src/components/employee/ProductMenu.jsx` | Create | Accordion product menu |
| `frontend/src/components/employee/ServiceMenu.jsx` | Create | Accordion service menu |
| `frontend/src/components/layout/EmployeeLayout.jsx` | Modify | Update sidebar navigation |
| `frontend/src/routes/AppRouter.jsx` | Modify | Add new routes |
| `frontend/src/pages/employee/NewBooking.jsx` | Keep/Redirect | Redirect to appropriate page |

---

## Implementation Order

| Step | Description |
|------|-------------|
| 1 | Update seed data with product/service hierarchy |
| 2 | Create ProductMenu accordion component |
| 3 | Create ServiceMenu accordion component |
| 4 | Create NewOrder.jsx page |
| 5 | Create NewReservation.jsx page |
| 6 | Update EmployeeLayout navigation |
| 7 | Update routes in AppRouter |
| 8 | Test both flows |

---

## Testing

1. **FOOD_SERVICE flow:**
   - Login as `employee`
   - Click "New Order"
   - See accordion menu with Burgers, Pizza, etc.
   - Expand Burgers → see variants with stock
   - Add items to cart
   - Can't exceed stock limits
   - Create order → goes to payment

2. **BEAUTY_SPA flow:**
   - Login as `stylist`
   - Click "New Booking"
   - See accordion menu with Hair Services, Nail Services, etc.
   - Select one service
   - Pick date, time, staff
   - Enter customer info
   - Create reservation

---

## Key Technical Details

### Backend Support (Already Exists)
- Product/Service entities support `parent_id` for hierarchy
- `ProductResponse` includes `children` array and `parentId`/`parentName` fields
- Repository has `findByMerchantIdAndParentIsNull()` for root items
- Stock items exist via `stock_items` table

### API Endpoints
- `GET /api/catalog/products?merchantId=X` - returns all products with hierarchy info
- `GET /api/catalog/services?merchantId=X` - returns all services with hierarchy info
- `GET /api/inventory?merchantId=X` - returns stock data
- `POST /api/orders?merchantId=X&userId=Y` - create order with items
- `POST /api/reservations?merchantId=X` - create reservation
