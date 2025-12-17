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
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import EmployeeLayout from "../../components/layout/EmployeeLayout";
import { useAuth } from "../../context/AuthContext";
import { fetchOrders } from "../../api/orderApi";
import { getRefundsByOrder } from "../../api/refundApi";

export default function OrderHistory() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("All");
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch closed orders on mount
  useEffect(() => {
    const loadOrders = async () => {
      if (!user?.merchantId) return;

      try {
        setLoading(true);
        setError(null);
        const data = await fetchOrders(user.merchantId);

        // Filter to CLOSED orders and map to display format
        const closedOrders = data
          .filter(o => o.status === "CLOSED")
          .map(order => {
            const totalCents = order.lines?.reduce((sum, line) => sum + (line.lineTotalCents || 0), 0) || 0;
            return {
              id: order.id,
              date: order.closedAt
                ? new Date(order.closedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
                : order.createdAt
                  ? new Date(order.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
                  : "N/A",
              customer: order.createdBy?.fullName || "Unknown",
              total: totalCents / 100,
              category: order.lines?.[0]?.service?.name || order.lines?.[0]?.product?.name || "General",
              rawOrder: order,
              refundedAmount: 0, // Will be updated
              hasRefunds: false,
            };
          });

        // Fetch refunds for each order
        const ordersWithRefunds = await Promise.all(
          closedOrders.map(async (order) => {
            try {
              const refunds = await getRefundsByOrder(order.id);
              const totalRefunded = refunds.reduce((sum, r) => sum + r.amountCents, 0);
              return {
                ...order,
                refundedAmount: totalRefunded / 100,
                hasRefunds: refunds.length > 0,
              };
            } catch (err) {
              // If fetching refunds fails, just return the order without refund info
              return order;
            }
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

    loadOrders();
  }, [user?.merchantId]);

  // Extract unique categories from orders
  const categories = useMemo(() => {
    const cats = new Set(orders.map(o => o.category));
    return ["All", ...Array.from(cats)];
  }, [orders]);

  // Filter + search logic
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesFilter =
        selectedFilter === "All" || order.category === selectedFilter;
      const matchesSearch =
        order.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.id.toString().toLowerCase().includes(searchQuery.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [orders, selectedFilter, searchQuery]);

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
            mb: 3,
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
            {filteredOrders.map((order) => (
              <Card
                key={order.id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  p: 2,
                  borderRadius: 3,
                  boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
                }}
              >
                {/* Image placeholder */}
                <Box
                  sx={{
                    width: 80,
                    height: 80,
                    bgcolor: "#e0e0e0",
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
                    {order.hasRefunds && (
                      <Chip
                        label="Refunded"
                        size="small"
                        color="error"
                        variant="outlined"
                      />
                    )}
                  </Box>

                  <Typography variant="body2" sx={{ color: "gray" }}>
                    <strong>Customer:</strong> {order.customer}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "gray" }}>
                    <strong>Total:</strong> €{order.total.toFixed(2)}
                    {order.hasRefunds && (
                      <span style={{ color: "#d32f2f", marginLeft: 8 }}>
                        (Refunded: €{order.refundedAmount.toFixed(2)})
                      </span>
                    )}
                  </Typography>

                  <Box sx={{ mt: 1 }}>
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() =>
                        navigate("/employee/orders", {
                          state: { order: order.rawOrder },
                        })
                      }
                    >
                      View Receipt
                    </Button>
                  </Box>
                </Box>
              </Card>
            ))}
          </Stack>
        )}
      </Box>
    </EmployeeLayout>
  );
}
