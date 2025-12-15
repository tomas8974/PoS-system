import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Typography,
  Box,
  Button,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper,
  IconButton,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  Alert,
  Divider,
  List,
  ListItem,
  ListItemText,
  CircularProgress,
  Chip,
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import PaymentIcon from "@mui/icons-material/Payment";
import AdminLayout from "../../components/layout/AdminLayout";
import { useAuth } from "../../context/AuthContext";
import { fetchOrders, closeOrder, cancelOrder } from "../../api/orderApi";
import { formatApiError } from "../../utils/errorUtils";

export default function OrderManagement() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  // Data state
  const [orderData, setOrderData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal states
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Snackbar
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Map backend order data to frontend format
  const mapOrderData = (order) => {
    // Calculate total from lines
    const totalCents = order.lines?.reduce((sum, line) => sum + (line.lineTotalCents || 0), 0) || 0;
    const total = (totalCents / 100).toFixed(2);

    // Map status
    let displayStatus = "Pending";
    if (order.status === "CLOSED") {
      displayStatus = "Completed";
    } else if (order.status === "CANCELLED") {
      displayStatus = "Cancelled";
    } else if (order.status === "OPEN") {
      if (order.paymentStatus === "PAID") {
        displayStatus = "Paid";
      } else if (order.paymentStatus === "PARTIALLY_PAID") {
        displayStatus = "Partial Payment";
      } else {
        displayStatus = "Open";
      }
    }

    return {
      id: order.id,
      customer: order.createdBy?.fullName || "Unknown",
      total: `$${total}`,
      totalCents,
      status: displayStatus,
      backendStatus: order.status,
      paymentStatus: order.paymentStatus,
      date: order.createdAt ? new Date(order.createdAt).toISOString().split("T")[0] : "N/A",
      items: order.lines?.map(line => ({
        name: line.product?.name || line.service?.name || "Unknown Item",
        quantity: line.quantity,
        price: `$${((line.lineTotalCents || 0) / 100).toFixed(2)}`,
        unitPrice: `$${((line.unitPriceCents || 0) / 100).toFixed(2)}`,
      })) || [],
    };
  };

  // Fetch orders on mount
  useEffect(() => {
    const loadOrders = async () => {
      if (!user?.merchantId) return;

      try {
        setLoading(true);
        setError(null);
        const data = await fetchOrders(user.merchantId);
        setOrderData(data.map(mapOrderData));
      } catch (err) {
        console.error("Failed to fetch orders:", err);
        setError(formatApiError(err, "Unable to load orders. Please refresh the page."));
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, [user?.merchantId]);

  // Status styling
  const getStatusStyle = (status) => {
    switch (status) {
      case "Completed":
        return {
          backgroundColor: "#e8f5e9",
          color: "#2e7d32",
          borderRadius: "12px",
          px: 2,
          py: 0.5,
          fontWeight: 600,
        };
      case "Paid":
        return {
          backgroundColor: "#e3f2fd",
          color: "#1565c0",
          borderRadius: "12px",
          px: 2,
          py: 0.5,
          fontWeight: 600,
        };
      case "Open":
      case "Partial Payment":
        return {
          backgroundColor: "#fff8e1",
          color: "#f9a825",
          borderRadius: "12px",
          px: 2,
          py: 0.5,
          fontWeight: 600,
        };
      case "Cancelled":
        return {
          backgroundColor: "#ffebee",
          color: "#c62828",
          borderRadius: "12px",
          px: 2,
          py: 0.5,
          fontWeight: 600,
        };
      default:
        return {};
    }
  };

  // Handlers
  const handleView = (order) => {
    setSelectedOrder(order);
    setViewDialogOpen(true);
  };

  const handleClose = (order) => {
    setSelectedOrder(order);
    setCloseDialogOpen(true);
  };

  const handleCancel = (order) => {
    setSelectedOrder(order);
    setCancelDialogOpen(true);
  };

  const handleConfirmClose = async () => {
    if (!selectedOrder) return;

    setActionLoading(true);
    try {
      const updated = await closeOrder(selectedOrder.id);
      setOrderData(prev =>
        prev.map(o => o.id === selectedOrder.id ? mapOrderData(updated) : o)
      );
      setCloseDialogOpen(false);
      setSnackbar({ open: true, message: "Order closed successfully!", severity: "success" });
    } catch (err) {
      console.error("Failed to close order:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to close order. Please try again."),
        severity: "error"
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!selectedOrder) return;

    setActionLoading(true);
    try {
      const updated = await cancelOrder(selectedOrder.id);
      setOrderData(prev =>
        prev.map(o => o.id === selectedOrder.id ? mapOrderData(updated) : o)
      );
      setCancelDialogOpen(false);
      setSnackbar({ open: true, message: "Order cancelled successfully!", severity: "info" });
    } catch (err) {
      console.error("Failed to cancel order:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to cancel order. Please try again."),
        severity: "error"
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Search filter
  const filteredOrders = orderData.filter(
    (ord) =>
      (ord.id?.toString() || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (ord.customer || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (ord.status || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Loading state
  if (loading) {
    return (
      <AdminLayout>
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 400 }}>
          <CircularProgress />
        </Box>
      </AdminLayout>
    );
  }

  // Error state
  if (error) {
    return (
      <AdminLayout>
        <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
        }}
      >
        <Typography variant="h5" sx={{ fontWeight: "bold" }}>
          Order Management
        </Typography>
      </Box>

      <TextField
        fullWidth
        placeholder="Search by ID, customer, or status"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        sx={{ mb: 2 }}
        size="medium"
      />

      <TableContainer
        component={Paper}
        sx={{
          borderRadius: 2,
          boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
          maxHeight: 550,
          overflowY: "auto",
        }}
      >
        <Table stickyHeader>
          <TableHead>
            <TableRow sx={{ bgcolor: "#f5f5f5" }}>
              {["Order ID", "Customer", "Total", "Status", "Payment", "Date", "Actions"].map((head) => (
                <TableCell key={head} sx={{ fontWeight: "bold", color: "text.primary" }}>
                  {head}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>

          <TableBody>
            {filteredOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">No orders found</Typography>
                </TableCell>
              </TableRow>
            ) : filteredOrders.map((order) => (
              <TableRow 
                key={order.id} 
                hover 
                onClick={() => navigate(`/admin/order-management/${order.id}`)}
                sx={{ cursor: "pointer" }}
              >
                <TableCell sx={{ fontFamily: "monospace", fontSize: "0.8rem" }}>
                  {order.id?.substring(0, 8)}...
                </TableCell>
                <TableCell>{order.customer}</TableCell>
                <TableCell>{order.total}</TableCell>
                <TableCell>
                  <Box component="span" sx={getStatusStyle(order.status)}>
                    {order.status}
                  </Box>
                </TableCell>
                <TableCell>
                  <Chip
                    label={order.paymentStatus}
                    size="small"
                    color={order.paymentStatus === "PAID" ? "success" : order.paymentStatus === "PARTIALLY_PAID" ? "warning" : "default"}
                    variant="outlined"
                  />
                </TableCell>
                <TableCell>{order.date}</TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Box sx={{ display: "flex", gap: 1 }}>
                    <IconButton 
                      sx={{ color: "#1976d2" }} 
                      onClick={() => navigate(`/admin/order-management/${order.id}`)} 
                      title="View Details & Pay"
                    >
                      <VisibilityIcon />
                    </IconButton>
                    <IconButton
                      sx={{ color: "#4caf50" }}
                      onClick={() => navigate(`/admin/order-management/${order.id}`)}
                      title="Process Payment"
                      disabled={order.backendStatus !== "OPEN" || order.paymentStatus === "PAID"}
                    >
                      <PaymentIcon />
                    </IconButton>
                    <IconButton
                      sx={{ color: "#2e7d32" }}
                      onClick={() => handleClose(order)}
                      title="Close Order"
                      disabled={order.backendStatus !== "OPEN" || order.paymentStatus !== "PAID"}
                    >
                      <CheckCircleIcon />
                    </IconButton>
                    <IconButton
                      sx={{ color: "#d32f2f" }}
                      onClick={() => handleCancel(order)}
                      title="Cancel Order"
                      disabled={order.backendStatus !== "OPEN"}
                    >
                      <CancelIcon />
                    </IconButton>
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* View Dialog */}
      <Dialog open={viewDialogOpen} onClose={() => setViewDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Order Details</DialogTitle>
        <DialogContent>
          {selectedOrder && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Order ID:</strong> {selectedOrder.id}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Customer:</strong> {selectedOrder.customer}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Date:</strong> {selectedOrder.date}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Status:</strong> {selectedOrder.status}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Payment:</strong> {selectedOrder.paymentStatus}</Typography>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle1" sx={{ fontWeight: "bold", mb: 1 }}>Order Items</Typography>
              {selectedOrder.items.length === 0 ? (
                <Typography color="text.secondary">No items in this order</Typography>
              ) : (
                <List dense>
                  {selectedOrder.items.map((item, idx) => (
                    <ListItem key={idx} sx={{ py: 0.5 }}>
                      <ListItemText
                        primary={`${item.name} x${item.quantity}`}
                        secondary={`Unit: ${item.unitPrice} | Total: ${item.price}`}
                      />
                    </ListItem>
                  ))}
                </List>
              )}
              <Divider sx={{ my: 2 }} />
              <Typography variant="h6" sx={{ fontWeight: "bold" }}>Total: {selectedOrder.total}</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Close Confirmation Dialog */}
      <Dialog open={closeDialogOpen} onClose={() => setCloseDialogOpen(false)}>
        <DialogTitle>Close Order</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to close this order? This will finalize the order and commit inventory.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCloseDialogOpen(false)} disabled={actionLoading}>Cancel</Button>
          <Button onClick={handleConfirmClose} color="success" variant="contained" disabled={actionLoading}>
            {actionLoading ? "Closing..." : "Close Order"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Cancel Confirmation Dialog */}
      <Dialog open={cancelDialogOpen} onClose={() => setCancelDialogOpen(false)}>
        <DialogTitle>Cancel Order</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to cancel this order? This action cannot be undone and will release any reserved inventory.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelDialogOpen(false)} disabled={actionLoading}>Keep Order</Button>
          <Button onClick={handleConfirmCancel} color="error" variant="contained" disabled={actionLoading}>
            {actionLoading ? "Cancelling..." : "Cancel Order"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar({ ...snackbar, open: false })}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </AdminLayout>
  );
}
