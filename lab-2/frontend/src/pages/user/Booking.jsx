import {
  AppBar,
  Toolbar,
  Typography,
  TextField,
  IconButton,
  Box,
  Divider,
  Button,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Alert,
  CircularProgress,
  Snackbar,
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SearchIcon from "@mui/icons-material/Search";
import ArrowLeftIcon from "@mui/icons-material/ArrowLeft";
import ArrowRightIcon from "@mui/icons-material/ArrowRight";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu";
import { createReservation } from "../../api/reservationApi";
import { fetchUsersByMerchant } from "../../api/userApi";

export default function Booking() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  const { serviceId } = useParams();
  const location = useLocation();
  const service = location.state?.service || {
    id: serviceId,
    name: "Unknown Service",
    description: "No description available.",
    price: 50,
    merchantId: null,
  };
  const business = location.state?.business || service.business;
  const merchantId = service.merchantId || business?.id;

  const [qty, setQty] = useState(1);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Customer contact form
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");

  // Fetch employees for the merchant
  useEffect(() => {
    if (merchantId) {
      fetchUsersByMerchant(merchantId)
        .then((users) => {
          // Filter to only employees (not OWNER/MANAGER)
          const employeeList = users.filter(
            (u) => u.role === "EMPLOYEE" || u.employeeType
          );

          // Add TEST employee option if no real employees exist
          if (employeeList.length === 0) {
            const testEmployee = { id: "a506858c-c987-47cf-93fc-c514b4371b13", name: "TEST Employee (Demo)", email: "test@demo.com" };
            setEmployees([testEmployee]);
            setSelectedEmployee("a506858c-c987-47cf-93fc-c514b4371b13");
          } else {
            setEmployees(employeeList);
            setSelectedEmployee(employeeList[0].id);
          }
        })
        .catch((err) => {
          console.error("Failed to fetch employees:", err);
          // On error, also provide TEST option
          const testEmployee = { id: "a506858c-c987-47cf-93fc-c514b4371b13", name: "TEST Employee (Demo)", email: "test@demo.com" };
          setEmployees([testEmployee]);
          setSelectedEmployee("a506858c-c987-47cf-93fc-c514b4371b13");
        });
    }
  }, [merchantId]);

  // Generate available time slots
  const timeSlots = [
    "08:00", "08:30", "09:00", "09:30", "10:00", "10:30",
    "11:00", "11:30", "12:00", "12:30", "13:00", "13:30",
    "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
    "17:00", "17:30"
  ];

  const handleQtyChange = (delta) => {
    setQty((prev) => Math.max(1, prev + delta));
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      navigate("/user/search", { state: { query: searchTerm } });
    }
  };

  const handleBook = async () => {
    if (!selectedDate || !selectedTime || !selectedEmployee) {
      setError("Please select a date, time, and employee");
      return;
    }

    if (!customerName || !customerPhone) {
      setError("Please enter your name and phone number");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Combine date and time into ISO datetime
      const startTime = `${selectedDate}T${selectedTime}:00`;

      const reservationData = {
        serviceId: service.id,
        employeeId: selectedEmployee,
        startTime: startTime,
        customerContact: {
          name: customerName,
          phone: customerPhone,
          email: customerEmail || undefined,
        },
      };

      await createReservation(merchantId, reservationData);
      setSuccess(true);

      // Navigate back after success
      setTimeout(() => {
        navigate(`/user/business/${business?.id || merchantId}`, { state: { business } });
      }, 2000);
    } catch (err) {
      console.error("Booking failed:", err);
      setError(err.response?.data?.message || "Failed to create reservation. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCartClick = () => {
    navigate("/user/payment");
  };

  // Get min date (today)
  const today = new Date().toISOString().split("T")[0];

  const canBook = selectedDate && selectedTime && selectedEmployee && customerName && customerPhone;

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Top Bar */}
      <AppBar
        position="static"
        color="default"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: "divider", px: 10 }}
      >
        <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
          <Typography
            variant="h6"
            sx={{ fontWeight: "bold", cursor: "pointer" }}
            onClick={() => navigate("/user/home")}
          >
            LOGO
          </Typography>

          <Box sx={{ width: "40%", display: "flex", alignItems: "center" }}>
            <TextField
              fullWidth
              placeholder="Search..."
              size="small"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleKeyDown}
              InputProps={{
                startAdornment: <SearchIcon sx={{ mr: 1, color: "text.secondary" }} />,
              }}
            />
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <AvatarWithMenu />
            <IconButton onClick={handleCartClick}>
              <ShoppingCartIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <Divider />

      {/* Success Snackbar */}
      <Snackbar open={success} autoHideDuration={2000}>
        <Alert severity="success" sx={{ width: "100%" }}>
          Reservation created successfully! You will receive an SMS confirmation.
        </Alert>
      </Snackbar>

      {/* Split Pane */}
      <Box sx={{ display: "flex", gap: 6, px: 12, py: 6 }}>
        {/* Left Pane - Service Info */}
        <Box sx={{ flex: 7 }}>
          <Typography variant="h5" sx={{ fontWeight: "bold", mb: 3 }}>
            Booking Information
          </Typography>

          <Box sx={{ display: "grid", gridTemplateColumns: "3fr 1fr 1fr", fontWeight: "bold", mb: 1 }}>
            <Typography>Service</Typography>
            <Typography>QTY</Typography>
            <Typography>Price</Typography>
          </Box>
          <Divider sx={{ mb: 3 }} />

          <Box sx={{ display: "grid", gridTemplateColumns: "3fr 1fr 1fr", alignItems: "center", gap: 2, mb: 4 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <Box sx={{ width: 80, height: 80, backgroundColor: "#e0e0e0", borderRadius: 2 }} />
              <Box>
                <Typography sx={{ fontWeight: "bold" }}>{service.name}</Typography>
                <Typography variant="body2" sx={{ color: "text.secondary" }}>{service.description}</Typography>
              </Box>
            </Box>

            <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 1 }}>
              <IconButton onClick={() => handleQtyChange(-1)}><ArrowLeftIcon /></IconButton>
              <Typography>{qty}</Typography>
              <IconButton onClick={() => handleQtyChange(1)}><ArrowRightIcon /></IconButton>
            </Box>

            <Typography sx={{ fontWeight: "bold" }}>${(service.price * qty).toFixed(2)}</Typography>
          </Box>

          {/* Customer Contact Form */}
          <Typography variant="h6" sx={{ fontWeight: "bold", mb: 2 }}>
            Your Contact Information
          </Typography>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2, maxWidth: 400 }}>
            <TextField
              label="Name"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              fullWidth
            />
            <TextField
              label="Phone Number"
              required
              placeholder="+1234567890"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              fullWidth
              helperText="Include country code (e.g., +1 for US)"
            />
            <TextField
              label="Email (optional)"
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              fullWidth
            />
          </Box>
        </Box>

        {/* Separator */}
        <Box sx={{ width: 2, backgroundColor: "black", borderRadius: 1, mx: 1, my: 2 }} />

        {/* Right Pane - Date/Time Selection */}
        <Box sx={{ flex: 3 }}>
          <Box sx={{ backgroundColor: "#e9e8e8ff", borderRadius: 3, p: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: "bold", mb: 2 }}>
              Select Appointment
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            {/* Employee Selection */}
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel>Select Staff</InputLabel>
              <Select
                value={selectedEmployee}
                label="Select Staff"
                onChange={(e) => setSelectedEmployee(e.target.value)}
              >
                {employees.map((emp) => (
                  <MenuItem key={emp.id} value={emp.id}>
                    {emp.name || emp.email}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Date Picker */}
            <TextField
              label="Select Date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              inputProps={{ min: today }}
              fullWidth
              sx={{ mb: 2 }}
            />

            {/* Time Selection */}
            <FormControl fullWidth sx={{ mb: 3 }}>
              <InputLabel>Select Time</InputLabel>
              <Select
                value={selectedTime}
                label="Select Time"
                onChange={(e) => setSelectedTime(e.target.value)}
              >
                {timeSlots.map((time) => (
                  <MenuItem key={time} value={time}>
                    {time}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Button
              variant="contained"
              sx={{
                width: "100%",
                borderRadius: 2,
                backgroundColor: canBook ? "#1976d2" : "#b0b0b0",
                "&:hover": { backgroundColor: canBook ? "#1565c0" : "#b0b0b0" },
              }}
              disabled={!canBook || loading}
              onClick={handleBook}
            >
              {loading ? <CircularProgress size={24} color="inherit" /> : "Book Now"}
            </Button>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
