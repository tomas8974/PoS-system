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
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SpaIcon from "@mui/icons-material/Spa";
import WarningIcon from "@mui/icons-material/Warning";
import InventoryIcon from "@mui/icons-material/Inventory";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import EmployeeLayout from "../../components/layout/EmployeeLayout";
import { fetchServices, fetchProducts } from "../../api/catalogApi";
import { fetchStockByMerchant, restockProduct } from "../../api/inventoryApi";
import { createReservation } from "../../api/reservationApi";
import { createOrder } from "../../api/orderApi";
import { fetchUsersByMerchant } from "../../api/userApi";
import { formatApiError } from "../../utils/errorUtils";

export default function NewBooking() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const merchantId = user?.merchantId;
  const employeeType = user?.employeeType;
  const userRole = user?.role;
  const isFoodService = employeeType === "FOOD_SERVICE";
  const isBeautySpa = employeeType === "BEAUTY_SPA";
  const isManagerOrAdmin = userRole === "ADMIN" || userRole === "MANAGER";

  // Available items (products AND services combined)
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

  // Restock dialog state
  const [restockDialogOpen, setRestockDialogOpen] = useState(false);
  const [restockItem, setRestockItem] = useState(null);
  const [restockQuantity, setRestockQuantity] = useState(10);
  const [restocking, setRestocking] = useState(false);

  // Fetch available items (both products and services)
  useEffect(() => {
    const loadItems = async () => {
      if (!merchantId) return;

      try {
        setLoadingItems(true);
        let combinedItems = [];

        // Fetch products with stock info
        const [products, services, stockData] = await Promise.all([
          fetchProducts(merchantId),
          fetchServices(merchantId),
          fetchStockByMerchant(merchantId).catch(() => []) // Gracefully handle if no stock
        ]);

        // Map products with stock info
        const productItems = products.map(p => {
          const stockItem = stockData.find(s => s.productId === p.id);
          return {
            id: p.id,
            name: p.name,
            description: p.description || "",
            price: p.basePrice ? (p.basePrice / 100) : 0,
            isService: false,
            stockLevel: stockItem?.quantityOnHand || 0,
            availableStock: stockItem?.availableQuantity || stockItem?.quantityOnHand || 0,
            hasStock: !!stockItem,
          };
        });

        // Map services
        const serviceItems = services.map(s => ({
          id: s.id,
          name: s.name,
          description: s.description || "",
          price: s.basePrice ? (s.basePrice / 100) : 0,
          duration: s.durationMinutes,
          isService: true,
        }));

        combinedItems = [...productItems, ...serviceItems];
        setAvailableItems(combinedItems);
      } catch (err) {
        console.error("Failed to fetch items:", err);
        setError(formatApiError(err, "Unable to load items. Please refresh the page."));
      } finally {
        setLoadingItems(false);
      }
    };

    loadItems();
  }, [merchantId]);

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
          const currentUserFallback = {
            id: user?.id,
            name: user?.fullName || user?.email || "Current User",
            email: user?.email,
          };
          setEmployees([currentUserFallback]);
          setSelectedEmployee(user?.id);
        } else {
          setEmployees(employeeList);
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

      if (newValue.isService) {
        // Services: always quantity 1, no duplicates
        if (!alreadyAdded) {
          setSelectedItems([...selectedItems, { ...newValue, quantity: 1 }]);
        }
      } else {
        // Products: allow quantity adjustment
        if (alreadyAdded) {
          handleQuantityChange(newValue.id, 1);
        } else {
          setSelectedItems([...selectedItems, { ...newValue, quantity: 1 }]);
        }
      }
    }
  };

  // Remove item from selection
  const handleRemoveItem = (itemId) => {
    setSelectedItems(selectedItems.filter(item => item.id !== itemId));
  };

  // Update quantity (only for products)
  const handleQuantityChange = (itemId, delta) => {
    setSelectedItems(selectedItems.map(item => {
      if (item.id === itemId && !item.isService) {
        const newQty = Math.max(1, item.quantity + delta);
        // Don't exceed available stock for products with stock tracking
        if (item.hasStock && newQty > item.availableStock) {
          return item;
        }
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

  // Open restock dialog
  const handleOpenRestockDialog = (item) => {
    setRestockItem(item);
    setRestockQuantity(10);
    setRestockDialogOpen(true);
  };

  // Handle restock
  const handleRestock = async () => {
    if (!restockItem || restockQuantity <= 0) return;

    setRestocking(true);
    try {
      await restockProduct(restockItem.id, restockQuantity);

      // Update local stock data
      setAvailableItems(items => items.map(item => {
        if (item.id === restockItem.id) {
          return {
            ...item,
            stockLevel: item.stockLevel + restockQuantity,
            availableStock: item.availableStock + restockQuantity,
          };
        }
        return item;
      }));

      // Also update selected items if the product is selected
      setSelectedItems(items => items.map(item => {
        if (item.id === restockItem.id) {
          return {
            ...item,
            stockLevel: item.stockLevel + restockQuantity,
            availableStock: item.availableStock + restockQuantity,
          };
        }
        return item;
      }));

      setRestockDialogOpen(false);
    } catch (err) {
      console.error("Failed to restock:", err);
      setError(formatApiError(err, "Unable to restock product. Please try again."));
    } finally {
      setRestocking(false);
    }
  };

  // Submit booking
  const handleSubmit = async () => {
    // Validation
    if (selectedItems.length === 0) {
      setError("Please add at least one item");
      return;
    }

    // Check if we have services selected (for BEAUTY_SPA reservation)
    const hasServices = selectedItems.some(item => item.isService);
    const hasProducts = selectedItems.some(item => !item.isService);

    if (!selectedDate || !selectedTime) {
      setError("Please select a date and time");
      return;
    }

    if (hasServices && !selectedEmployee) {
      setError("Please select a staff member for service appointments");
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

      // If we have services, create a reservation (BEAUTY_SPA flow)
      if (hasServices && isBeautySpa) {
        const primaryService = selectedItems.find(item => item.isService);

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
      }

      // If we have products, create an order (FOOD_SERVICE flow or mixed)
      if (hasProducts) {
        const userId = user?.id || selectedEmployee;

        // Build items array for the order (products only)
        const orderItems = selectedItems
          .filter(item => !item.isService)
          .map(item => ({
            productId: item.id,
            quantity: item.quantity,
          }));

        const orderData = {
          items: orderItems,
          notes: `Scheduled for ${selectedDate} at ${selectedTime}. Customer: ${customerName}, Phone: ${customerPhone}${customerEmail ? ', Email: ' + customerEmail : ''}`,
        };

        await createOrder(merchantId, userId, orderData);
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
  const hasServices = selectedItems.some(item => item.isService);
  const canSubmit = selectedItems.length > 0 && selectedDate && selectedTime &&
                    (!hasServices || selectedEmployee) && customerName && customerPhone && !loading;

  // Get stock status color
  const getStockColor = (stockLevel) => {
    if (stockLevel <= 0) return "error";
    if (stockLevel < 10) return "warning";
    return "success";
  };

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
                Select Items
              </Typography>

              {/* Searchable dropdown with combined products and services */}
              <Autocomplete
                options={availableItems}
                getOptionLabel={(option) => option.name}
                loading={loadingItems}
                onChange={handleAddItem}
                groupBy={(option) => option.isService ? "Services" : "Products"}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Search products or services..."
                    placeholder="Type to search"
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
                    <Box sx={{ display: "flex", alignItems: "center", width: "100%", gap: 1 }}>
                      {/* Icon based on type */}
                      {option.isService ? (
                        <SpaIcon sx={{ color: "#e91e63", mr: 1 }} />
                      ) : (
                        <ShoppingCartIcon sx={{ color: "#ff9800", mr: 1 }} />
                      )}

                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body1" sx={{ fontWeight: 500 }}>
                          {option.name} - ${option.price.toFixed(2)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ fontSize: "0.85rem" }}>
                          {option.description}
                        </Typography>
                      </Box>

                      {/* Badge: duration for services, stock for products */}
                      {option.isService ? (
                        <Chip
                          label={`${option.duration} min`}
                          size="small"
                          color="info"
                          variant="outlined"
                        />
                      ) : option.hasStock ? (
                        <Chip
                          label={`Stock: ${option.availableStock}`}
                          size="small"
                          color={getStockColor(option.availableStock)}
                          variant="outlined"
                        />
                      ) : null}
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
                        border: item.isService ? "1px solid #fce4ec" : "1px solid #fff3e0",
                        borderRadius: 2,
                        backgroundColor: item.isService ? "#fce4ec20" : "#fff3e020",
                      }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", flex: 1, gap: 1 }}>
                        {item.isService ? (
                          <SpaIcon sx={{ color: "#e91e63" }} />
                        ) : (
                          <ShoppingCartIcon sx={{ color: "#ff9800" }} />
                        )}
                        <Box>
                          <Typography variant="body1" sx={{ fontWeight: 600 }}>
                            {item.name}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            ${item.price.toFixed(2)} each
                            {item.isService && item.duration && ` | ${item.duration} min`}
                            {!item.isService && item.hasStock && (
                              <span style={{ marginLeft: 8 }}>
                                | Stock: {item.availableStock}
                              </span>
                            )}
                          </Typography>
                        </Box>
                      </Box>

                      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        {/* Quantity controls - only for products */}
                        {!item.isService ? (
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
                              disabled={item.hasStock && item.quantity >= item.availableStock}
                            >
                              <AddIcon />
                            </IconButton>

                            {/* Low stock warning + restock button for managers */}
                            {item.hasStock && item.availableStock < 10 && (
                              <>
                                <WarningIcon sx={{ color: "warning.main", ml: 1 }} />
                                {isManagerOrAdmin && (
                                  <IconButton
                                    size="small"
                                    color="primary"
                                    onClick={() => handleOpenRestockDialog(item)}
                                    title="Restock this product"
                                  >
                                    <InventoryIcon />
                                  </IconButton>
                                )}
                              </>
                            )}
                          </Box>
                        ) : (
                          // Services: show duration chip instead of quantity
                          <Chip
                            label={`${item.duration} min`}
                            size="small"
                            color="info"
                          />
                        )}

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
                {hasServices ? "Appointment Details" : "Order Details"}
              </Typography>

              {/* Employee Selection - Only when services are selected */}
              {hasServices && (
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
                  `Create ${hasServices ? "Booking" : "Order"}`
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

      {/* Restock Dialog */}
      <Dialog open={restockDialogOpen} onClose={() => setRestockDialogOpen(false)}>
        <DialogTitle>
          Restock {restockItem?.name}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Current stock: {restockItem?.stockLevel || 0}
          </Typography>
          <TextField
            label="Quantity to add"
            type="number"
            value={restockQuantity}
            onChange={(e) => setRestockQuantity(Math.max(1, parseInt(e.target.value) || 1))}
            fullWidth
            inputProps={{ min: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRestockDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleRestock}
            variant="contained"
            disabled={restocking}
          >
            {restocking ? <CircularProgress size={20} /> : "Restock"}
          </Button>
        </DialogActions>
      </Dialog>
    </EmployeeLayout>
  );
}
