import { useState, useEffect, useMemo } from "react";
import {
  Typography,
  Box,
  Button,
  Stack,
  TextField,
  Card,
  CircularProgress,
  Alert,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import EmployeeLayout from "../../components/layout/EmployeeLayout";
import { useAuth } from "../../context/AuthContext";
import { fetchOrderHistory, refundOrder } from "../../api/orderApi";
import { getRefundsByOrder } from "../../api/refundApi";
import { formatDate } from "../../utils/formatters";

export default function OrderHistory() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [orderToRefund, setOrderToRefund] = useState(null);
  const [refunding, setRefunding] = useState(false);

  // Status chip colors
  const statusConfig = {
    CLOSED: { label: "Completed", color: "#2e7d32", bgColor: "#e8f5e9" },
    CANCELLED: { label: "Cancelled", color: "#616161", bgColor: "#f5f5f5" },
    REFUNDED: { label: "Refunded", color: "#d32f2f", bgColor: "#ffebee" },
  };

  const loadOrders = async () => {
    if (!user?.merchantId) return;

    try {
      setLoading(true);
      setError(null);
      const data = await fetchOrderHistory(user.merchantId);

      // Map paginated response content to display format
      const historyOrders = (data.content || data).map(order => {
        // Get breakdown values from order response
        const subtotal = order.subtotalCents || 0;
        const tax = order.taxCents || 0;
        const fee = order.feeCents || 0;
        const tip = order.tipCents || 0;
        const discount = order.discountCents || 0;
        const total = order.totalCents || (subtotal + tax + fee + tip - discount);

        return {
          id: order.id,
          status: order.status,
          date: formatDate(order.closedAt || order.createdAt),
          customer: order.createdBy?.fullName || "Unknown",
          total: total / 100,
          subtotal: subtotal / 100,
          tax: tax / 100,
          fee: fee / 100,
          tip: tip / 100,
          discount: discount / 100,
          category: order.lines?.[0]?.service?.name || order.lines?.[0]?.product?.name || "General",
          rawOrder: order,
          refundedAmount: 0,
          hasRefunds: order.status === "REFUNDED",
        };
      });

      // Fetch refunds for CLOSED orders only (REFUNDED already has the info)
      const ordersWithRefunds = await Promise.all(
        historyOrders.map(async (order) => {
          if (order.status === "CLOSED") {
            try {
              const refunds = await getRefundsByOrder(order.id);
              const totalRefunded = refunds.reduce((sum, r) => sum + r.amountCents, 0);
              return {
                ...order,
                refundedAmount: totalRefunded / 100,
                hasRefunds: refunds.length > 0,
              };
            } catch (err) {
              return order;
            }
          }
          return order;
        })
      );

      setOrders(ordersWithRefunds);
    } catch (err) {
      console.error("Failed to fetch orders:", err);
      setError(err.response?.data?.message || err.message || "Failed to load order history");
    } finally {
      setLoading(false);
    }
  };

  // Fetch order history on mount
  useEffect(() => {
    loadOrders();
  }, [user?.merchantId]);

  // Handle refund confirmation
  const handleRefundClick = (order) => {
    setOrderToRefund(order);
    setRefundDialogOpen(true);
  };

  const handleRefundConfirm = async () => {
    if (!orderToRefund) return;

    try {
      setRefunding(true);
      await refundOrder(orderToRefund.id);
      setRefundDialogOpen(false);
      setOrderToRefund(null);
      // Reload orders to reflect the change
      await loadOrders();
    } catch (err) {
      console.error("Failed to refund order:", err);
      setError(err.response?.data?.message || err.message || "Failed to refund order");
    } finally {
      setRefunding(false);
    }
  };

  const handleRefundCancel = () => {
    setRefundDialogOpen(false);
    setOrderToRefund(null);
  };

  // Extract unique categories from orders
  const categories = useMemo(() => {
    const cats = new Set(orders.map(o => o.category));
    return ["All", ...Array.from(cats)];
  }, [orders]);

  // Status filter options
  const statusFilters = ["All", "CLOSED", "CANCELLED", "REFUNDED"];

  // Filter + search logic (now includes status)
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesStatus =
        selectedStatus === "All" || order.status === selectedStatus;
      const matchesFilter =
        selectedFilter === "All" || order.category === selectedFilter;
      const matchesSearch =
        order.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.id.toString().toLowerCase().includes(searchQuery.toLowerCase());
      return matchesStatus && matchesFilter && matchesSearch;
    });
  }, [orders, selectedStatus, selectedFilter, searchQuery]);

  return (
    <EmployeeLayout>
      {/* Page Header */}
      <Box sx={{ px: 6, ml: 12 }}>
        <Typography variant="h5" sx={{ fontWeight: "bold", mb: 0.5 }}>
          Order history
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          Search and view past orders
        </Typography>

        {/* Search + Filters */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 2,
            mb: 2,
            flexWrap: "wrap",
          }}
        >
          <TextField
            variant="outlined"
            size="small"
            placeholder="Search by name or order #"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            sx={{ width: 250 }}
          />

          {/* Status filters */}
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
            {statusFilters.map((status) => {
              const config = status === "All" ? null : statusConfig[status];
              return (
                <Button
                  key={status}
                  variant={selectedStatus === status ? "contained" : "outlined"}
                  size="small"
                  sx={{
                    color: selectedStatus === status ? "white" : (config?.color || "black"),
                    bgcolor: selectedStatus === status ? (config?.color || "#2196f3") : "transparent",
                    borderColor: config?.color || "gray",
                    "&:hover": {
                      bgcolor: selectedStatus === status
                        ? (config?.color || "#1976d2")
                        : (config?.bgColor || "#f0f0f0"),
                    },
                  }}
                  onClick={() => setSelectedStatus(status)}
                >
                  {config?.label || status}
                </Button>
              );
            })}
          </Stack>
        </Box>

        {/* Category filters */}
        <Box sx={{ mb: 3 }}>
          <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
            {categories.slice(0, 5).map((filter) => (
              <Button
                key={filter}
                variant={selectedFilter === filter ? "contained" : "outlined"}
                size="small"
                sx={{
                  color: selectedFilter === filter ? "white" : "black",
                  bgcolor: selectedFilter === filter ? "#2196f3" : "transparent",
                  borderColor: selectedFilter === filter ? "#2196f3" : "gray",
                  "&:hover": {
                    bgcolor: selectedFilter === filter ? "#1976d2" : "#f0f0f0",
                  },
                }}
                onClick={() => setSelectedFilter(filter)}
              >
                {filter}
              </Button>
            ))}
          </Stack>
        </Box>

        {/* Content */}
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        ) : filteredOrders.length === 0 ? (
          <Typography color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
            No orders found
          </Typography>
        ) : (
          <Stack spacing={2} sx={{ mb: 6 }}>
            {filteredOrders.map((order) => {
              const config = statusConfig[order.status] || statusConfig.CLOSED;
              return (
                <Card
                  key={order.id}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    p: 2,
                    borderRadius: 3,
                    boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
                    borderLeft: `4px solid ${config.color}`,
                  }}
                >
                  {/* Image placeholder */}
                  <Box
                    sx={{
                      width: 80,
                      height: 80,
                      bgcolor: config.bgColor,
                      borderRadius: 2,
                      mr: 2,
                    }}
                  />

                  {/* Order details */}
                  <Box sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.5 }}>
                      <Typography variant="h6" sx={{ fontWeight: "bold" }}>
                        Order #{order.id?.substring(0, 8)}... | {order.date}
                      </Typography>
                      {/* Status chip */}
                      <Chip
                        label={config.label}
                        size="small"
                        sx={{
                          bgcolor: config.bgColor,
                          color: config.color,
                          fontWeight: 600,
                        }}
                      />
                      {/* Show partial refund info for CLOSED orders with refunds */}
                      {order.status === "CLOSED" && order.hasRefunds && (
                        <Chip
                          label="Partial Refund"
                          size="small"
                          color="warning"
                          variant="outlined"
                        />
                      )}
                    </Box>

                    <Typography variant="body2" sx={{ color: "gray" }}>
                      <strong>Customer:</strong> {order.customer}
                    </Typography>
                    <Typography variant="body2" sx={{ color: "gray" }}>
                      <strong>Subtotal:</strong> €{order.subtotal.toFixed(2)}
                      {order.tax > 0 && <span style={{ marginLeft: 8 }}>| <strong>Tax:</strong> €{order.tax.toFixed(2)}</span>}
                      {order.fee > 0 && <span style={{ marginLeft: 8 }}>| <strong>Fees:</strong> €{order.fee.toFixed(2)}</span>}
                      {order.tip > 0 && <span style={{ marginLeft: 8 }}>| <strong>Tip:</strong> €{order.tip.toFixed(2)}</span>}
                      {order.discount > 0 && <span style={{ marginLeft: 8, color: "#2e7d32" }}>| <strong>Discount:</strong> -€{order.discount.toFixed(2)}</span>}
                    </Typography>
                    <Typography variant="body2" sx={{ color: "gray", fontWeight: "bold" }}>
                      <strong>Total:</strong> €{order.total.toFixed(2)}
                      {order.hasRefunds && order.refundedAmount > 0 && (
                        <span style={{ color: "#d32f2f", marginLeft: 8 }}>
                          (Refunded: €{order.refundedAmount.toFixed(2)})
                        </span>
                      )}
                    </Typography>

                    <Box sx={{ mt: 1, display: "flex", gap: 1 }}>
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() =>
                          navigate("/employee/processing", {
                            state: { order: order.rawOrder },
                          })
                        }
                      >
                        View Receipt
                      </Button>
                      {/* Refund button - only for CLOSED orders */}
                      {order.status === "CLOSED" && (
                        <Button
                          variant="outlined"
                          size="small"
                          color="error"
                          onClick={() => handleRefundClick(order)}
                        >
                          Full Refund
                        </Button>
                      )}
                    </Box>
                  </Box>
                </Card>
              );
            })}
          </Stack>
        )}
      </Box>

      {/* Refund Confirmation Dialog */}
      <Dialog open={refundDialogOpen} onClose={handleRefundCancel}>
        <DialogTitle>Confirm Full Refund</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to mark this order as fully refunded?
            {orderToRefund && (
              <>
                <br /><br />
                <strong>Order:</strong> #{orderToRefund.id?.substring(0, 8)}...
                <br />
                <strong>Customer:</strong> {orderToRefund.customer}
                <br />
                <strong>Total:</strong> €{orderToRefund.total?.toFixed(2)}
              </>
            )}
            <br /><br />
            This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleRefundCancel} disabled={refunding}>
            Cancel
          </Button>
          <Button
            onClick={handleRefundConfirm}
            color="error"
            variant="contained"
            disabled={refunding}
          >
            {refunding ? "Processing..." : "Confirm Refund"}
          </Button>
        </DialogActions>
      </Dialog>
    </EmployeeLayout>
  );
}
