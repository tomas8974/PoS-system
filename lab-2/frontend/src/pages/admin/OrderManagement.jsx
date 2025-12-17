import React, { useState, useEffect } from "react";
import {
  Typography,
  Box,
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
  Button,
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import AdminLayout from "../../components/layout/AdminLayout";
import MerchantSelector from "../../components/common/MerchantSelector";
import { fetchOrders, closeOrder, cancelOrder } from "../../api/orderApi";
import { fetchReservationsByMerchant, cancelReservation, updateReservationStatus } from "../../api/reservationApi";
import { formatApiError } from "../../utils/errorUtils";

export default function OrderManagement() {
  const [selectedMerchantId, setSelectedMerchantId] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [reservationSearch, setReservationSearch] = useState("");

  // Data state
  const [orderData, setOrderData] = useState([]);
  const [reservationData, setReservationData] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [loadingReservations, setLoadingReservations] = useState(false);
  const [error, setError] = useState(null);

  // Modal states
  const [viewOrderOpen, setViewOrderOpen] = useState(false);
  const [viewReservationOpen, setViewReservationOpen] = useState(false);
  const [closeOrderOpen, setCloseOrderOpen] = useState(false);
  const [cancelOrderOpen, setCancelOrderOpen] = useState(false);
  const [cancelReservationOpen, setCancelReservationOpen] = useState(false);
  const [completeReservationOpen, setCompleteReservationOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Snackbar
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Map backend order data to frontend format
  const mapOrderData = (order) => {
    const totalCents = order.lines?.reduce((sum, line) => sum + (line.lineTotalCents || 0), 0) || 0;
    const total = (totalCents / 100).toFixed(2);

    let displayStatus = "Pending";
    if (order.status === "REFUNDED") {
      displayStatus = "Refunded";
    } else if (order.status === "CLOSED") {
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
      total: `EUR ${total}`,
      totalCents,
      status: displayStatus,
      backendStatus: order.status,
      paymentStatus: order.paymentStatus,
      date: order.createdAt ? new Date(order.createdAt).toISOString().split("T")[0] : "N/A",
      items: order.lines?.map(line => ({
        name: line.product?.name || line.service?.name || "Unknown Item",
        quantity: line.quantity,
        price: `EUR ${((line.lineTotalCents || 0) / 100).toFixed(2)}`,
        unitPrice: `EUR ${((line.unitPriceCents || 0) / 100).toFixed(2)}`,
      })) || [],
    };
  };

  // Map backend reservation data to frontend format
  const mapReservationData = (reservation) => {
    const service = reservation.service || {};
    const customer = reservation.customerContact || {};
    const totalCents = service.basePrice || 0;
    const total = (totalCents / 100).toFixed(2);

    let displayStatus = "Pending";
    if (reservation.status === "COMPLETED") {
      displayStatus = "Completed";
    } else if (reservation.status === "CANCELLED") {
      displayStatus = "Cancelled";
    } else if (reservation.status === "IN_PROGRESS") {
      displayStatus = "In Progress";
    } else if (reservation.status === "CONFIRMED") {
      displayStatus = "Confirmed";
    } else if (reservation.status === "BOOKED") {
      displayStatus = "Booked";
    }

    return {
      id: reservation.id,
      customer: customer.name || "Unknown",
      customerPhone: customer.phone || "-",
      customerEmail: customer.email || "-",
      service: service.name || "Unknown Service",
      serviceDuration: service.durationMinutes || 0,
      total: `EUR ${total}`,
      totalCents,
      status: displayStatus,
      backendStatus: reservation.status,
      employee: reservation.employee?.fullName || "Unassigned",
      date: reservation.startTime ? new Date(reservation.startTime).toISOString().split("T")[0] : "N/A",
      time: reservation.startTime ? new Date(reservation.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "-",
    };
  };

  // Fetch data when merchant changes
  useEffect(() => {
    if (!selectedMerchantId) {
      setOrderData([]);
      setReservationData([]);
      return;
    }

    const loadOrders = async () => {
      try {
        setLoadingOrders(true);
        const data = await fetchOrders(selectedMerchantId);
        setOrderData(data.map(mapOrderData));
      } catch (err) {
        console.error("Failed to fetch orders:", err);
        setError(formatApiError(err, "Unable to load orders. Please refresh the page."));
      } finally {
        setLoadingOrders(false);
      }
    };

    const loadReservations = async () => {
      try {
        setLoadingReservations(true);
        const data = await fetchReservationsByMerchant(selectedMerchantId);
        setReservationData(data.map(mapReservationData));
      } catch (err) {
        console.error("Failed to fetch reservations:", err);
        // Don't set error if reservations fail - just log it
        console.log("No reservations or error loading reservations");
      } finally {
        setLoadingReservations(false);
      }
    };

    loadOrders();
    loadReservations();
  }, [selectedMerchantId]);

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
      case "Confirmed":
        return {
          backgroundColor: "#e3f2fd",
          color: "#1565c0",
          borderRadius: "12px",
          px: 2,
          py: 0.5,
          fontWeight: 600,
        };
      case "Open":
      case "Booked":
      case "Partial Payment":
      case "In Progress":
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

  // ORDER Handlers
  const handleViewOrder = (order) => {
    setSelectedOrder(order);
    setViewOrderOpen(true);
  };

  const handleCloseOrder = (order) => {
    setSelectedOrder(order);
    setCloseOrderOpen(true);
  };

  const handleCancelOrder = (order) => {
    setSelectedOrder(order);
    setCancelOrderOpen(true);
  };

  const handleConfirmCloseOrder = async () => {
    if (!selectedOrder) return;

    setActionLoading(true);
    try {
      const updated = await closeOrder(selectedOrder.id);
      setOrderData(prev =>
        prev.map(o => o.id === selectedOrder.id ? mapOrderData(updated) : o)
      );
      setCloseOrderOpen(false);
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

  const handleConfirmCancelOrder = async () => {
    if (!selectedOrder) return;

    setActionLoading(true);
    try {
      const updated = await cancelOrder(selectedOrder.id);
      setOrderData(prev =>
        prev.map(o => o.id === selectedOrder.id ? mapOrderData(updated) : o)
      );
      setCancelOrderOpen(false);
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

  // RESERVATION Handlers
  const handleViewReservation = (reservation) => {
    setSelectedReservation(reservation);
    setViewReservationOpen(true);
  };

  const handleCompleteReservation = (reservation) => {
    setSelectedReservation(reservation);
    setCompleteReservationOpen(true);
  };

  const handleCancelReservation = (reservation) => {
    setSelectedReservation(reservation);
    setCancelReservationOpen(true);
  };

  const handleConfirmCompleteReservation = async () => {
    if (!selectedReservation) return;

    setActionLoading(true);
    try {
      await updateReservationStatus(selectedReservation.id, "COMPLETED");
      // Refresh reservations
      const data = await fetchReservationsByMerchant(selectedMerchantId);
      setReservationData(data.map(mapReservationData));
      setCompleteReservationOpen(false);
      setSnackbar({ open: true, message: "Reservation completed successfully!", severity: "success" });
    } catch (err) {
      console.error("Failed to complete reservation:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Failed to complete reservation"),
        severity: "error"
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmCancelReservation = async () => {
    if (!selectedReservation) return;

    setActionLoading(true);
    try {
      await cancelReservation(selectedReservation.id);
      // Refresh reservations
      const data = await fetchReservationsByMerchant(selectedMerchantId);
      setReservationData(data.map(mapReservationData));
      setCancelReservationOpen(false);
      setSnackbar({ open: true, message: "Reservation cancelled successfully!", severity: "info" });
    } catch (err) {
      console.error("Failed to cancel reservation:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Failed to cancel reservation"),
        severity: "error"
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Search filters
  const filteredOrders = orderData.filter(
    (ord) =>
      (ord.id?.toString() || "").toLowerCase().includes(orderSearch.toLowerCase()) ||
      (ord.customer || "").toLowerCase().includes(orderSearch.toLowerCase()) ||
      (ord.status || "").toLowerCase().includes(orderSearch.toLowerCase())
  );

  const filteredReservations = reservationData.filter(
    (res) =>
      (res.id?.toString() || "").toLowerCase().includes(reservationSearch.toLowerCase()) ||
      (res.customer || "").toLowerCase().includes(reservationSearch.toLowerCase()) ||
      (res.service || "").toLowerCase().includes(reservationSearch.toLowerCase()) ||
      (res.status || "").toLowerCase().includes(reservationSearch.toLowerCase())
  );

  // Determine if tables should be shown
  const showOrders = orderData.length > 0;
  const showReservations = reservationData.length > 0;

  return (
    <AdminLayout>
      <Typography variant="h5" sx={{ fontWeight: "bold", mb: 3 }}>
        Order Management
      </Typography>

      {/* Merchant Selector */}
      <MerchantSelector
        value={selectedMerchantId}
        onChange={setSelectedMerchantId}
        label="Select Business"
      />

      {selectedMerchantId && (
        <>
          {/* ORDERS TABLE - Only show if there are orders */}
          {(showOrders || loadingOrders) && (
            <Box sx={{ mb: 6 }}>
              <Typography variant="h6" sx={{ fontWeight: "bold", mb: 2 }}>
                Orders (Food Service)
              </Typography>

              <TextField
                fullWidth
                placeholder="Search by ID, customer, or status"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                sx={{ mb: 2 }}
                size="medium"
              />

              {loadingOrders ? (
                <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                  <CircularProgress />
                </Box>
              ) : (
                <TableContainer
                  component={Paper}
                  sx={{
                    borderRadius: 2,
                    boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
                    maxHeight: 400,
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
                            <Typography color="text.secondary">No orders found for this business</Typography>
                          </TableCell>
                        </TableRow>
                      ) : filteredOrders.map((order) => (
                        <TableRow key={order.id} hover>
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
                          <TableCell>
                            <Box sx={{ display: "flex", gap: 1 }}>
                              <IconButton sx={{ color: "#1976d2" }} onClick={() => handleViewOrder(order)} title="View Details">
                                <VisibilityIcon />
                              </IconButton>
                              <IconButton
                                sx={{ color: "#2e7d32" }}
                                onClick={() => handleCloseOrder(order)}
                                title="Close Order"
                                disabled={order.backendStatus !== "OPEN" || order.paymentStatus !== "PAID"}
                              >
                                <CheckCircleIcon />
                              </IconButton>
                              <IconButton
                                sx={{ color: "#d32f2f" }}
                                onClick={() => handleCancelOrder(order)}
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
              )}
            </Box>
          )}

          {/* RESERVATIONS TABLE - Only show if there are reservations */}
          {(showReservations || loadingReservations) && (
            <Box>
              <Typography variant="h6" sx={{ fontWeight: "bold", mb: 2 }}>
                Reservations (Beauty/Spa Services)
              </Typography>

              <TextField
                fullWidth
                placeholder="Search by ID, customer, service, or status"
                value={reservationSearch}
                onChange={(e) => setReservationSearch(e.target.value)}
                sx={{ mb: 2 }}
                size="medium"
              />

              {loadingReservations ? (
                <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                  <CircularProgress />
                </Box>
              ) : (
                <TableContainer
                  component={Paper}
                  sx={{
                    borderRadius: 2,
                    boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
                    maxHeight: 400,
                    overflowY: "auto",
                  }}
                >
                  <Table stickyHeader>
                    <TableHead>
                      <TableRow sx={{ bgcolor: "#f5f5f5" }}>
                        {["Reservation ID", "Customer", "Service", "Employee", "Date", "Time", "Status", "Actions"].map((head) => (
                          <TableCell key={head} sx={{ fontWeight: "bold", color: "text.primary" }}>
                            {head}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filteredReservations.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                            <Typography color="text.secondary">No reservations found for this business</Typography>
                          </TableCell>
                        </TableRow>
                      ) : filteredReservations.map((res) => (
                        <TableRow key={res.id} hover>
                          <TableCell sx={{ fontFamily: "monospace", fontSize: "0.8rem" }}>
                            {res.id?.substring(0, 8)}...
                          </TableCell>
                          <TableCell>{res.customer}</TableCell>
                          <TableCell>{res.service}</TableCell>
                          <TableCell>{res.employee}</TableCell>
                          <TableCell>{res.date}</TableCell>
                          <TableCell>{res.time}</TableCell>
                          <TableCell>
                            <Box component="span" sx={getStatusStyle(res.status)}>
                              {res.status}
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Box sx={{ display: "flex", gap: 1 }}>
                              <IconButton sx={{ color: "#1976d2" }} onClick={() => handleViewReservation(res)} title="View Details">
                                <VisibilityIcon />
                              </IconButton>
                              <IconButton
                                sx={{ color: "#2e7d32" }}
                                onClick={() => handleCompleteReservation(res)}
                                title="Complete"
                                disabled={res.backendStatus === "COMPLETED" || res.backendStatus === "CANCELLED"}
                              >
                                <CheckCircleIcon />
                              </IconButton>
                              <IconButton
                                sx={{ color: "#d32f2f" }}
                                onClick={() => handleCancelReservation(res)}
                                title="Cancel"
                                disabled={res.backendStatus === "COMPLETED" || res.backendStatus === "CANCELLED"}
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
              )}
            </Box>
          )}

          {/* Empty state - no orders or reservations */}
          {!showOrders && !showReservations && !loadingOrders && !loadingReservations && (
            <Box sx={{ py: 8, textAlign: "center" }}>
              <Typography color="text.secondary" variant="h6">
                No orders or reservations found for this business
              </Typography>
            </Box>
          )}
        </>
      )}

      {/* View Order Dialog */}
      <Dialog open={viewOrderOpen} onClose={() => setViewOrderOpen(false)} maxWidth="sm" fullWidth>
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
          <Button onClick={() => setViewOrderOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* View Reservation Dialog */}
      <Dialog open={viewReservationOpen} onClose={() => setViewReservationOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Reservation Details</DialogTitle>
        <DialogContent>
          {selectedReservation && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Reservation ID:</strong> {selectedReservation.id}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Customer:</strong> {selectedReservation.customer}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Phone:</strong> {selectedReservation.customerPhone}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Email:</strong> {selectedReservation.customerEmail}</Typography>
              <Divider sx={{ my: 2 }} />
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Service:</strong> {selectedReservation.service}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Duration:</strong> {selectedReservation.serviceDuration} minutes</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Employee:</strong> {selectedReservation.employee}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Date:</strong> {selectedReservation.date}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Time:</strong> {selectedReservation.time}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Status:</strong> {selectedReservation.status}</Typography>
              <Divider sx={{ my: 2 }} />
              <Typography variant="h6" sx={{ fontWeight: "bold" }}>Total: {selectedReservation.total}</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewReservationOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Close Order Dialog */}
      <Dialog open={closeOrderOpen} onClose={() => setCloseOrderOpen(false)}>
        <DialogTitle>Close Order</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to close this order? This will finalize the order and commit inventory.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCloseOrderOpen(false)} disabled={actionLoading}>Cancel</Button>
          <Button onClick={handleConfirmCloseOrder} color="success" variant="contained" disabled={actionLoading}>
            {actionLoading ? "Closing..." : "Close Order"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Cancel Order Dialog */}
      <Dialog open={cancelOrderOpen} onClose={() => setCancelOrderOpen(false)}>
        <DialogTitle>Cancel Order</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to cancel this order? This action cannot be undone and will release any reserved inventory.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelOrderOpen(false)} disabled={actionLoading}>Keep Order</Button>
          <Button onClick={handleConfirmCancelOrder} color="error" variant="contained" disabled={actionLoading}>
            {actionLoading ? "Cancelling..." : "Cancel Order"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Complete Reservation Dialog */}
      <Dialog open={completeReservationOpen} onClose={() => setCompleteReservationOpen(false)}>
        <DialogTitle>Complete Reservation</DialogTitle>
        <DialogContent>
          <Typography>
            Mark this reservation as completed? This will update the reservation status.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCompleteReservationOpen(false)} disabled={actionLoading}>Cancel</Button>
          <Button onClick={handleConfirmCompleteReservation} color="success" variant="contained" disabled={actionLoading}>
            {actionLoading ? "Completing..." : "Complete"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Cancel Reservation Dialog */}
      <Dialog open={cancelReservationOpen} onClose={() => setCancelReservationOpen(false)}>
        <DialogTitle>Cancel Reservation</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to cancel this reservation? The customer will be notified via SMS if enabled.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelReservationOpen(false)} disabled={actionLoading}>Keep Reservation</Button>
          <Button onClick={handleConfirmCancelReservation} color="error" variant="contained" disabled={actionLoading}>
            {actionLoading ? "Cancelling..." : "Cancel Reservation"}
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
