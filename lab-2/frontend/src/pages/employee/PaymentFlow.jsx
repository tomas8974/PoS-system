import { useEffect, useState } from "react";
import {
  Typography,
  Box,
  Button,
  Alert,
  CircularProgress,
  Paper,
  Stack,
  Divider,
} from "@mui/material";
import { useNavigate, useLocation } from "react-router-dom";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import StripePaymentForm from "../../components/forms/StripePaymentForm";
import { STRIPE_CONFIG } from "../../config/stripe";
import EmployeeLayout from "../../components/layout/EmployeeLayout";
import { formatApiError } from "../../utils/errorUtils";

const stripePromise = loadStripe(STRIPE_CONFIG.publicKey);

export default function PaymentFlow() {
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const order = location.state?.order;

  // Redirect if no order data
  useEffect(() => {
    if (!order) {
      navigate("/employee/orders");
    }
  }, [order, navigate]);

  // Show loading while checking for order
  if (!order) {
    return (
      <EmployeeLayout>
        <Box sx={{ display: "flex", justifyContent: "center", mt: 10 }}>
          <CircularProgress />
        </Box>
      </EmployeeLayout>
    );
  }

  // Support both frontend mock format and backend API format
  const items = order.items || order.lines || [];

  // Get tip and discount from order (passed from OrderManagement)
  const tipCents = order.tipCents || 0;
  const discountCents = order.discountCents || 0;
  const discountId = order.discountId || null;
  const discountName = order.discountName || null;

  // Calculate totals (handle both price formats)
  const subtotalCents = items.reduce((sum, item) => {
    const qty = item.quantity || item.qty || 1;
    // Backend uses unitPriceCents/lineTotalCents, mock uses price (in EUR)
    if (item.lineTotalCents) {
      return sum + item.lineTotalCents;
    }
    const priceCents = item.unitPriceCents || (item.price * 100);
    return sum + priceCents * qty;
  }, 0);

  const afterDiscountCents = subtotalCents - discountCents;
  const taxRate = 0.08;
  const taxCents = Math.round(afterDiscountCents * taxRate);
  const totalCents = afterDiscountCents + taxCents + tipCents;

  const handlePaymentSuccess = () => {
    setSuccess(true);
    setTimeout(() => {
      navigate("/employee/dashboard");
    }, 2000);
  };

  const handlePaymentError = (err) => {
    setError(formatApiError(err, "Payment failed. Please try again or use a different payment method."));
  };

  return (
    <EmployeeLayout>
      <Box sx={{ px: 12, pl: 20, mt: 4 }}>
        <Paper
          elevation={3}
          sx={{
            borderRadius: 4,
            p: 4,
            width: "60%",
            bgcolor: "#fafafa",
          }}
        >
          <Typography variant="h5" sx={{ fontWeight: "bold", mb: 3 }}>
            Checkout
          </Typography>

          {success && (
            <Alert severity="success" sx={{ mb: 2 }}>
              Payment successful! Redirecting...
            </Alert>
          )}

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {/* Order Summary */}
          <Typography variant="h6" sx={{ mb: 2, color: "text.secondary" }}>
            Order Summary
          </Typography>

          <Stack spacing={1} sx={{ mb: 2 }}>
            {items.map((item, index) => {
              const name = item.itemName || item.name;
              const qty = item.quantity || item.qty || 1;
              const unitPrice = item.unitPriceCents
                ? item.unitPriceCents / 100
                : item.price || 0;
              const lineTotal = item.lineTotalCents
                ? item.lineTotalCents / 100
                : unitPrice * qty;

              return (
                <Box
                  key={index}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    py: 0.5,
                  }}
                >
                  <Typography>
                    {qty}x {name}
                  </Typography>
                  <Typography>EUR {lineTotal.toFixed(2)}</Typography>
                </Box>
              );
            })}
          </Stack>

          <Divider sx={{ my: 2 }} />

          {/* Totals */}
          <Stack spacing={1} sx={{ mb: 3 }}>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                color: "text.secondary",
              }}
            >
              <Typography>Subtotal:</Typography>
              <Typography>EUR {(subtotalCents / 100).toFixed(2)}</Typography>
            </Box>
            {discountCents > 0 && (
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "success.main",
                }}
              >
                <Typography>Discount{discountName ? ` (${discountName})` : ""}:</Typography>
                <Typography>-EUR {(discountCents / 100).toFixed(2)}</Typography>
              </Box>
            )}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                color: "text.secondary",
              }}
            >
              <Typography>Tax (8%):</Typography>
              <Typography>EUR {(taxCents / 100).toFixed(2)}</Typography>
            </Box>
            {tipCents > 0 && (
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "primary.main",
                }}
              >
                <Typography>Tip:</Typography>
                <Typography>EUR {(tipCents / 100).toFixed(2)}</Typography>
              </Box>
            )}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <Typography sx={{ fontWeight: "bold", fontSize: "1.1rem" }}>
                Total:
              </Typography>
              <Typography sx={{ fontWeight: "bold", fontSize: "1.1rem" }}>
                EUR {(totalCents / 100).toFixed(2)}
              </Typography>
            </Box>
          </Stack>

          <Divider sx={{ my: 3 }} />

          {/* Stripe Payment Form */}
          <Elements stripe={stripePromise}>
            <StripePaymentForm
              orderId={order.id}
              amountCents={totalCents}
              onSuccess={handlePaymentSuccess}
              onError={handlePaymentError}
            />
          </Elements>

          {/* Cancel Button */}
          <Box sx={{ display: "flex", justifyContent: "center", mt: 3 }}>
            <Button
              variant="outlined"
              onClick={() => navigate("/employee/orders")}
              disabled={success}
            >
              Cancel
            </Button>
          </Box>
        </Paper>
      </Box>
    </EmployeeLayout>
  );
}
