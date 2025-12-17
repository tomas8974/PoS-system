import {
  Box,
  Typography,
  Divider,
  Button,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Alert,
  CircularProgress,
  Snackbar,
  TextField,
  IconButton,
  Autocomplete,
  Paper,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import EmployeeLayout from "../../components/layout/EmployeeLayout";
import { fetchServices, fetchProducts } from "../../api/catalogApi";
import { createReservation } from "../../api/reservationApi";
import { createOrder } from "../../api/orderApi";
import { fetchUsersByMerchant } from "../../api/userApi";
import { formatApiError } from "../../utils/errorUtils";

export default function NewBooking() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const merchantId = user?.merchantId;
  const employeeType = user?.employeeType;
  const isFoodService = employeeType === "FOOD_SERVICE";
  const isBeautySpa = employeeType === "BEAUTY_SPA";

  // Available items (products or services)
  const [availableItems, setAvailableItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(true);

  // Selected items with quantities
  const [selectedItems, setSelectedItems] = useState([]);

  // Appointment details
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [employees, setEmployees] = useState([]);

  // Customer contact
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");

  // UI state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Fetch available items (services or products)
  useEffect(() => {
    const loadItems = async () => {
      if (!merchantId) return;
      
      try {
        setLoadingItems(true);
        let items = [];

        if (isBeautySpa) {
          // Fetch services for beauty spa
          const services = await fetchServices(merchantId);
          items = services.map(s => ({
            id: s.id,
            name: s.name,
            description: s.description || "",
            price: s.basePrice ? (s.basePrice / 100) : 0,
            duration: s.durationMinutes,
            type: "service",
          }));
        } else if (isFoodService) {
          // Fetch products for food service
          const products = await fetchProducts(merchantId);
          items = products.map(p => ({
            id: p.id,
            name: p.name,
            description: p.description || "",
            price: p.basePrice ? (p.basePrice / 100) : 0,
            type: "product",
          }));
        }

        setAvailableItems(items);
      } catch (err) {
        console.error("Failed to fetch items:", err);
        const itemType = isBeautySpa ? "services" : "products";
        setError(formatApiError(err, `Unable to load ${itemType}. Please refresh the page.`));
      } finally {
        setLoadingItems(false);
      }
    };

    loadItems();
  }, [merchantId, employeeType, isBeautySpa, isFoodService]);

  // Fetch employees - for BEAUTY_SPA only. For FOOD_SERVICE, use logged-in user.
  useEffect(() => {
    if (!merchantId || !employeeType) return;

    // For FOOD_SERVICE orders, the logged-in employee processes the order
    if (isFoodService) {
      setSelectedEmployee(user?.id);
      return;
    }

    // For BEAUTY_SPA, fetch employees for staff selection
    fetchUsersByMerchant(merchantId)
      .then((users) => {
        // Filter employees:
        // 1. Same merchantId (already filtered by backend, but double-check)
        // 2. Same employeeType as current user
        // 3. Has a role that can perform bookings (EMPLOYEE, MANAGER, or ADMIN)
        const employeeList = users
          .filter((u) => {
            const userMerchantId = u.merchantId || u.merchant_id;
            const userEmployeeType = u.employeeType || u.employee_type;
            const isValidRole = u.role === "EMPLOYEE";

            return userMerchantId === merchantId &&
                   userEmployeeType === employeeType &&
                   isValidRole;
          })
          .map((u) => ({
            id: u.id,
            name: u.fullName || u.full_name || u.email,
            email: u.email,
            role: u.role,
          }));

        if (employeeList.length === 0) {
          // Fallback: add current user if no employees found
          const currentUserFallback = {
            id: user?.id,
            name: user?.fullName || user?.email || "Current User",
            email: user?.email,
          };
          setEmployees([currentUserFallback]);
          setSelectedEmployee(user?.id);
        } else {
          setEmployees(employeeList);
          // Auto-select current user if they're in the list
          const currentUserInList = employeeList.find(e => e.id === user?.id);
          if (currentUserInList) {
            setSelectedEmployee(currentUserInList.id);
          } else {
            setSelectedEmployee(employeeList[0].id);
          }
        }
      })
      .catch((err) => {
        console.error("Failed to fetch employees:", err);
        // Fallback: use current user
        const currentUserFallback = {
          id: user?.id,
          name: user?.fullName || user?.email || "Current User",
          email: user?.email,
        };
        setEmployees([currentUserFallback]);
        setSelectedEmployee(user?.id);
      });
  }, [merchantId, employeeType, isFoodService, user?.id, user?.fullName, user?.email]);

  // Time slots
  const timeSlots = [
    "08:00", "08:30", "09:00", "09:30", "10:00", "10:30",
    "11:00", "11:30", "12:00", "12:30", "13:00", "13:30",
    "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
    "17:00", "17:30", "18:00", "18:30", "19:00", "19:30",
  ];

  // Add item to selection
  const handleAddItem = (event, newValue) => {
    if (newValue) {
      const alreadyAdded = selectedItems.find(item => item.id === newValue.id);
      if (!alreadyAdded) {
        setSelectedItems([...selectedItems, { ...newValue, quantity: 1 }]);
      }
    }
  };

  // Remove item from selection
  const handleRemoveItem = (itemId) => {
    setSelectedItems(selectedItems.filter(item => item.id !== itemId));
  };

  // Update quantity
  const handleQuantityChange = (itemId, delta) => {
    setSelectedItems(selectedItems.map(item => {
      if (item.id === itemId) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  // Calculate total
  const calculateTotal = () => {
    return selectedItems.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);
  };

  // Submit booking
  const handleSubmit = async () => {
    // Validation
    if (selectedItems.length === 0) {
      setError("Please add at least one item");
      return;
    }

    if (!selectedDate || !selectedTime || !selectedEmployee) {
      setError("Please select a date, time, and employee");
      return;
    }

    if (!customerName || !customerPhone) {
      setError("Please enter customer name and phone number");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const startTime = `${selectedDate}T${selectedTime}:00`;

      if (isBeautySpa) {
        // Beauty Spa: Create Reservation for services
        const primaryService = selectedItems[0];
        
        const reservationData = {
          serviceId: primaryService.id,
          employeeId: selectedEmployee,
          startTime: startTime,
          customerContact: {
            name: customerName,
            phone: customerPhone,
            email: customerEmail || undefined,
          },
        };

        await createReservation(merchantId, reservationData);
      } else if (isFoodService) {
        // Food Service: Create Order with products
        const userId = user?.id || selectedEmployee;

        // Build items array for the order
        const orderItems = selectedItems.map(item => ({
          productId: item.id,
          quantity: item.quantity,
        }));

        const orderData = {
          items: orderItems,
          notes: `Scheduled for ${selectedDate} at ${selectedTime}. Customer: ${customerName}, Phone: ${customerPhone}${customerEmail ? ', Email: ' + customerEmail : ''}`,
        };

        // Create the order with items
        const createdOrder = await createOrder(merchantId, userId, orderData);
      }

      setSuccess(true);

      // Navigate back to dashboard after success
      setTimeout(() => {
        navigate("/employee/dashboard");
      }, 2000);
    } catch (err) {
      console.error("Booking failed:", err);
      const entityType = isBeautySpa ? "booking" : "order";
      setError(formatApiError(err, `Unable to create ${entityType}. Please verify all fields and try again.`));
    } finally {
      setLoading(false);
    }
  };

  const today = new Date().toISOString().split("T")[0];
  const canSubmit = selectedItems.length > 0 && selectedDate && selectedTime && 
                    selectedEmployee && customerName && customerPhone && !loading;

  return (
    <EmployeeLayout>
      <Box sx={{ px: 4, pb: 6 }}>
        <Typography variant="h4" sx={{ fontWeight: "bold", mb: 4 }}>
          {isBeautySpa ? "New Booking" : "New Order"}
        </Typography>

        {/* Success Snackbar */}
        <Snackbar open={success} autoHideDuration={2000}>
          <Alert severity="success" sx={{ width: "100%" }}>
            {isBeautySpa ? "Booking" : "Order"} created successfully!
          </Alert>
        </Snackbar>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* Two-column layout */}
        <Box sx={{ display: "flex", ml: 12, gap: 4 }}>
          {/* Left Panel - Items Selection */}
          <Box sx={{ flex: 7 }}>
            <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: "bold", mb: 2 }}>
                {isBeautySpa ? "Select Services" : "Select Items"}
              </Typography>

              {/* Searchable dropdown */}
              <Autocomplete
                options={availableItems}
                getOptionLabel={(option) => option.name}
                loading={loadingItems}
                onChange={handleAddItem}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label={isBeautySpa ? "Search services..." : "Search products..."}
                    placeholder={isBeautySpa ? "Type to search services" : "Type to search products"}
                    InputProps={{
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {loadingItems ? <CircularProgress size={20} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      ),
                    }}
                  />
                )}
                renderOption={(props, option) => (
                  <li {...props}>
                    <Box sx={{ width: "100%" }}>
                      <Typography variant="body1" sx={{ fontWeight: 500 }}>
                        {option.name} - ${option.price.toFixed(2)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ fontSize: "0.85rem" }}>
                        {option.description}
                        {option.duration && ` • ${option.duration} min`}
                      </Typography>
                    </Box>
                  </li>
                )}
              />

              {/* Selected Items List */}
              {selectedItems.length > 0 && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: "bold", mb: 2 }}>
                    Selected Items
                  </Typography>
                  <Divider sx={{ mb: 2 }} />

                  {selectedItems.map((item) => (
                    <Box
                      key={item.id}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        p: 2,
                        mb: 2,
                        border: "1px solid #e0e0e0",
                        borderRadius: 2,
                        backgroundColor: "#fafafa",
                      }}
                    >
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body1" sx={{ fontWeight: 600 }}>
                          {item.name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          ${item.price.toFixed(2)} each
                          {item.duration && ` • ${item.duration} min`}
                        </Typography>
                      </Box>

                      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        {/* Quantity controls */}
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <IconButton
                            size="small"
                            onClick={() => handleQuantityChange(item.id, -1)}
                            disabled={item.quantity <= 1}
                          >
                            <RemoveIcon />
                          </IconButton>
                          <Typography sx={{ minWidth: 30, textAlign: "center", fontWeight: 600 }}>
                            {item.quantity}
                          </Typography>
                          <IconButton
                            size="small"
                            onClick={() => handleQuantityChange(item.id, 1)}
                          >
                            <AddIcon />
                          </IconButton>
                        </Box>

                        {/* Line total */}
                        <Typography sx={{ minWidth: 80, textAlign: "right", fontWeight: 600 }}>
                          ${(item.price * item.quantity).toFixed(2)}
                        </Typography>

                        {/* Remove button */}
                        <IconButton
                          color="error"
                          onClick={() => handleRemoveItem(item.id)}
                          size="small"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Box>
                    </Box>
                  ))}

                  <Divider sx={{ my: 2 }} />
                  <Box sx={{ display: "flex", justifyContent: "flex-end", alignItems: "center" }}>
                    <Typography variant="h6" sx={{ fontWeight: "bold" }}>
                      Total: ${calculateTotal().toFixed(2)}
                    </Typography>
                  </Box>
                </Box>
              )}
            </Paper>

            {/* Customer Contact Form */}
            <Paper elevation={2} sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: "bold", mb: 2 }}>
                Customer Information
              </Typography>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <TextField
                  label="Customer Name"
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
            </Paper>
          </Box>

          {/* Right Panel - Appointment Details */}
          <Box sx={{ flex: 3 }}>
            <Paper elevation={2} sx={{ p: 3, position: "sticky", top: 20 }}>
              <Typography variant="h6" sx={{ fontWeight: "bold", mb: 2 }}>
                {isBeautySpa ? "Appointment Details" : "Order Details"}
              </Typography>

              {/* Employee Selection - Only for Beauty Spa reservations */}
              {isBeautySpa && (
                <FormControl fullWidth sx={{ mb: 2 }}>
                  <InputLabel>Assign to Staff</InputLabel>
                  <Select
                    value={selectedEmployee}
                    label="Assign to Staff"
                    onChange={(e) => setSelectedEmployee(e.target.value)}
                  >
                    {employees.map((emp) => (
                      <MenuItem key={emp.id} value={emp.id}>
                        {emp.name || emp.email}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}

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

              <Divider sx={{ mb: 2 }} />

              {/* Submit Button */}
              <Button
                variant="contained"
                fullWidth
                size="large"
                disabled={!canSubmit}
                onClick={handleSubmit}
                sx={{
                  py: 1.5,
                  fontWeight: "bold",
                  fontSize: "1rem",
                }}
              >
                {loading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  `Create ${isBeautySpa ? "Booking" : "Order"}`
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
      </Box>
    </EmployeeLayout>
  );
}