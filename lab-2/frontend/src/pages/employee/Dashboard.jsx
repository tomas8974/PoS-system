import { useState, useEffect, useCallback } from "react";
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
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
} from "@mui/material";
import RestaurantIcon from "@mui/icons-material/Restaurant";
import SpaIcon from "@mui/icons-material/Spa";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import AddIcon from "@mui/icons-material/Add";
import EventIcon from "@mui/icons-material/Event";
import CancelIcon from "@mui/icons-material/Cancel";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import EmployeeLayout from "../../components/layout/EmployeeLayout";
import { fetchOrders, cancelOrder } from "../../api/orderApi";
import { fetchReservationsByMerchant } from "../../api/reservationApi";
import { formatApiError } from "../../utils/errorUtils";
import { utcDateStringToLocalDate, formatDate, formatDateWithWeekday, formatTime } from "../../utils/formatters";

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [todayItems, setTodayItems] = useState([]);
  const [futureItems, setFutureItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Cancel order state
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const employeeType = user?.employeeType;
  const isFoodService = employeeType === "FOOD_SERVICE";
  const isBeautySpa = employeeType === "BEAUTY_SPA";

  // Polling interval (10 seconds)
  const POLL_INTERVAL = 10000;

  // Type-specific configuration
  const typeConfig = {
    FOOD_SERVICE: {
      itemLabel: "Orders",
      itemLabelSingular: "Order",
      actionLabel: "Go to payment",
      icon: <RestaurantIcon />,
      color: "#ff9800",
      bgColor: "#fff3e0",
    },
    BEAUTY_SPA: {
      itemLabel: "Appointments",
      itemLabelSingular: "Appointment",
      actionLabel: "Go to payment",
      icon: <SpaIcon />,
      color: "#e91e63",
      bgColor: "#fce4ec",
    },
  };

  const config = typeConfig[employeeType] || typeConfig.FOOD_SERVICE;

  // Fetch data function wrapped in useCallback for polling
  const loadData = useCallback(async (isPolling = false) => {
    if (!user?.merchantId) return;

    try {
      // Only show loading spinner on initial load, not during polling
      if (!isPolling) {
        setLoading(true);
      }
      setError(null);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      if (isFoodService || !isBeautySpa) {
        // Fetch orders for food service
        const orders = await fetchOrders(user.merchantId);

        // Filter and map orders
        const mappedOrders = orders
          .filter(o => o.status === "OPEN")
          .map(order => {
            const createdDate = order.createdAt ? utcDateStringToLocalDate(order.createdAt) : new Date();
            return {
              id: order.id,
              name: order.createdBy?.fullName || "Customer",
              time: formatTime(createdDate),
              service: `${order.lines?.length || 0} items`,
              note: order.notes || (order.paymentStatus === "PAID" ? "Paid" : order.paymentStatus === "PARTIALLY_PAID" ? "Partial" : "Unpaid"),
              status: order.paymentStatus === "PAID" ? "Ready" : "Pending",
              rawOrder: order,
              date: createdDate,
            };
          });

        // Split into today and future
        const todayOrders = mappedOrders.filter(o => {
          const itemDate = new Date(o.date);
          itemDate.setHours(0, 0, 0, 0);
          return itemDate.getTime() === today.getTime();
        });

        const futureOrders = mappedOrders.filter(o => {
          const itemDate = new Date(o.date);
          itemDate.setHours(0, 0, 0, 0);
          return itemDate.getTime() > today.getTime();
        });
        setTodayItems(todayOrders);
        setFutureItems(futureOrders);
      } else {
        // Fetch ALL reservations for merchant (so stylists can see all appointments)
        const reservations = await fetchReservationsByMerchant(user.merchantId);

        // Map reservations and flag own appointments
        const mappedReservations = reservations
          .filter(r => r.status !== "CANCELLED" && r.status !== "COMPLETED")
          .map(res => {
            const startTime = res.startTime ? new Date(res.startTime) : new Date();
            const isOwnAppointment = res.employee?.id === user.id;
            return {
              id: res.id,
              name: res.customerContact?.name || "Client",
              time: formatTime(startTime),
              service: res.service?.name || "Service",
              note: res.customerContact?.phone || "",
              status: res.status === "IN_PROGRESS" ? "Checked In" : res.status === "BOOKED" ? "Scheduled" : res.status,
              rawReservation: res,
              date: startTime,
              isOwnAppointment,
              employeeName: res.employee?.fullName || res.employee?.email || "Unknown",
            };
          });

        // Split into today and future
        const todayReservations = mappedReservations.filter(r => {
          const itemDate = new Date(r.date);
          itemDate.setHours(0, 0, 0, 0);
          return itemDate.getTime() === today.getTime();
        });

        const futureReservations = mappedReservations.filter(r => {
          const itemDate = new Date(r.date);
          itemDate.setHours(0, 0, 0, 0);
          return itemDate.getTime() > today.getTime();
        });

        setTodayItems(todayReservations);
        setFutureItems(futureReservations);
      }
    } catch (err) {
      console.error("Failed to fetch data:", err);
      // Only show error on initial load, not during polling
      if (!isPolling) {
        const fallbackMessage = isBeautySpa
          ? "Unable to load your appointments. Please refresh the page."
          : "Unable to load today's orders. Please refresh the page.";
        setError(formatApiError(err, fallbackMessage));
      }
    } finally {
      if (!isPolling) {
        setLoading(false);
      }
    }
  }, [user?.merchantId, user?.id, isFoodService, isBeautySpa]);

  // Cancel order handlers
  const handleCancelClick = (item) => {
    setOrderToCancel(item);
    setCancelDialogOpen(true);
  };

  const handleCancelConfirm = async () => {
    if (!orderToCancel) return;

    try {
      setCancelling(true);
      await cancelOrder(orderToCancel.id);
      setCancelDialogOpen(false);
      setOrderToCancel(null);
      // Reload data to reflect the change
      await loadData(false);
    } catch (err) {
      console.error("Failed to cancel order:", err);
      setError(formatApiError(err, "Failed to cancel order"));
    } finally {
      setCancelling(false);
    }
  };

  const handleCancelDialogClose = () => {
    setCancelDialogOpen(false);
    setOrderToCancel(null);
  };

  // Initial load and polling for order status updates
  useEffect(() => {
    loadData(false);

    // Set up polling interval for automatic refresh
    const interval = setInterval(() => {
      loadData(true);
    }, POLL_INTERVAL);

    // Cleanup interval on unmount
    return () => clearInterval(interval);
  }, [loadData, POLL_INTERVAL]);

  // Refresh when navigating back from payment (via location.state.refresh)
  useEffect(() => {
    if (location.state?.refresh) {
      loadData(false);
      // Clear the refresh state to prevent re-fetching on subsequent renders
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state?.refresh, loadData, navigate, location.pathname]);

  // Group future items by date
  const groupedFutureItems = futureItems.reduce((acc, item) => {
    const dateKey = formatDateWithWeekday(item.date);
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(item);
    return acc;
  }, {});

  const formattedDate = formatDate(new Date());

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

  const renderItemCard = (item, index) => (
    <Card
      key={item.id || index}
      sx={{
        display: "flex",
        p: 2,
        borderLeft: `4px solid ${config.color}`,
        // Highlight own appointments with special styling
        border: item.isOwnAppointment ? `2px solid ${config.color}` : undefined,
        boxShadow: item.isOwnAppointment ? `0 0 8px ${config.color}40` : undefined,
        position: "relative",
        "&:hover": {
          boxShadow: item.isOwnAppointment ? `0 0 12px ${config.color}60` : 3,
        },
      }}
    >
      {/* "Your appointment" badge for own appointments */}
      {item.isOwnAppointment && (
        <Chip
          label="Your appointment"
          size="small"
          sx={{
            position: "absolute",
            top: 8,
            right: 8,
            bgcolor: config.color,
            color: "white",
            fontWeight: 600,
            fontSize: "0.7rem",
          }}
        />
      )}

      {/* Left: Icon placeholder */}
      <Box
        sx={{
          width: 100,
          height: 100,
          bgcolor: item.isOwnAppointment ? config.color + "30" : config.bgColor,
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
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", pr: item.isOwnAppointment ? 12 : 0 }}>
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
        {/* Show assigned stylist for beauty/spa appointments */}
        {isBeautySpa && item.employeeName && !item.isOwnAppointment && (
          <Typography variant="body2" color="text.secondary">
            Stylist: {item.employeeName}
          </Typography>
        )}
        {item.note && (
          <Typography variant="body2" color="text.secondary">
            {isBeautySpa ? "Phone" : "Note"}: {item.note}
          </Typography>
        )}
        <Box sx={{ mt: 2, display: "flex", gap: 2 }}>
          <Button
            variant="outlined"
            size="small"
            sx={{ borderColor: config.color, color: config.color }}
            onClick={() => {
                if(isBeautySpa)
                {
                  navigate("/employee/reservations", { state: { reservation: item.rawReservation || item } })
                }
                else
                {
                  navigate("/employee/processing", { state: { order: item.rawOrder || item } })
                }
              }
            }
          >
            View Details
          </Button>
          <Button
            variant="contained"
            size="small"
            sx={{ bgcolor: config.color, "&:hover": { bgcolor: config.color, filter: "brightness(0.9)" } }}
            onClick={() => navigate("/employee/processing", { state: { order: item.rawOrder || item.rawReservation || item } })}
          >
            {config.actionLabel}
          </Button>
          {/* Cancel button - only for orders, not reservations */}
          {!isBeautySpa && item.rawOrder && (
            <Button
              variant="outlined"
              size="small"
              color="error"
              startIcon={<CancelIcon />}
              onClick={() => handleCancelClick(item)}
            >
              Cancel
            </Button>
          )}
        </Box>
      </Box>
    </Card>
  );

  return (
    <EmployeeLayout>
      {/* Date and section header */}
      <Container sx={{ mb: 2, ml: 12 }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: "bold" }}>
              {isBeautySpa ? "Salon Schedule" : "My Orders"}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {isBeautySpa ? "All appointments (yours are highlighted)" : "Your active orders"}
            </Typography>
          </Box>

          {/* Action buttons */}
          <Stack direction="row" spacing={2}>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate("/employee/new-order")}
              sx={{
                bgcolor: "#1976d2",
                "&:hover": { bgcolor: "#1565c0" },
              }}
            >
              New Order
            </Button>
            {isBeautySpa && (
              <Button
                variant="outlined"
                startIcon={<EventIcon />}
                onClick={() => navigate("/employee/new-reservation")}
                sx={{
                  borderColor: config.color,
                  color: config.color,
                  "&:hover": { borderColor: config.color, bgcolor: config.bgColor },
                }}
              >
                New Appointment
              </Button>
            )}
          </Stack>
        </Box>
      </Container>

      {/* Content */}
      <Container sx={{ ml: 12 }}>
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        ) : (
          <>
            {/* Today's Items */}
            <Paper
              elevation={0}
              sx={{
                p: 3,
                mb: 3,
                borderRadius: 2,
                bgcolor: "#ffffff",
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: "bold", mb: 2 }}>
                Today - {formattedDate}
              </Typography>
              
              {todayItems.length === 0 ? (
                <Typography color="text.secondary" sx={{ py: 2 }}>
                  {isBeautySpa ? "No appointments for today" : "No active orders for today"}
                </Typography>
              ) : (
                <Stack spacing={2}>
                  {todayItems.map((item, index) => renderItemCard(item, index))}
                </Stack>
              )}
            </Paper>

            {/* Future Items */}
            {futureItems.length > 0 && (
              <Paper
                elevation={0}
                sx={{
                  p: 3,
                  borderRadius: 2,
                  bgcolor: "#ffffff",
                }}
              >
                <Typography variant="h6" sx={{ fontWeight: "bold", mb: 2 }}>
                  Upcoming {config.itemLabel}
                </Typography>

                {Object.entries(groupedFutureItems).map(([date, items]) => (
                  <Accordion key={date} sx={{ mb: 1 }}>
                    <AccordionSummary
                      expandIcon={<ExpandMoreIcon />}
                      sx={{ 
                        bgcolor: config.bgColor,
                        borderLeft: `4px solid ${config.color}`,
                      }}
                    >
                      <Typography sx={{ fontWeight: 600 }}>
                        {date} ({items.length} {items.length === 1 ? config.itemLabelSingular.toLowerCase() : config.itemLabel.toLowerCase()})
                      </Typography>
                    </AccordionSummary>
                    <AccordionDetails sx={{ pt: 2 }}>
                      <Stack spacing={2}>
                        {items.map((item, index) => renderItemCard(item, index))}
                      </Stack>
                    </AccordionDetails>
                  </Accordion>
                ))}
              </Paper>
            )}

            {/* Empty state */}
            {todayItems.length === 0 && futureItems.length === 0 && (
              <Paper elevation={0} sx={{ p: 4, textAlign: "center", bgcolor: "#ffffff" }}>
                <Typography color="text.secondary">
                  {isBeautySpa ? "No appointments scheduled" : "No orders scheduled"}
                </Typography>
              </Paper>
            )}
          </>
        )}
      </Container>

      {/* Cancel Order Confirmation Dialog */}
      <Dialog open={cancelDialogOpen} onClose={handleCancelDialogClose}>
        <DialogTitle>Cancel Order</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to cancel this order?
            {orderToCancel && (
              <>
                <br /><br />
                <strong>Customer:</strong> {orderToCancel.name}
                <br />
                <strong>Items:</strong> {orderToCancel.service}
              </>
            )}
            <br /><br />
            This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelDialogClose} disabled={cancelling}>
            Keep Order
          </Button>
          <Button
            onClick={handleCancelConfirm}
            color="error"
            variant="contained"
            disabled={cancelling}
          >
            {cancelling ? "Cancelling..." : "Cancel Order"}
          </Button>
        </DialogActions>
      </Dialog>
    </EmployeeLayout>
  );
}