import { useState } from "react";
import {
  Typography,
  Box,
  Button,
  Stack,
  Paper,
  Tabs,
  Tab,
  TextField,
  LinearProgress,
  Chip,
  Alert,
} from "@mui/material";
import CreditCardIcon from "@mui/icons-material/CreditCard";
import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import LocalAtmIcon from "@mui/icons-material/LocalAtm";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import StripePaymentForm from "../forms/StripePaymentForm";
import { STRIPE_CONFIG } from "../../config/stripe";
import paymentApi from "../../api/paymentApi";
import giftCardApi from "../../api/giftCardApi";
import { useAuth } from "../../context/AuthContext";
import { formatApiError } from "../../utils/errorUtils";

const stripePromise = loadStripe(STRIPE_CONFIG.publicKey);

/**
 * PaymentCollector - Sequential payment collection for split payments
 * Processes each split payment one at a time with Card/Cash/Gift Card options
 */
export default function PaymentCollector({ order, splits, onPaymentComplete, onAllComplete, onError }) {
  const { user } = useAuth();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedPayments, setCompletedPayments] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState(0); // 0=Card, 1=Gift Card, 2=Cash
  const [processing, setProcessing] = useState(false);

  // Gift card state
  const [giftCardCode, setGiftCardCode] = useState("");
  const [giftCardBalance, setGiftCardBalance] = useState(null);
  const [checkingBalance, setCheckingBalance] = useState(false);

  // Filter splits with non-zero amounts
  const validSplits = splits.filter((s) => s.amountCents > 0);
  const currentSplit = validSplits[currentIndex];
  const isLastPayment = currentIndex === validSplits.length - 1;
  const progress = (completedPayments.length / validSplits.length) * 100;

  // Calculate remaining after this payment
  const remainingAfterThis = validSplits
    .slice(currentIndex + 1)
    .reduce((sum, s) => sum + s.amountCents, 0);

  const handlePaymentSuccess = (method) => {
    const completed = {
      ...currentSplit,
      method,
      completedAt: new Date().toISOString(),
    };

    setCompletedPayments((prev) => [...prev, completed]);
    onPaymentComplete();

    // Reset state for next payment
    setGiftCardCode("");
    setGiftCardBalance(null);
    setPaymentMethod(0);

    if (isLastPayment) {
      onAllComplete();
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePaymentError = (err) => {
    onError(formatApiError(err, "Payment failed. Please try again."));
    setProcessing(false);
  };

  // Card payment handled by StripePaymentForm
  const handleCardSuccess = () => {
    handlePaymentSuccess("CARD");
  };

  // Cash payment
  const handleCashPayment = async () => {
    if (!order?.id) return;
    setProcessing(true);
    onError(null);

    try {
      await paymentApi.recordCashPayment(order.id, currentSplit.amountCents);
      handlePaymentSuccess("CASH");
    } catch (err) {
      handlePaymentError(err);
    } finally {
      setProcessing(false);
    }
  };

  // Gift card balance check
  const handleCheckGiftCardBalance = async () => {
    if (!giftCardCode || !user?.merchantId) return;
    setCheckingBalance(true);
    setGiftCardBalance(null);
    onError(null);

    try {
      const result = await giftCardApi.getGiftCardBalance(giftCardCode, user.merchantId);
      setGiftCardBalance(result);
    } catch (err) {
      onError(formatApiError(err, "Gift card not found or invalid."));
    } finally {
      setCheckingBalance(false);
    }
  };

  // Gift card payment
  const handleGiftCardPayment = async () => {
    if (!order?.id || !giftCardCode || !user?.merchantId) return;
    setProcessing(true);
    onError(null);

    try {
      await giftCardApi.payWithGiftCard(order.id, giftCardCode, currentSplit.amountCents, user.merchantId);
      handlePaymentSuccess("GIFT_CARD");
    } catch (err) {
      handlePaymentError(err);
    } finally {
      setProcessing(false);
    }
  };

  if (!currentSplit) {
    return (
      <Alert severity="success">
        All payments have been collected!
      </Alert>
    );
  }

  return (
    <Box>
      {/* Progress */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
          <Typography variant="subtitle2">
            Payment {currentIndex + 1} of {validSplits.length}
          </Typography>
          <Typography variant="subtitle2" color="text.secondary">
            {completedPayments.length} completed
          </Typography>
        </Box>
        <LinearProgress variant="determinate" value={progress} sx={{ height: 8, borderRadius: 4 }} />
      </Box>

      {/* Current payment */}
      <Paper sx={{ p: 3, mb: 3, bgcolor: "#e3f2fd" }}>
        <Typography variant="h6" gutterBottom>
          {currentSplit.label}
        </Typography>
        <Typography variant="h3" sx={{ fontWeight: "bold", color: "primary.main" }}>
          {(currentSplit.amountCents / 100).toFixed(2)} EUR
        </Typography>
        {remainingAfterThis > 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Remaining after this: {(remainingAfterThis / 100).toFixed(2)} EUR
          </Typography>
        )}
      </Paper>

      {/* Payment method tabs */}
      <Tabs
        value={paymentMethod}
        onChange={(e, v) => setPaymentMethod(v)}
        sx={{ mb: 3 }}
        variant="fullWidth"
      >
        <Tab icon={<CreditCardIcon />} label="Card" disabled={processing} />
        <Tab icon={<CardGiftcardIcon />} label="Gift Card" disabled={processing} />
        <Tab icon={<LocalAtmIcon />} label="Cash" disabled={processing} />
      </Tabs>

      {/* Card Payment */}
      {paymentMethod === 0 && (
        <Elements stripe={stripePromise}>
          <StripePaymentForm
            orderId={order.id}
            amountCents={currentSplit.amountCents}
            onSuccess={handleCardSuccess}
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
              disabled={processing}
            />
            <Button
              variant="outlined"
              onClick={handleCheckGiftCardBalance}
              disabled={!giftCardCode || checkingBalance || processing}
              sx={{ minWidth: 100 }}
            >
              {checkingBalance ? "..." : "Check"}
            </Button>
          </Box>

          {giftCardBalance && (
            <Paper sx={{ p: 2, bgcolor: giftCardBalance.isValid ? "#e8f5e9" : "#ffebee" }}>
              <Typography variant="body2" color="text.secondary">
                Card: {giftCardBalance.code}
              </Typography>
              <Typography
                variant="h6"
                sx={{ fontWeight: "bold", color: giftCardBalance.isValid ? "success.main" : "error.main" }}
              >
                Balance: {(giftCardBalance.balanceCents / 100).toFixed(2)} EUR
              </Typography>
              {!giftCardBalance.isValid && (
                <Typography color="error" variant="body2">
                  Card is invalid or expired
                </Typography>
              )}
              {giftCardBalance.isValid && giftCardBalance.balanceCents < currentSplit.amountCents && (
                <Typography color="warning.main" variant="body2">
                  Insufficient balance for this payment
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
              giftCardBalance?.balanceCents < currentSplit.amountCents ||
              processing
            }
            sx={{ py: 1.5 }}
          >
            {processing ? "Processing..." : `Pay ${(currentSplit.amountCents / 100).toFixed(2)} EUR`}
          </Button>
        </Box>
      )}

      {/* Cash Payment */}
      {paymentMethod === 2 && (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <Paper sx={{ p: 3, bgcolor: "#f5f5f5", textAlign: "center" }}>
            <Typography variant="h4" sx={{ fontWeight: "bold", color: "success.main" }}>
              {(currentSplit.amountCents / 100).toFixed(2)} EUR
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Collect this amount in cash
            </Typography>
          </Paper>

          <Button
            variant="contained"
            fullWidth
            onClick={handleCashPayment}
            disabled={processing}
            sx={{ py: 1.5, bgcolor: "success.main", "&:hover": { bgcolor: "success.dark" } }}
          >
            {processing ? "Recording..." : "Confirm Cash Received"}
          </Button>
        </Box>
      )}

      {/* Completed payments */}
      {completedPayments.length > 0 && (
        <Box sx={{ mt: 4 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Completed Payments
          </Typography>
          <Stack spacing={1}>
            {completedPayments.map((payment, index) => (
              <Box
                key={index}
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  p: 1.5,
                  bgcolor: "#e8f5e9",
                  borderRadius: 1,
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <CheckCircleIcon color="success" fontSize="small" />
                  <Typography>{payment.label}</Typography>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <Chip label={payment.method} size="small" variant="outlined" />
                  <Typography sx={{ fontWeight: "bold" }}>
                    {(payment.amountCents / 100).toFixed(2)} EUR
                  </Typography>
                </Box>
              </Box>
            ))}
          </Stack>
        </Box>
      )}
    </Box>
  );
}
