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
  Tabs,
  Tab,
  TextField,
  Collapse,
} from "@mui/material";
import CreditCardIcon from "@mui/icons-material/CreditCard";
import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import LocalAtmIcon from "@mui/icons-material/LocalAtm";
import CallSplitIcon from "@mui/icons-material/CallSplit";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import { useNavigate, useLocation } from "react-router-dom";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import StripePaymentForm from "../../components/forms/StripePaymentForm";
import PaymentCollector from "../../components/payment/PaymentCollector";
import { STRIPE_CONFIG } from "../../config/stripe";
import EmployeeLayout from "../../components/layout/EmployeeLayout";
import { formatApiError } from "../../utils/errorUtils";
import giftCardApi from "../../api/giftCardApi";
import paymentApi from "../../api/paymentApi";
import { useAuth } from "../../context/AuthContext";
import { fetchTaxes } from "../../api/pricingApi";
import { applyOrderTaxes, removeOrderTax } from "../../api/orderApi";
import TaxChipSelector, { calculateTaxes } from "../../components/common/TaxChipSelector";

const stripePromise = loadStripe(STRIPE_CONFIG.publicKey);

export default function PaymentFlow() {
  const { user } = useAuth();
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState(0); // 0=Card, 1=GiftCard, 2=Cash
  const [processing, setProcessing] = useState(false);

  // Gift card state
  const [giftCardCode, setGiftCardCode] = useState("");
  const [giftCardBalance, setGiftCardBalance] = useState(null);
  const [checkingBalance, setCheckingBalance] = useState(false);

  // Tax state
  const [availableTaxes, setAvailableTaxes] = useState([]);
  const [selectedTaxIds, setSelectedTaxIds] = useState([]);
  const [showTaxSelector, setShowTaxSelector] = useState(false);
  const [taxesLoading, setTaxesLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const order = location.state?.order;
  const splits = location.state?.splits;
  const isSplitMode = location.state?.splitMode && splits?.length > 0;

  // Redirect if no order data
  useEffect(() => {
    if (!order) {
      navigate("/employee/orders");
    }
  }, [order, navigate]);

  // Handle split payment completion
  const handleSplitPaymentComplete = () => {
    // Refresh could be done here if needed
  };

  const handleAllSplitsComplete = () => {
    setSuccess(true);
    setTimeout(() => {
      navigate("/employee/dashboard");
    }, 2000);
  };

  // Load available taxes and restore selection from order
  useEffect(() => {
    const loadTaxes = async () => {
      const merchantId = order?.merchantId || user?.merchantId;
      if (!merchantId) return;

      setTaxesLoading(true);
      try {
        const taxes = await fetchTaxes(merchantId);
        setAvailableTaxes(taxes);

        // Restore selected taxes from order
        if (order?.selectedTaxIds && order.selectedTaxIds.length > 0) {
          setSelectedTaxIds(order.selectedTaxIds);
        } else if (order?.taxes && order.taxes.length > 0) {
          // Fallback: extract from order.taxes array
          const taxIds = order.taxes.map(t => t.taxId || t.id);
          setSelectedTaxIds(taxIds);
        }
      } catch (err) {
        console.error("Failed to load taxes:", err);
      } finally {
        setTaxesLoading(false);
      }
    };

    if (order) {
      loadTaxes();
    }
  }, [order, user?.merchantId]);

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

  // Calculate taxes dynamically from selected taxes
  const selectedTaxes = availableTaxes.filter(t => selectedTaxIds.includes(t.id));
  const { totalTaxCents, breakdown: taxBreakdown } = calculateTaxes(selectedTaxes, afterDiscountCents);

  // Use calculated tax or fallback to passed taxCents from order
  const taxCents = selectedTaxIds.length > 0 ? totalTaxCents : (order.taxCents || 0);
  const totalCents = afterDiscountCents + taxCents + tipCents;

  // Tax toggle handler
  const handleToggleTax = (taxId) => {
    setSelectedTaxIds(prev =>
      prev.includes(taxId)
        ? prev.filter(id => id !== taxId)
        : [...prev, taxId]
    );
  };

  const handlePaymentSuccess = () => {
    setSuccess(true);
    setTimeout(() => {
      navigate("/employee/dashboard");
    }, 2000);
  };

  const handlePaymentError = (err) => {
    setError(formatApiError(err, "Payment failed. Please try again or use a different payment method."));
  };

  const handleCheckGiftCardBalance = async () => {
    if (!giftCardCode || !user?.merchantId) return;

    setCheckingBalance(true);
    setGiftCardBalance(null);
    setError(null);
    try {
      const result = await giftCardApi.getGiftCardBalance(giftCardCode, user.merchantId);
      setGiftCardBalance(result);
    } catch (err) {
      setError(formatApiError(err, "Gift card not found or invalid."));
    } finally {
      setCheckingBalance(false);
    }
  };

  const handleGiftCardPayment = async () => {
    if (!order?.id || !giftCardCode || !user?.merchantId) return;

    setProcessing(true);
    setError(null);
    try {
      await giftCardApi.payWithGiftCard(order.id, giftCardCode, totalCents, user.merchantId);
      handlePaymentSuccess();
    } catch (err) {
      handlePaymentError(err);
    } finally {
      setProcessing(false);
    }
  };

  const handleCashPayment = async () => {
    if (!order?.id) return;

    setProcessing(true);
    setError(null);
    try {
      await paymentApi.recordCashPayment(order.id, totalCents);
      handlePaymentSuccess();
    } catch (err) {
      handlePaymentError(err);
    } finally {
      setProcessing(false);
    }
  };

  const handlePaymentMethodChange = (event, newValue) => {
    setPaymentMethod(newValue);
    setError(null);
    setGiftCardBalance(null);
    setGiftCardCode("");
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
              const isFee = item.isFee || false;

              return (
                <Box
                  key={index}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    py: 0.5,
                    fontStyle: isFee ? "italic" : "normal",
                  }}
                >
                  <Typography sx={{ fontStyle: isFee ? "italic" : "normal" }}>
                    {qty}x {name}{isFee ? " (Fee)" : ""}
                  </Typography>
                  <Typography sx={{ fontStyle: isFee ? "italic" : "normal" }}>
                    {lineTotal.toFixed(2)} €
                  </Typography>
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
              <Typography>{(subtotalCents / 100).toFixed(2)} €</Typography>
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
                <Typography>-{(discountCents / 100).toFixed(2)} €</Typography>
              </Box>
            )}
            {/* Tax Section with breakdown */}
            {taxBreakdown.length > 0 ? (
              taxBreakdown.map(({ tax: t, amountCents }) => (
                <Box
                  key={t.id}
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    color: "text.secondary",
                  }}
                >
                  <Typography>
                    {t.name} ({t.type === "FLAT" ? `${(t.value / 100).toFixed(2)} €` : `${t.value}%`}):
                  </Typography>
                  <Typography>{(amountCents / 100).toFixed(2)} €</Typography>
                </Box>
              ))
            ) : taxCents > 0 ? (
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "text.secondary",
                }}
              >
                <Typography>Tax:</Typography>
                <Typography>{(taxCents / 100).toFixed(2)} €</Typography>
              </Box>
            ) : null}

            {/* Edit taxes button */}
            <Box sx={{ mt: 1 }}>
              <Button
                size="small"
                onClick={() => setShowTaxSelector(!showTaxSelector)}
                endIcon={showTaxSelector ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                disabled={success || processing || taxesLoading}
                sx={{ color: "text.secondary", textTransform: "none" }}
              >
                {showTaxSelector ? "Hide tax options" : "Edit taxes"}
              </Button>
              <Collapse in={showTaxSelector}>
                <Box sx={{ mt: 1, p: 1, bgcolor: "#f5f5f5", borderRadius: 1 }}>
                  <TaxChipSelector
                    availableTaxes={availableTaxes}
                    selectedTaxIds={selectedTaxIds}
                    onToggle={handleToggleTax}
                    disabled={success || processing}
                    label=""
                  />
                </Box>
              </Collapse>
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
                <Typography>{(tipCents / 100).toFixed(2)} €</Typography>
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
                {(totalCents / 100).toFixed(2)} €
              </Typography>
            </Box>
          </Stack>

          <Divider sx={{ my: 3 }} />

          {/* Split Payment Mode */}
          {isSplitMode ? (
            <Box>
              <Typography variant="h6" sx={{ mb: 2, color: "text.secondary" }}>
                Split Payment ({splits.length} payments)
              </Typography>
              <PaymentCollector
                order={order}
                splits={splits}
                onPaymentComplete={handleSplitPaymentComplete}
                onAllComplete={handleAllSplitsComplete}
                onError={setError}
              />
            </Box>
          ) : (
            <>
          {/* Payment Method Tabs */}
          <Typography variant="h6" sx={{ mb: 2, color: "text.secondary" }}>
            Payment Method
          </Typography>

          <Tabs
            value={paymentMethod}
            onChange={handlePaymentMethodChange}
            sx={{ mb: 3 }}
            variant="fullWidth"
          >
            <Tab icon={<CreditCardIcon />} label="Card" disabled={success} />
            <Tab icon={<CardGiftcardIcon />} label="Gift Card" disabled={success} />
            <Tab icon={<LocalAtmIcon />} label="Cash" disabled={success} />
          </Tabs>

          {/* Card Payment */}
          {paymentMethod === 0 && (
            <Elements stripe={stripePromise}>
              <StripePaymentForm
                orderId={order.id}
                amountCents={totalCents}
                onSuccess={handlePaymentSuccess}
                onError={handlePaymentError}
              />
            </Elements>
          )}

          {/* Gift Card Payment */}
          {paymentMethod === 1 && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Box sx={{ display: "flex", gap: 2 }}>
                <TextField
                  label="Gift Card Code"
                  value={giftCardCode}
                  onChange={(e) => setGiftCardCode(e.target.value.toUpperCase())}
                  fullWidth
                  placeholder="e.g., GIFT25"
                  disabled={success || processing}
                />
                <Button
                  variant="outlined"
                  onClick={handleCheckGiftCardBalance}
                  disabled={!giftCardCode || checkingBalance || success}
                  sx={{ minWidth: 120 }}
                >
                  {checkingBalance ? "Checking..." : "Check"}
                </Button>
              </Box>

              {giftCardBalance && (
                <Paper sx={{ p: 2, bgcolor: giftCardBalance.isValid ? "#e8f5e9" : "#ffebee" }}>
                  <Typography variant="body2" color="text.secondary">
                    Card: {giftCardBalance.code}
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: "bold", color: giftCardBalance.isValid ? "success.main" : "error.main" }}>
                    Balance: {(giftCardBalance.balanceCents / 100).toFixed(2)} €
                  </Typography>
                  {!giftCardBalance.isValid && (
                    <Typography color="error" variant="body2">Card is invalid or expired</Typography>
                  )}
                  {giftCardBalance.isValid && giftCardBalance.balanceCents < totalCents && (
                    <Typography color="warning.main" variant="body2">
                      Insufficient balance. Need {(totalCents / 100).toFixed(2)} €
                    </Typography>
                  )}
                </Paper>
              )}

              <Button
                variant="contained"
                fullWidth
                onClick={handleGiftCardPayment}
                disabled={
                  !giftCardCode ||
                  !giftCardBalance?.isValid ||
                  giftCardBalance?.balanceCents < totalCents ||
                  processing ||
                  success
                }
                sx={{ py: 1.5 }}
              >
                {processing ? "Processing..." : `Pay ${(totalCents / 100).toFixed(2)} € with Gift Card`}
              </Button>
            </Box>
          )}

          {/* Cash Payment */}
          {paymentMethod === 2 && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Paper sx={{ p: 3, bgcolor: "#f5f5f5", textAlign: "center" }}>
                <Typography variant="h4" sx={{ fontWeight: "bold", color: "success.main" }}>
                  {(totalCents / 100).toFixed(2)} €
                </Typography>
                <Typography color="text.secondary" sx={{ mt: 1 }}>
                  Amount to collect in cash
                </Typography>
              </Paper>

              <Button
                variant="contained"
                fullWidth
                onClick={handleCashPayment}
                disabled={processing || success}
                sx={{ py: 1.5, bgcolor: "success.main", "&:hover": { bgcolor: "success.dark" } }}
              >
                {processing ? "Recording..." : "Confirm Cash Payment Received"}
              </Button>
            </Box>
          )}
          </>
          )}

          {/* Action Buttons */}
          <Box sx={{ display: "flex", justifyContent: "center", gap: 2, mt: 3 }}>
            <Button
              variant="outlined"
              onClick={() => navigate("/employee/orders")}
              disabled={success || processing}
            >
              {isSplitMode ? "Back" : "Cancel"}
            </Button>
          </Box>
        </Paper>
      </Box>
    </EmployeeLayout>
  );
}
