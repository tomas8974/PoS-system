import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Avatar,
  Box,
  Button,
  Paper,
  Collapse,
  Stack,
  TextField,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import NotificationsIcon from "@mui/icons-material/Notifications";
import MenuIcon from "@mui/icons-material/Menu";
import CreditCardIcon from "@mui/icons-material/CreditCard";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu";
import StripePaymentForm from "../../components/forms/StripePaymentForm";
import paymentApi from "../../api/paymentApi";
import { STRIPE_CONFIG } from "../../config/stripe";

const stripePromise = loadStripe(STRIPE_CONFIG.publicKey);

export default function PaymentFlow() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [cashAmount, setCashAmount] = useState("");
  const [giftCardCode, setGiftCardCode] = useState("");
  const [giftCardAmount, setGiftCardAmount] = useState("");
  const [showCashDialog, setShowCashDialog] = useState(false);
  const [showGiftDialog, setShowGiftDialog] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const order = location.state?.order;
  const orderId = order?.id;
  const totalDueCents = order
    ? Math.round(order.items.reduce((sum, item) => sum + item.price * item.qty, 0) * 1.08 * 100)
    : 38146; // 381.46 EUR in cents
  const totalDueEur = (totalDueCents / 100).toFixed(2);

  const paymentButtons = [
    {
      label: "Pay by Card",
      icon: <CreditCardIcon />,
      method: "card",
    },
    {
      label: "Pay with Cash",
      icon: <AttachMoneyIcon />,
      method: "cash",
    },
    {
      label: "Pay with Gift Card",
      icon: <CardGiftcardIcon />,
      method: "gift",
    },
  ];

  const handleCardPayment = () => {
    setSelectedMethod("card");
  };

  const handleCashPayment = async () => {
    if (!cashAmount || parseFloat(cashAmount) <= 0) {
      setError("Please enter a valid amount");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const amountCents = Math.round(parseFloat(cashAmount) * 100);
      await paymentApi.recordCashPayment(orderId, amountCents);
      setSuccess(true);
      setShowCashDialog(false);
      setCashAmount("");
      setTimeout(() => {
        navigate("/employee/dashboard");
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to record cash payment");
    } finally {
      setLoading(false);
    }
  };

  const handleGiftCardPayment = async () => {
    if (!giftCardCode || !giftCardAmount || parseFloat(giftCardAmount) <= 0) {
      setError("Please enter gift card code and amount");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const amountCents = Math.round(parseFloat(giftCardAmount) * 100);
      await paymentApi.recordGiftCardPayment(orderId, giftCardCode, amountCents);
      setSuccess(true);
      setShowGiftDialog(false);
      setGiftCardCode("");
      setGiftCardAmount("");
      setTimeout(() => {
        navigate("/employee/dashboard");
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to record gift card payment");
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSuccess = () => {
    setSuccess(true);
    setSelectedMethod(null);
    setTimeout(() => {
      navigate("/employee/dashboard");
    }, 2000);
  };

  const handlePaymentError = (err) => {
    setError(err.message || "Payment failed");
  };

  return (
    <Box
      sx={{
        display: "flex",
        flexGrow: 1,
        position: "relative",
        bgcolor: "#fff",
        minHeight: "100vh",
      }}
    >
      {/* Floating left vertical menu */}
      <Box
        sx={{
          position: "fixed",
          left: 16,
          top: "50%",
          transform: "translateY(-50%)",
          zIndex: 10,
        }}
      >
        <Paper
          elevation={4}
          sx={{
            bgcolor: "#e0e0e0",
            borderRadius: 8,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            p: 1,
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          }}
        >
          <IconButton onClick={() => setMenuOpen(!menuOpen)} sx={{ mb: 1 }}>
            <MenuIcon />
          </IconButton>

          <Collapse in={menuOpen} timeout="auto">
            <Stack spacing={1} sx={{ width: "100%", alignItems: "center" }}>
              <Button
                fullWidth
                variant="text"
                sx={{ color: "black", textTransform: "none" }}
                onClick={() => navigate("/employee/dashboard")}
              >
                New Order
              </Button>
              <Button
                fullWidth
                variant="text"
                sx={{ color: "black", textTransform: "none" }}
                onClick={() => navigate("/employee/history")}
              >
                Orders
              </Button>
              <Button
                fullWidth
                variant="text"
                sx={{ color: "black", textTransform: "none" }}
              >
                Clock-in/out
              </Button>
            </Stack>
          </Collapse>
        </Paper>
      </Box>

      {/* Main content */}
      <Box sx={{ flexGrow: 1 }}>
        {/* Top Bar */}
        <AppBar
          position="static"
          color="default"
          elevation={0}
          sx={{ borderBottom: 1, borderColor: "divider", mb: 3 }}
        >
          <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
            <Typography
              variant="h6"
              sx={{ fontWeight: "bold", cursor: "pointer" }}
              onClick={() => navigate("/employee/dashboard")}
            >
              LOGO
            </Typography>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <AvatarWithMenu alt="User" />
              <IconButton>
                <NotificationsIcon />
              </IconButton>
            </Box>
          </Toolbar>
        </AppBar>

        {/* Payment Container */}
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

            {/* Total Due */}
            <Typography
              variant="h5"
              sx={{ fontWeight: "bold", mb: 3, color: "black" }}
            >
              Total Due: €{totalDueEur}
            </Typography>

            {/* Payment Options */}
            <Stack spacing={2} sx={{ mb: 3 }}>
              {paymentButtons.map((btn) => (
                <Button
                  key={btn.method}
                  startIcon={btn.icon}
                  onClick={() => {
                    if (btn.method === "card") {
                      handleCardPayment();
                    } else if (btn.method === "cash") {
                      setShowCashDialog(true);
                    } else if (btn.method === "gift") {
                      setShowGiftDialog(true);
                    }
                  }}
                  variant="contained"
                  sx={{
                    justifyContent: "flex-start",
                    fontSize: "1rem",
                    height: 60,
                    bgcolor:
                      selectedMethod === btn.method ? "#2196f3" : "#efefefff",
                    color: selectedMethod === btn.method ? "white" : "black",
                    boxShadow:
                      selectedMethod === btn.method
                        ? "0 0 10px rgba(33,150,243,0.5)"
                        : "none",
                    "&:hover": {
                      bgcolor:
                        selectedMethod === btn.method ? "#1976d2" : "#efefefff",
                    },
                  }}
                >
                  {btn.label}
                </Button>
              ))}
            </Stack>

            {/* Stripe Payment Form */}
            {selectedMethod === "card" && (
              <Elements stripe={stripePromise}>
                <StripePaymentForm
                  orderId={orderId}
                  amountCents={totalDueCents}
                  onSuccess={handlePaymentSuccess}
                  onError={handlePaymentError}
                />
              </Elements>
            )}

            {/* Cash Payment Dialog */}
            <Dialog open={showCashDialog} onClose={() => setShowCashDialog(false)} maxWidth="sm" fullWidth>
              <DialogTitle>Record Cash Payment</DialogTitle>
              <DialogContent sx={{ pt: 2 }}>
                <TextField
                  label="Amount (EUR)"
                  type="number"
                  value={cashAmount}
                  onChange={(e) => setCashAmount(e.target.value)}
                  fullWidth
                  placeholder={totalDueEur}
                  inputProps={{ step: "0.01" }}
                />
              </DialogContent>
              <DialogActions>
                <Button onClick={() => setShowCashDialog(false)}>Cancel</Button>
                <Button
                  onClick={handleCashPayment}
                  variant="contained"
                  disabled={loading}
                >
                  {loading ? <CircularProgress size={20} /> : "Record Payment"}
                </Button>
              </DialogActions>
            </Dialog>

            {/* Gift Card Payment Dialog */}
            <Dialog open={showGiftDialog} onClose={() => setShowGiftDialog(false)} maxWidth="sm" fullWidth>
              <DialogTitle>Record Gift Card Payment</DialogTitle>
              <DialogContent sx={{ pt: 2 }}>
                <Stack spacing={2}>
                  <TextField
                    label="Gift Card Code"
                    value={giftCardCode}
                    onChange={(e) => setGiftCardCode(e.target.value)}
                    fullWidth
                  />
                  <TextField
                    label="Amount (EUR)"
                    type="number"
                    value={giftCardAmount}
                    onChange={(e) => setGiftCardAmount(e.target.value)}
                    fullWidth
                    placeholder={totalDueEur}
                    inputProps={{ step: "0.01" }}
                  />
                </Stack>
              </DialogContent>
              <DialogActions>
                <Button onClick={() => setShowGiftDialog(false)}>Cancel</Button>
                <Button
                  onClick={handleGiftCardPayment}
                  variant="contained"
                  disabled={loading}
                >
                  {loading ? <CircularProgress size={20} /> : "Record Payment"}
                </Button>
              </DialogActions>
            </Dialog>

            {/* Split payments */}
            <Button
              variant="outlined"
              sx={{
                color: "black",
                borderColor: "gray",
                "&:hover": { borderColor: "black" },
              }}
            >
              Split payments
            </Button>

            {/* Close */}
            <Box sx={{ display: "flex", justifyContent: "center", mt: 6, gap: 2 }}>
              <Button
                variant="outlined"
                onClick={() => navigate("/employee/dashboard")}
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                sx={{
                  bgcolor: "#b0b0b0",
                  color: "black",
                  fontSize: "1rem",
                  px: 6,
                  py: 1.5,
                  "&:hover": { bgcolor: "#9e9e9e" },
                }}
                onClick={() => navigate("/employee/dashboard")}
              >
                Done
              </Button>
            </Box>
          </Paper>
        </Box>
      </Box>
    </Box>
  );
}
