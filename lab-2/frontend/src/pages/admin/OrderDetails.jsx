import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Typography,
  Box,
  Button,
  Paper,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Chip,
  Divider,
  CircularProgress,
  Alert,
  Snackbar,
  Card,
  CardContent,
  Stack,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PaymentIcon from "@mui/icons-material/Payment";
import CreditCardIcon from "@mui/icons-material/CreditCard";
import MoneyIcon from "@mui/icons-material/Money";
import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import AdminLayout from "../../components/layout/AdminLayout";
import StripePaymentForm from "../../components/forms/StripePaymentForm";
import { useAuth } from "../../context/AuthContext";
import { fetchOrderById, closeOrder } from "../../api/orderApi";
import paymentApi from "../../api/paymentApi";
import { STRIPE_CONFIG } from "../../config/stripe";
import { formatDateTime } from "../../utils/formatters";

// Load Stripe
const stripePromise = loadStripe(STRIPE_CONFIG.publicKey);

export default function OrderDetails() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Order state
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Payment state
  const [paymentMethod, setPaymentMethod] = useState(null); // 'card', 'cash', 'giftcard'
  const [paymentLoading, setPaymentLoading] = useState(false);
  
  // Cash payment dialog
  const [cashDialogOpen, setCashDialogOpen] = useState(false);
  const [cashAmount, setCashAmount] = useState("");
  
  // Gift card dialog
  const [giftCardDialogOpen, setGiftCardDialogOpen] = useState(false);
  const [giftCardCode, setGiftCardCode] = useState("");

  // Snackbar
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Fetch order on mount
  useEffect(() => {
    const loadOrder = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchOrderById(orderId);
        setOrder(data);
      } catch (err) {
        console.error("Failed to fetch order:", err);
        setError(err.response?.data?.message || err.message || "Failed to load order");
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      loadOrder();
    }
  }, [orderId]);

  // Calculate order total
  const calculateTotal = () => {
    if (!order?.lines) return 0;
    return order.lines.reduce((sum, line) => sum + (line.lineTotalCents || 0), 0);
  };

  const totalCents = calculateTotal();
  const totalDisplay = (totalCents / 100).toFixed(2);

  // Get status chip styling
  const getStatusChip = (status, paymentStatus) => {
    if (status === "CLOSED") {
      return <Chip label="Completed" color="success" />;
    } else if (status === "CANCELLED") {
      return <Chip label="Cancelled" color="error" />;
    } else if (paymentStatus === "PAID") {
      return <Chip label="Paid" color="info" />;
    } else if (paymentStatus === "PARTIALLY_PAID") {
      return <Chip label="Partial Payment" color="warning" />;
    }
    return <Chip label="Open" color="warning" />;
  };

  // Handle successful card payment
  const handleCardPaymentSuccess = async (result) => {
    setSnackbar({ open: true, message: "Card payment successful!", severity: "success" });
    setPaymentMethod(null);
    // Refresh order to get updated payment status
    try {
      const data = await fetchOrderById(orderId);
      setOrder(data);
    } catch (err) {
      console.error("Failed to refresh order:", err);
    }
  };

  // Handle card payment error
  const handleCardPaymentError = (err) => {
    setSnackbar({ open: true, message: err.message || "Payment failed", severity: "error" });
  };

  // Handle cash payment
  const handleCashPayment = async () => {
    const amountCents = Math.round(parseFloat(cashAmount) * 100);
    if (isNaN(amountCents) || amountCents <= 0) {
      setSnackbar({ open: true, message: "Please enter a valid amount", severity: "error" });
      return;
    }

    setPaymentLoading(true);
    try {
      await paymentApi.recordCashPayment(orderId, amountCents);
      setSnackbar({ open: true, message: "Cash payment recorded!", severity: "success" });
      setCashDialogOpen(false);
      setCashAmount("");
      // Refresh order
      const data = await fetchOrderById(orderId);
      setOrder(data);
    } catch (err) {
      setSnackbar({ open: true, message: err.response?.data?.message || "Failed to record cash payment", severity: "error" });
    } finally {
      setPaymentLoading(false);
    }
  };

  // Handle gift card payment
  const handleGiftCardPayment = async () => {
    if (!giftCardCode.trim()) {
      setSnackbar({ open: true, message: "Please enter a gift card code", severity: "error" });
      return;
    }

    setPaymentLoading(true);
    try {
      await paymentApi.recordGiftCardPayment(orderId, giftCardCode);
      setSnackbar({ open: true, message: "Gift card payment recorded!", severity: "success" });
      setGiftCardDialogOpen(false);
      setGiftCardCode("");
      // Refresh order
      const data = await fetchOrderById(orderId);
      setOrder(data);
    } catch (err) {
      setSnackbar({ open: true, message: err.response?.data?.message || "Failed to process gift card", severity: "error" });
    } finally {
      setPaymentLoading(false);
    }
  };

  // Handle close order
  const handleCloseOrder = async () => {
    try {
      await closeOrder(orderId);
      setSnackbar({ open: true, message: "Order closed successfully!", severity: "success" });
      const data = await fetchOrderById(orderId);
      setOrder(data);
    } catch (err) {
      setSnackbar({ open: true, message: err.response?.data?.message || "Failed to close order", severity: "error" });
    }
  };

  // Check if order can be paid
  const canPay = order?.status === "OPEN" && order?.paymentStatus !== "PAID";
  const canClose = order?.status === "OPEN" && order?.paymentStatus === "PAID";

  if (loading) {
    return (
      <AdminLayout>
        <Box sx={{ display: "flex", justifyContent: "center", mt: 4 }}>
          <CircularProgress />
        </Box>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout>
        <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/admin/order-management")} sx={{ mt: 2 }}>
          Back to Orders
        </Button>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <Box sx={{ p: 3 }}>
        {/* Header */}
        <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
          <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/admin/order-management")} sx={{ mr: 2 }}>
            Back
          </Button>
          <Typography variant="h4" sx={{ flexGrow: 1 }}>
            Order Details
          </Typography>
          {getStatusChip(order?.status, order?.paymentStatus)}
        </Box>

        {/* Order Info */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>Order Information</Typography>
          <Divider sx={{ mb: 2 }} />
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 2 }}>
            <Typography><strong>Order ID:</strong> {order?.id}</Typography>
            <Typography><strong>Created:</strong> {formatDateTime(order?.createdAt)}</Typography>
            <Typography><strong>Status:</strong> {order?.status}</Typography>
            <Typography><strong>Payment Status:</strong> {order?.paymentStatus}</Typography>
          </Box>
        </Paper>

        {/* Order Lines */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>Order Items</Typography>
          <Divider sx={{ mb: 2 }} />
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Item</TableCell>
                  <TableCell align="center">Quantity</TableCell>
                  <TableCell align="right">Unit Price</TableCell>
                  <TableCell align="right">Total</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {order?.lines?.map((line, index) => (
                  <TableRow key={line.id || index}>
                    <TableCell>{line.itemName || line.product?.name || line.service?.name || "Unknown"}</TableCell>
                    <TableCell align="center">{line.quantity}</TableCell>
                    <TableCell align="right">€{((line.unitPriceCents || 0) / 100).toFixed(2)}</TableCell>
                    <TableCell align="right">€{((line.lineTotalCents || 0) / 100).toFixed(2)}</TableCell>
                  </TableRow>
                ))}
                <TableRow>
                  <TableCell colSpan={3} align="right"><strong>Total:</strong></TableCell>
                  <TableCell align="right"><strong>€{totalDisplay}</strong></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>

        {/* Payment Section */}
        {canPay && (
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              <PaymentIcon sx={{ mr: 1, verticalAlign: "middle" }} />
              Payment
            </Typography>
            <Divider sx={{ mb: 2 }} />

            {!paymentMethod ? (
              <Stack direction="row" spacing={2}>
                <Button
                  variant="contained"
                  color="primary"
                  startIcon={<CreditCardIcon />}
                  onClick={() => setPaymentMethod("card")}
                  size="large"
                >
                  Pay with Card
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<MoneyIcon />}
                  onClick={() => setCashDialogOpen(true)}
                  size="large"
                >
                  Cash Payment
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<CardGiftcardIcon />}
                  onClick={() => setGiftCardDialogOpen(true)}
                  size="large"
                >
                  Gift Card
                </Button>
              </Stack>
            ) : paymentMethod === "card" ? (
              <Box>
                <Button onClick={() => setPaymentMethod(null)} sx={{ mb: 2 }}>
                  ← Choose different method
                </Button>
                <Elements stripe={stripePromise}>
                  <StripePaymentForm
                    orderId={orderId}
                    amountCents={totalCents}
                    onSuccess={handleCardPaymentSuccess}
                    onError={handleCardPaymentError}
                  />
                </Elements>
              </Box>
            ) : null}
          </Paper>
        )}

        {/* Close Order Button */}
        {canClose && (
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>Order Actions</Typography>
            <Divider sx={{ mb: 2 }} />
            <Button
              variant="contained"
              color="success"
              startIcon={<CheckCircleIcon />}
              onClick={handleCloseOrder}
              size="large"
            >
              Close Order
            </Button>
          </Paper>
        )}

        {/* Cash Payment Dialog */}
        <Dialog open={cashDialogOpen} onClose={() => setCashDialogOpen(false)}>
          <DialogTitle>Record Cash Payment</DialogTitle>
          <DialogContent>
            <Typography variant="body2" sx={{ mb: 2 }}>
              Order Total: €{totalDisplay}
            </Typography>
            <TextField
              autoFocus
              label="Amount (€)"
              type="number"
              fullWidth
              value={cashAmount}
              onChange={(e) => setCashAmount(e.target.value)}
              placeholder={totalDisplay}
              InputProps={{ inputProps: { min: 0, step: 0.01 } }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCashDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleCashPayment} variant="contained" disabled={paymentLoading}>
              {paymentLoading ? <CircularProgress size={20} /> : "Record Payment"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Gift Card Dialog */}
        <Dialog open={giftCardDialogOpen} onClose={() => setGiftCardDialogOpen(false)}>
          <DialogTitle>Gift Card Payment</DialogTitle>
          <DialogContent>
            <Typography variant="body2" sx={{ mb: 2 }}>
              Order Total: €{totalDisplay}
            </Typography>
            <TextField
              autoFocus
              label="Gift Card Code"
              fullWidth
              value={giftCardCode}
              onChange={(e) => setGiftCardCode(e.target.value)}
              placeholder="Enter gift card code"
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setGiftCardDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleGiftCardPayment} variant="contained" disabled={paymentLoading}>
              {paymentLoading ? <CircularProgress size={20} /> : "Apply Gift Card"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Snackbar */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={4000}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
        >
          <Alert severity={snackbar.severity} onClose={() => setSnackbar({ ...snackbar, open: false })}>
            {snackbar.message}
          </Alert>
        </Snackbar>
      </Box>
    </AdminLayout>
  );
}
