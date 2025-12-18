import { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Paper,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Divider,
  Chip,
  Snackbar,
} from "@mui/material";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import EventIcon from "@mui/icons-material/Event";
import PersonIcon from "@mui/icons-material/Person";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import EmployeeLayout from "../../components/layout/EmployeeLayout";
import ServiceMenu from "../../components/employee/ServiceMenu";
import { fetchServices } from "../../api/catalogApi";
import { createReservation } from "../../api/reservationApi";
import { fetchUsersByMerchant } from "../../api/userApi";
import { formatApiError } from "../../utils/errorUtils";

// Time slots (30-min intervals from 08:00 to 19:30)
const TIME_SLOTS = [
  "08:00", "08:30", "09:00", "09:30", "10:00", "10:30",
  "11:00", "11:30", "12:00", "12:30", "13:00", "13:30",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
  "17:00", "17:30", "18:00", "18:30", "19:00", "19:30",
];

/**
 * Format duration in minutes to readable string
 */
function formatDuration(minutes) {
  if (!minutes) return "";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}min`;
}

export default function NewReservation() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const merchantId = user?.merchantId;

  // Data state
  const [services, setServices] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Selection state
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState("");

  // Customer info state
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);

  // Load services and employees
  useEffect(() => {
    if (!merchantId) return;

    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [servicesRes, usersRes] = await Promise.all([
          fetchServices(merchantId),
          fetchUsersByMerchant(merchantId).catch(() => []),
        ]);

        setServices(servicesRes || []);

        // Filter to only EMPLOYEE role users
        const employeeList = (usersRes || [])
          .filter((u) => u.role === "EMPLOYEE")
          .map((u) => ({
            id: u.id,
            name: u.fullName || u.full_name || u.email,
            email: u.email,
          }));

        if (employeeList.length === 0) {
          // Fallback to current user
          employeeList.push({
            id: user?.id,
            name: user?.fullName || user?.email || "Current User",
            email: user?.email,
          });
        }

        setEmployees(employeeList);

        // Default to current user if in list
        const currentUserInList = employeeList.find((e) => e.id === user?.id);
        if (currentUserInList) {
          setSelectedEmployee(currentUserInList.id);
        } else if (employeeList.length > 0) {
          setSelectedEmployee(employeeList[0].id);
        }
      } catch (err) {
        setError(formatApiError(err, "Failed to load services"));
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [merchantId, user?.id, user?.fullName, user?.email]);

  // Get today's date for min attribute
  const today = new Date().toISOString().split("T")[0];

  // Check if form is valid
  const isFormValid =
    selectedService &&
    selectedDate &&
    selectedTime &&
    selectedEmployee &&
    customerName.trim() &&
    customerPhone.trim();

  // Create reservation
  const handleCreateReservation = async () => {
    if (!isFormValid) return;

    try {
      setSubmitting(true);
      setError(null);

      const startTime = `${selectedDate}T${selectedTime}:00`;

      const reservationData = {
        serviceId: selectedService.id,
        employeeId: selectedEmployee,
        startTime: startTime,
        customerContact: {
          name: customerName.trim(),
          phone: customerPhone.trim(),
          email: customerEmail.trim() || undefined,
        },
      };

      const response = await createReservation(merchantId, reservationData);

      // Show success message with SMS status
      if (response.smsSent) {
        setSuccessMessage("Reservation created! SMS confirmation sent to customer.");
      } else {
        setSuccessMessage("Reservation created! (SMS not sent - check phone number or Twilio config)");
      }

      // Navigate to dashboard after success
      setTimeout(() => {
        navigate("/employee/dashboard");
      }, 2000);
    } catch (err) {
      setError(formatApiError(err, "Failed to create reservation"));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <EmployeeLayout>
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            minHeight: 400,
          }}
        >
          <CircularProgress />
        </Box>
      </EmployeeLayout>
    );
  }

  return (
    <EmployeeLayout>
      <Box sx={{ px: { xs: 2, md: 4 }, py: 2, ml: { xs: 0, md: 10 } }}>
        {/* Header */}
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          New Reservation
        </Typography>

        {/* Success Snackbar */}
        <Snackbar open={!!successMessage} autoHideDuration={3000}>
          <Alert severity="success" sx={{ width: "100%" }}>
            {successMessage}
          </Alert>
        </Snackbar>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* Two-column layout */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1fr 400px" },
            gap: 3,
          }}
        >
          {/* Left: Service Selection */}
          <Paper elevation={2} sx={{ p: 2 }}>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              Select Service
            </Typography>
            <ServiceMenu
              services={services}
              onAddItem={setSelectedService}
              cartItems={selectedService ? [{ type: "service", item: selectedService, quantity: 1 }] : []}
            />
          </Paper>

          {/* Right: Booking Details */}
          <Paper
            elevation={3}
            sx={{
              p: 2,
              position: { md: "sticky" },
              top: { md: 16 },
              alignSelf: "start",
            }}
          >
            {/* Selected Service Summary */}
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              Booking Details
            </Typography>

            {selectedService ? (
              <Box
                sx={{
                  p: 2,
                  mb: 2,
                  bgcolor: "action.selected",
                  borderRadius: 1,
                }}
              >
                <Typography fontWeight="bold">{selectedService.name}</Typography>
                <Box
                  sx={{
                    display: "flex",
                    gap: 1,
                    mt: 1,
                    flexWrap: "wrap",
                  }}
                >
                  <Chip
                    label={`${selectedService.basePrice?.toFixed(2) || "0.00"} €`}
                    color="primary"
                    size="small"
                  />
                  {selectedService.durationMinutes > 0 && (
                    <Chip
                      icon={<AccessTimeIcon sx={{ fontSize: 14 }} />}
                      label={formatDuration(selectedService.durationMinutes)}
                      size="small"
                      variant="outlined"
                    />
                  )}
                </Box>
              </Box>
            ) : (
              <Typography color="text.secondary" sx={{ mb: 2 }}>
                Please select a service from the menu
              </Typography>
            )}

            <Divider sx={{ my: 2 }} />

            {/* Staff Selection */}
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>
                <PersonIcon sx={{ fontSize: 16, mr: 0.5, verticalAlign: "middle" }} />
                Assign Staff
              </InputLabel>
              <Select
                value={selectedEmployee}
                label="Assign Staff"
                onChange={(e) => setSelectedEmployee(e.target.value)}
              >
                {employees.map((emp) => (
                  <MenuItem key={emp.id} value={emp.id}>
                    {emp.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Date Selection */}
            <TextField
              label="Date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              inputProps={{ min: today }}
              fullWidth
              sx={{ mb: 2 }}
              InputProps={{
                startAdornment: (
                  <EventIcon sx={{ mr: 1, color: "action.active" }} />
                ),
              }}
            />

            {/* Time Selection */}
            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel>
                <AccessTimeIcon sx={{ fontSize: 16, mr: 0.5, verticalAlign: "middle" }} />
                Time
              </InputLabel>
              <Select
                value={selectedTime}
                label="Time"
                onChange={(e) => setSelectedTime(e.target.value)}
              >
                {TIME_SLOTS.map((time) => (
                  <MenuItem key={time} value={time}>
                    {time}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Divider sx={{ my: 2 }} />

            {/* Customer Information */}
            <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
              Customer Information
            </Typography>

            <TextField
              label="Name"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              fullWidth
              sx={{ mb: 2 }}
            />

            <TextField
              label="Phone"
              required
              placeholder="+1234567890"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              fullWidth
              sx={{ mb: 2 }}
              helperText="Include country code"
            />

            <TextField
              label="Email (optional)"
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              fullWidth
              sx={{ mb: 3 }}
            />

            {/* Create Reservation button */}
            <Button
              variant="contained"
              fullWidth
              size="large"
              onClick={handleCreateReservation}
              disabled={submitting || !isFormValid}
            >
              {submitting ? (
                <CircularProgress size={24} color="inherit" />
              ) : (
                "Create Reservation"
              )}
            </Button>

            <Button
              variant="outlined"
              fullWidth
              size="large"
              onClick={() => navigate("/employee/dashboard")}
              sx={{ mt: 2 }}
            >
              Cancel
            </Button>
          </Paper>
        </Box>
      </Box>
    </EmployeeLayout>
  );
}
