import { useState, useEffect } from "react";
import {
  Typography,
  Box,
  Button,
  Card,
  Container,
  Paper,
  Chip,
  Stack,
  CircularProgress,
  Alert,
} from "@mui/material";
import RestaurantIcon from "@mui/icons-material/Restaurant";
import SpaIcon from "@mui/icons-material/Spa";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import EmployeeLayout from "../../components/layout/EmployeeLayout";
import { fetchOrders } from "../../api/orderApi";
import { fetchReservationsByEmployee } from "../../api/reservationApi";

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const employeeType = user?.employeeType;
  const isFoodService = employeeType === "FOOD_SERVICE";
  const isBeautySpa = employeeType === "BEAUTY_SPA";

  // Type-specific configuration
  const typeConfig = {
    FOOD_SERVICE: {
      itemLabel: "Orders",
      itemLabelSingular: "Order",
      actionLabel: "Take Order",
      icon: <RestaurantIcon />,
      color: "#ff9800",
      bgColor: "#fff3e0",
    },
    BEAUTY_SPA: {
      itemLabel: "Appointments",
      itemLabelSingular: "Appointment",
      actionLabel: "Start Service",
      icon: <SpaIcon />,
      color: "#e91e63",
      bgColor: "#fce4ec",
    },
  };

  const config = typeConfig[employeeType] || typeConfig.FOOD_SERVICE;

  // Fetch data on mount
  useEffect(() => {
    const loadData = async () => {
      if (!user?.merchantId) return;

      try {
        setLoading(true);
        setError(null);

        if (isFoodService || !isBeautySpa) {
          // Fetch orders for food service
          const orders = await fetchOrders(user.merchantId);
          // Filter to OPEN orders and map to display format
          const mappedItems = orders
            .filter(o => o.status === "OPEN")
            .map(order => ({
              id: order.id,
              name: order.createdBy?.fullName || "Customer",
              time: order.createdAt ? new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "",
              service: `${order.lines?.length || 0} items`,
              note: order.paymentStatus === "PAID" ? "Paid" : order.paymentStatus === "PARTIALLY_PAID" ? "Partial" : "Unpaid",
              status: order.paymentStatus === "PAID" ? "Ready" : "Pending",
              rawOrder: order,
            }));
          setItems(mappedItems);
        } else {
          // Fetch reservations for beauty/spa
          const today = new Date();
          const start = today.toISOString().split('T')[0] + "T00:00:00";
          const end = today.toISOString().split('T')[0] + "T23:59:59";

          const reservations = await fetchReservationsByEmployee(user.id, start, end);
          // Map to display format
          const mappedItems = reservations
            .filter(r => r.status !== "CANCELLED" && r.status !== "COMPLETED")
            .map(res => ({
              id: res.id,
              name: res.customerContact?.name || "Client",
              time: res.startTime ? new Date(res.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "",
              service: res.service?.name || "Service",
              note: res.customerContact?.phone || "",
              status: res.status === "IN_PROGRESS" ? "Checked In" : res.status === "BOOKED" ? "Scheduled" : res.status,
              rawReservation: res,
            }));
          setItems(mappedItems);
        }
      } catch (err) {
        console.error("Failed to fetch data:", err);
        setError(err.response?.data?.message || err.message || "Failed to load data");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user?.merchantId, user?.id, isFoodService, isBeautySpa]);

  const today = new Date();
  const options = { month: "long", day: "numeric", year: "numeric" };
  const formattedDate = today.toLocaleDateString(undefined, options);

  const getStatusColor = (status) => {
    const statusColors = {
      // Food service statuses
      "Pending": { bg: "#fff3e0", color: "#e65100" },
      "Preparing": { bg: "#e3f2fd", color: "#1565c0" },
      "Ready": { bg: "#e8f5e9", color: "#2e7d32" },
      // Beauty spa statuses
      "Scheduled": { bg: "#f3e5f5", color: "#7b1fa2" },
      "Waiting": { bg: "#fff3e0", color: "#e65100" },
      "Checked In": { bg: "#e8f5e9", color: "#2e7d32" },
      "BOOKED": { bg: "#f3e5f5", color: "#7b1fa2" },
      "IN_PROGRESS": { bg: "#e8f5e9", color: "#2e7d32" },
    };
    return statusColors[status] || { bg: "#f5f5f5", color: "#616161" };
  };

  return (
    <EmployeeLayout>
      {/* Date and section header */}
      <Container sx={{ mb: 2, ml: 12 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1 }}>
          <Typography variant="h5" sx={{ fontWeight: "bold" }}>
            My Day - {formattedDate}
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary">
          {isBeautySpa ? "Upcoming appointments" : "Active orders"}
        </Typography>
      </Container>

      {/* Content */}
      <Container sx={{ ml: 12 }}>
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        ) : items.length === 0 ? (
          <Paper elevation={0} sx={{ p: 4, textAlign: "center", bgcolor: "#ffffff" }}>
            <Typography color="text.secondary">
              {isBeautySpa ? "No appointments for today" : "No active orders"}
            </Typography>
          </Paper>
        ) : (
          <Paper
            elevation={0}
            sx={{
              p: 3,
              borderRadius: 0,
              bgcolor: "#ffffff",
              maxHeight: "70vh",
              overflowY: "auto",
            }}
          >
            <Stack spacing={3}>
              {items.map((item, index) => (
                <Card
                  key={item.id || index}
                  sx={{
                    display: "flex",
                    p: 2,
                    borderLeft: `4px solid ${config.color}`,
                    "&:hover": {
                      boxShadow: 3,
                    },
                  }}
                >
                  {/* Left: Icon placeholder */}
                  <Box
                    sx={{
                      width: 100,
                      height: 100,
                      bgcolor: config.bgColor,
                      borderRadius: 2,
                      mr: 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Box sx={{ color: config.color, fontSize: 40 }}>
                      {isFoodService ? <RestaurantIcon fontSize="inherit" /> : <SpaIcon fontSize="inherit" />}
                    </Box>
                  </Box>
                  {/* Right: Details and buttons */}
                  <Box
                    sx={{
                      flexGrow: 1,
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <Typography variant="h6">
                        {item.name} {item.time && `| ${item.time}`}
                      </Typography>
                      <Chip
                        label={item.status}
                        size="small"
                        sx={{
                          bgcolor: getStatusColor(item.status).bg,
                          color: getStatusColor(item.status).color,
                          fontWeight: 500,
                        }}
                      />
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {isBeautySpa ? "Service" : "Items"}: {item.service}
                    </Typography>
                    {item.note && (
                      <Typography variant="body2" color="text.secondary">
                        Note: {item.note}
                      </Typography>
                    )}
                    <Box sx={{ mt: 2, display: "flex", gap: 2 }}>
                      <Button
                        variant="outlined"
                        size="small"
                        sx={{ borderColor: config.color, color: config.color }}
                        onClick={() => navigate("/employee/orders", { state: { order: item.rawOrder || item.rawReservation || item } })}
                      >
                        View Details
                      </Button>
                      <Button
                        variant="contained"
                        size="small"
                        sx={{ bgcolor: config.color, "&:hover": { bgcolor: config.color, filter: "brightness(0.9)" } }}
                      >
                        {config.actionLabel}
                      </Button>
                    </Box>
                  </Box>
                </Card>
              ))}
            </Stack>
          </Paper>
        )}
      </Container>
    </EmployeeLayout>
  );
}
