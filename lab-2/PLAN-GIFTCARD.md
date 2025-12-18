# Plan: Unified Discount System (Including Gift Cards)

## Goal
Rework discounts to function like taxes:
- Applicable to whole order OR individual items
- Gift cards become a type of discount (not a payment method)
- Remove "Gift Card" payment tab - only Card and Cash remain

## Current State
- Gift cards ARE already discounts (FIXED_AMOUNT with reusable=false)
- BUT gift card is a separate PAYMENT METHOD (3 tabs: Card, Gift Card, Cash)
- Discounts only apply at order level, not per-item

## Target State
- Discounts can be applied per-item (like taxes)
- Gift cards are just discounts that deduct from stored balance
- Payment methods: only Card and Cash
- Applied discounts reduce total, then pay remainder

---

## Key Concepts

### Discount Types
| Type | reusable | Behavior |
|------|----------|----------|
| PERCENTAGE | true | e.g., 20% off, unlimited uses |
| FIXED_AMOUNT | true | e.g., €5 off coupon, unlimited uses |
| FIXED_AMOUNT | false | **Gift Card** - balance depletes on use |

### Discount Scope
| Scope | Description |
|-------|-------------|
| `BASKET_ONLY` | Can only be applied to whole order, not individual items |
| `ITEM_OR_BASKET` | Can be applied to specific items OR whole order |

### Discount Eligibility (for ITEM_OR_BASKET scope)
- `eligibleProducts` empty + `eligibleServices` empty = applies to ALL items
- `eligibleProducts` has IDs = only applies to those specific products
- `eligibleServices` has IDs = only applies to those specific services

### Per-Item Discount Rule
- **Single discount per item** (not multi-select like taxes)
- One item can have ONE discount applied to it

### Gift Card Balance Flow
```
Customer has €25 gift card
Order total: €21
Apply gift card discount: -€21
Gift card balance: €25 - €21 = €4 (saved for later)
Payment due: €0.00 (no payment needed)
```

```
Customer has €10 gift card
Order total: €25
Apply gift card discount: -€10
Gift card balance: €0 (depleted)
Payment due: €15 (pay via Card or Cash)
```

---

## Implementation Steps

### Step 1: Backend - Add Discount Scope Field

**Files to modify:**
- `Discount.java` - Add `scope` enum field (BASKET_ONLY, ITEM_OR_BASKET)
- `DiscountCreateRequest.java` - Add `scope` field
- `DiscountResponse.java` - Add `scope` field

**Scope Enum:**
```java
public enum DiscountScope {
    BASKET_ONLY,      // Can only apply to whole order
    ITEM_OR_BASKET    // Can apply to items or whole order
}
```

### Step 2: Backend - Per-Item Discount Support (Single)

**Files to modify:**
- `OrderLine.java` - Add `discount` ManyToOne (single, not multi-select)
- `OrderController.java` - Add endpoints for line-level discount

**New Endpoints:**
```
PUT /api/orders/{orderId}/lines/{lineId}/discount/{discountId}  - Apply single discount
DELETE /api/orders/{orderId}/lines/{lineId}/discount            - Remove discount
```

### Step 3: Backend - Gift Card as Discount Application

**Modify PricingService:**
- When applying a gift card discount:
  - Check balance
  - Deduct used amount from `discount.value`
  - Return applied amount (may be less than order total)
- Ensure payment never goes below €0.00

**Files to modify:**
- `PricingServiceImpl.java` - Add `applyGiftCardDiscount()` method
- `DiscountResponse.java` - Ensure `value` (balance) is returned

### Step 4: Frontend - Remove Gift Card Payment Tab

**File:** `OrderProcessing.jsx`

Changes:
- Remove "Gift Card" tab from payment section (keep Card + Cash only)
- Remove gift card balance checking UI from payment
- Remove `handleGiftCardPayment()` handler

### Step 5: Frontend - Per-Item Discount Selection (Single)

**File:** `OrderProcessing.jsx`

Add per-item discount UI (single select, not multi like taxes):
```
2x Burger                              EUR 15.00
  Tax: [VAT 21%] ✏️
  Discount: SUMMER20 -10% ✏️       <-- Single discount
```

Changes:
- Add `item.discountId` field (single, not array)
- Add discount dropdown/selector per item (only show ITEM_OR_BASKET scope discounts)
- Calculate per-item discounts in total

### Step 6: Frontend - Gift Card as Discount

**In Discount Section:**
- Show gift cards in available discounts list
- When selecting a gift card:
  - Show current balance
  - Apply up to balance amount
  - Update remaining balance after save

**UI Concept:**
```
Basket Discounts:
[✓ GIFT25 (€25.00 balance)] [  SUMMER20 -20%] [  VIP10 -10%]

Applied: GIFT25 - Using €21.00 of €25.00 (€4.00 will remain)
```

### Step 7: Frontend - Update orderApi.js

Add new functions:
```js
applyLineDiscount(orderId, lineId, discountId)
removeLineDiscount(orderId, lineId)
```

### Step 8: Update Calculation Logic

**In OrderProcessing.jsx:**

```js
// Current: only basket-wide discount
let discountValue = selectedDiscount ? ... : 0;

// New: basket + per-item discounts
let basketDiscountCents = calculateBasketDiscount(selectedDiscountIds, afterTaxCents);
let itemDiscountCents = calculateItemDiscounts(items, availableDiscounts);
let totalDiscountCents = basketDiscountCents + itemDiscountCents;

// For gift cards: cap at balance
if (isGiftCard(discount)) {
  appliedAmount = Math.min(discount.value * 100, remainingTotal);
}

// Final total (never below 0)
let totalCents = Math.max(0, subtotalCents + taxCents - totalDiscountCents + tipCents);
```

---

## Files to Create/Modify

| Action | File | Purpose |
|--------|------|---------|
| CREATE | `OrderLineDiscount.java` | Junction entity for line-level discounts |
| CREATE | `OrderLineDiscountRepository.java` | Repository |
| MODIFY | `OrderLine.java` | Add `discounts` relationship |
| MODIFY | `OrderController.java` | Add line discount endpoints |
| MODIFY | `PricingServiceImpl.java` | Gift card deduction logic |
| MODIFY | `OrderProcessing.jsx` | Remove gift card payment, add per-item discounts |
| MODIFY | `orderApi.js` | Add line discount API calls |

---

## UI Mockup

### Per-Item View (Edit Mode)
```
┌─────────────────────────────────────────────────────────┐
│ 2x Burger                                    EUR 15.00  │
│   Tax: [VAT 21%] ✏️                                     │
│   Discount: HAPPY10 -10% ✏️                 <-- SINGLE  │
├─────────────────────────────────────────────────────────┤
│ 1x Beer                                       EUR 5.00  │
│   Tax: [VAT 21%] [Alcohol 5%] ✏️            <-- MULTI   │
│   Discount: None ✏️                                     │
└─────────────────────────────────────────────────────────┘

Note: Taxes = multi-select chips, Discount = single dropdown
```

### Basket Discounts Section
```
Basket Discounts:
[✓ GIFT25 €25.00] [  SUMMER20 -20%] [  LOYALTY5 -€5]

Gift Card Applied: Using €18.50 of €25.00 balance
                   (€6.50 will remain after payment)
```

### Payment Section (Always Shown)
```
Payment Method:
┌─────────┬─────────┐
│  Card   │  Cash   │
└─────────┴─────────┘

Amount Due: EUR 0.00  <-- Even if zero, show payment step
(Fully covered by gift card discount)

[Complete Order] button
```

---

## Calculation Order

1. Calculate subtotal (sum of item prices)
2. Calculate per-item discounts
3. Calculate basket-wide discounts
4. Calculate taxes (on discounted amounts)
5. Add tip
6. Final total = MAX(0, subtotal - discounts + taxes + tip)
7. If gift card applied and total ≤ 0, no payment needed

---

## Gift Card Balance Management

**When applying gift card discount:**
```
1. Check gift card balance (discount.value)
2. Calculate max applicable: MIN(balance, orderTotal)
3. Apply discount for that amount
4. On order completion: deduct from gift card balance
5. Save remaining balance back to discount.value
```

**Example:**
```
Gift card GIFT25 has €25.00 balance
Order total after other discounts: €18.00
Applied: €18.00
New balance: €25.00 - €18.00 = €7.00
Payment due: €0.00
```
