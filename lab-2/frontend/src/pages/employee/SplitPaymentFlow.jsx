import { useEffect, useState, useCallback } from "react";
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
import CallSplitIcon from "@mui/icons-material/CallSplit";
import ViewListIcon from "@mui/icons-material/ViewList";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { useNavigate, useLocation } from "react-router-dom";
import EmployeeLayout from "../../components/layout/EmployeeLayout";
import SplitByParts from "../../components/payment/SplitByParts";
import SplitByItems from "../../components/payment/SplitByItems";
import PaymentCollector from "../../components/payment/PaymentCollector";
import paymentApi from "../../api/paymentApi";
import { formatApiError } from "../../utils/errorUtils";

/**
 * Split Payment Flow
 * Allows splitting an order's payment among multiple payers.
 * Supports: Split by parts (equal division) or Split by items (assign items to people)
 */
export default function SplitPaymentFlow() {
  const navigate = useNavigate();
  const location = useLocation();

  // Order data from navigation state
  const order = location.state?.order;

  // Split mode: null (selecting), 'parts', 'items'
  const [splitMode, setSplitMode] = useState(null);

  // Calculated splits (array of { partIndex, amountCents, ... })
  const [splits, setSplits] = useState([]);

  // Current state: 'selecting' | 'configuring' | 'collecting'
  const [flowState, setFlowState] = useState("selecting");

  // Balance tracking
  const [balance, setBalance] = useState(null);
  const [loadingBalance, setLoadingBalance] = useState(false);

  // Error/success state
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Redirect if no order data
  useEffect(() => {
    if (!order) {
      navigate("/employee/orders");
    }
  }, [order, navigate]);

  // Fetch current balance
  const fetchBalance = useCallback(async () => {
    if (!order?.id) return;
    setLoadingBalance(true);
    try {
      const balanceData = await paymentApi.getOrderBalance(order.id);
      setBalance(balanceData);
    } catch (err) {
      setError(formatApiError(err, "Failed to fetch order balance"));
    } finally {
      setLoadingBalance(false);
    }
  }, [order?.id]);

  // Load balance on mount
  useEffect(() => {
    fetchBalance();
  }, [fetchBalance]);

  // Handle split mode selection
  const handleSelectMode = (mode) => {
    setSplitMode(mode);
    setFlowState("configuring");
    setError(null);
  };

  // Handle splits calculated from SplitByParts or SplitByItems
  const handleSplitsCalculated = (calculatedSplits) => {
    setSplits(calculatedSplits);
  };

  // Start collecting payments
  const handleStartCollecting = () => {
    if (splits.length === 0) {
      setError("Please configure the split first");
      return;
    }
    setFlowState("collecting");
    setError(null);
  };

  // Handle payment completion for a split
  const handlePaymentComplete = () => {
    // Refresh balance after each payment
    fetchBalance();
  };

  // Handle all payments complete
  const handleAllPaymentsComplete = () => {
    setSuccess(true);
    setTimeout(() => {
      navigate("/employee/dashboard", { state: { refresh: true } });
    }, 2000);
  };

  // Go back to mode selection
  const handleBack = () => {
    if (flowState === "collecting") {
      setFlowState("configuring");
    } else if (flowState === "configuring") {
      setSplitMode(null);
      setSplits([]);
      setFlowState("selecting");
    } else {
      navigate("/employee/payment", { state: { order } });
    }
    setError(null);
  };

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

  // Calculate order items and total
  const items = order.items || order.lines || [];
  const totalCents = balance?.totalCents || order.totalCents || 0;
  const paidCents = balance?.paidCents || 0;
  const remainingCents = balance?.remainingCents || totalCents;

  return (
    <EmployeeLayout>
      <Box sx={{ px: 4, mt: 4, maxWidth: 900, mx: "auto" }}>
        <Paper elevation={3} sx={{ borderRadius: 4, p: 4, bgcolor: "#fafafa" }}>
          {/* Header */}
          <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
            <Button
              startIcon={<ArrowBackIcon />}
              onClick={handleBack}
              sx={{ mr: 2 }}
              disabled={success}
            >
              Back
            </Button>
            <Typography variant="h5" sx={{ fontWeight: "bold" }}>
              Split Payment
            </Typography>
          </Box>

          {success && (
            <Alert severity="success" sx={{ mb: 2 }}>
              All payments complete! Redirecting...
            </Alert>
          )}

          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          {/* Order Summary */}
          <Paper sx={{ p: 2, mb: 3, bgcolor: "#f5f5f5" }}>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>
              Order Summary
            </Typography>
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
              <Typography>Total:</Typography>
              <Typography sx={{ fontWeight: "bold" }}>
                {(totalCents / 100).toFixed(2)} €
              </Typography>
            </Box>
            {paidCents > 0 && (
              <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
                <Typography color="success.main">Already Paid:</Typography>
                <Typography color="success.main">
                  {(paidCents / 100).toFixed(2)} €
                </Typography>
              </Box>
            )}
            <Box sx={{ display: "flex", justifyContent: "space-between" }}>
              <Typography sx={{ fontWeight: "bold" }}>Remaining:</Typography>
              <Typography sx={{ fontWeight: "bold", color: "primary.main" }}>
                {(remainingCents / 100).toFixed(2)} €
              </Typography>
            </Box>
            {loadingBalance && (
              <CircularProgress size={16} sx={{ ml: 1 }} />
            )}
          </Paper>

          <Divider sx={{ my: 3 }} />

          {/* Mode Selection */}
          {flowState === "selecting" && (
            <Box>
              <Typography variant="h6" sx={{ mb: 3, textAlign: "center" }}>
                How would you like to split the payment?
              </Typography>
              <Stack direction="row" spacing={3} justifyContent="center">
                <Paper
                  elevation={2}
                  sx={{
                    p: 4,
                    cursor: "pointer",
                    textAlign: "center",
                    width: 200,
                    "&:hover": { bgcolor: "action.hover", transform: "scale(1.02)" },
                    transition: "all 0.2s",
                  }}
                  onClick={() => handleSelectMode("parts")}
                >
                  <CallSplitIcon sx={{ fontSize: 48, color: "primary.main", mb: 2 }} />
                  <Typography variant="h6">Split by Parts</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Divide equally among N people
                  </Typography>
                </Paper>

                <Paper
                  elevation={2}
                  sx={{
                    p: 4,
                    cursor: "pointer",
                    textAlign: "center",
                    width: 200,
                    "&:hover": { bgcolor: "action.hover", transform: "scale(1.02)" },
                    transition: "all 0.2s",
                  }}
                  onClick={() => handleSelectMode("items")}
                >
                  <ViewListIcon sx={{ fontSize: 48, color: "secondary.main", mb: 2 }} />
                  <Typography variant="h6">Split by Items</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Assign items to each person
                  </Typography>
                </Paper>
              </Stack>
            </Box>
          )}

          {/* Split Configuration */}
          {flowState === "configuring" && splitMode === "parts" && (
            <SplitByParts
              totalCents={remainingCents}
              onSplitsCalculated={handleSplitsCalculated}
              onStartCollecting={handleStartCollecting}
            />
          )}

          {flowState === "configuring" && splitMode === "items" && (
            <SplitByItems
              order={order}
              items={items}
              totalCents={remainingCents}
              onSplitsCalculated={handleSplitsCalculated}
              onStartCollecting={handleStartCollecting}
            />
          )}

          {/* Payment Collection */}
          {flowState === "collecting" && (
            <PaymentCollector
              order={order}
              splits={splits}
              onPaymentComplete={handlePaymentComplete}
              onAllComplete={handleAllPaymentsComplete}
              onError={setError}
            />
          )}
        </Paper>
      </Box>
    </EmployeeLayout>
  );
}
