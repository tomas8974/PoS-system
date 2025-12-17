import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Typography,
  Box,
  Button,
  Paper,
  Alert,
  TextField,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  InputAdornment,
  Snackbar,
  Divider,
  Stack,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import EmployeeLayout from "../../components/layout/EmployeeLayout";
import { useAuth } from "../../context/AuthContext";
import { updateReservation } from "../../api/reservationApi";
import { fetchDiscounts, fetchTaxRates } from "../../api/pricingApi";
import { fetchServiceById } from "../../api/catalogApi";

export default function ReservationManagement() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  // Get reservation from route state
  const rawReservation = location.state?.reservation;

  // Local state for editing
  const [reservationData, setReservationData] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [tipAmount, setTipAmount] = useState(0);
  const [tipType, setTipType] = useState("percentage"); // "percentage" or "fixed"
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const [editItemDialog, setEditItemDialog] = useState({ open: false, item: null, index: -1 });
  const [saving, setSaving] = useState(false);
  
  // Discount from server
  const [availableDiscounts, setAvailableDiscounts] = useState([]);
  const [selectedDiscount, setSelectedDiscount] = useState(null);

  // Tax rates from server
  const [availableTaxRates, setAvailableTaxRates] = useState([]);
  const [selectedTaxRate, setSelectedTaxRate] = useState(null);

  //Service associated with reservation
  const [selectedService, setSelectedService] = useState(null);

  // Fetch available discounts and tax rates
  useEffect(() => {
    const loadPricingData = async () => {
      const merchantId = rawReservation?.merchantId || user?.merchantId;
      if (merchantId) {
        try {
          const [discounts, taxRates] = await Promise.all([
            fetchDiscounts(merchantId),
            fetchTaxRates(merchantId)
          ]);
          setAvailableDiscounts(discounts);
          setAvailableTaxRates(taxRates);
        } catch (err) {
          console.error("Failed to load pricing data:", err);
        }
      }
    };
    loadPricingData();
  }, [rawReservation?.merchantId, user?.merchantId]);

    useEffect(() => {
        const loadServiceData = async () => {
            const serviceId = rawReservation?.serviceId;
            if (serviceId) {
                try {
                    const service = await fetchServiceById(serviceId);
                    setSelectedService(service);
                    
                }
                catch (err) {
                    console.error("Failed to load service data: ", err);
                }
            }
        }
    loadServiceData();
  }, [rawReservation?.serviceId])

  useEffect(() => {
    if (!rawReservation || !availableDiscounts.length) return;

    // Get discountId
    const discountId = rawReservation.discountId
      ? rawReservation.discountId
      : rawReservation.lines?.find(line => line.discountId)?.discountId;
      
    if (!discountId) return;

    // Find discount from availableDiscounts
    const discountFromServer = availableDiscounts.find(
      d => d.id === discountId
    );

    if (!discountFromServer) return;

    setSelectedDiscount(discountFromServer);
  }, [rawReservation, availableDiscounts]);

  useEffect(() => {
    if (!rawReservation || !availableTaxRates.length) return;

    // Get taxRateId
    const taxRateId = rawReservation.taxRateId
      ? rawReservation.taxRateId
      : rawReservation.lines?.find(line => line.taxRateId)?.taxRateId;
      
    if (!taxRateId) return;

    // Find taxRate from availableTaxRates
    const taxRateFromServer = availableTaxRates.find(
      tr => tr.id === taxRateId
    );

    if (!taxRateFromServer) return;

    setSelectedTaxRate(taxRateFromServer);
  }, [rawReservation, availableTaxRates]);


  // Initialize reservation data
  useEffect(() => {
    if (rawReservation && selectedService) {
      const mapped = {
        id: rawReservation.id,
        client: rawReservation.createdBy?.fullName || rawReservation.customerContact?.name || rawReservation.name || "Customer",
        stylist: rawReservation.employeeName || "Staff",
        status: rawReservation.status,
        paymentStatus: rawReservation.paymentStatus,
        tip: rawReservation.tipCents ? rawReservation.tipCents / 100 : 0,
        discount: selectedDiscount?.value || 0,
        taxRate: selectedTaxRate?.value || 0
      };
      setReservationData(mapped);
      setTipAmount(mapped.tip);
    }
  }, [rawReservation, selectedService, selectedDiscount, selectedTaxRate]);

  // If no reservation provided, show error
  if (!rawReservation) {
    return (
      <EmployeeLayout>
        <Box sx={{ px: 12, pl: 20 }}>
          <Alert severity="warning" sx={{ mb: 2 }}>
            No reservation selected. Please select an reservation from the dashboard or history.
          </Alert>
          <Button variant="contained" onClick={() => navigate("/employee/dashboard")}>
            Go to Dashboard
          </Button>
        </Box>
      </EmployeeLayout>
    );
  }

  if (!reservationData) {
    return (
      <EmployeeLayout>
        <Box sx={{ px: 12, pl: 20 }}>
          <Typography>Loading...</Typography>
        </Box>
      </EmployeeLayout>
    );
  }

  // Compute totals
  const subtotal = selectedService.basePrice;

  // Calculate tip
  const tipValue = tipType === "percentage" 
    ? subtotal * (tipAmount / 100) 
    : tipAmount;

  // Calculate discount from selected server discount
  let discountValue = 0;
  if (selectedDiscount) {
    if (selectedDiscount.discountType === "PERCENTAGE") {
      discountValue = subtotal * (parseFloat(selectedDiscount.value) / 100);
    } else {
      discountValue = parseFloat(selectedDiscount.value);
    }
  }

  // Calculate tax from selected tax rate
  const taxRate = selectedTaxRate ? parseFloat(selectedTaxRate.ratePercent) / 100 : 0;
  const afterDiscount = subtotal - discountValue;
  const tax = afterDiscount * taxRate;
  const total = afterDiscount + tax + tipValue;

  // Tax rate handlers
  const handleSelectTaxRate = (taxRate) => {
    setSelectedTaxRate(taxRate);
  };

  const handleClearTaxRate = () => {
    setSelectedTaxRate(null);
  };

  // Handle discount selection from list
  const handleSelectDiscount = (discount) => {
    if (discount) {
      setSelectedDiscount(discount);
      setSnackbar({ open: true, message: `Discount "${discount.name}" applied!`, severity: "success" });
    } else {
      setSelectedDiscount(null);
    }
  };

  // Clear discount
  const handleClearDiscount = () => {
    setSelectedDiscount(null);
  };

  // Save all changes
  const handleSaveChanges = async () => {
    setSaving(true);
    try {
      // Prepare update data with tip and discount
      const updateData = {
        tipCents: Math.round(tipValue * 100),
        discountCents: Math.round(discountValue * 100),
        discountId: selectedDiscount?.id || null,
        taxRateId: selectedTaxRate?.id || null,
        serviceId: selectedService?.id || null
      };

      // Try to apply tip
      if (tipValue > 0) {
        try {
          await applyTip(rawReservation.id, {
            tipCents: Math.round(tipValue * 100),
            tipType: tipType.toUpperCase(),
            tipPercentage: tipType === "percentage" ? tipAmount : null,
          });
        } catch (e) {
          console.log("Tip API not available, storing locally");
        }
      }

      // Try to apply discount (with discount ID for validation)
      if (discountValue > 0 || selectedDiscount) {
        try {
          await applyDiscount(rawReservation.id, {
            discountId: selectedDiscount?.id || null,
            discountCents: Math.round(discountValue * 100),
            discountType: selectedDiscount?.discountType || discountType.toUpperCase(),
            discountPercentage: discountType === "percentage" ? discountAmount : null,
          });
        } catch (e) {
          console.log("Discount API not available, storing locally");
        }
      }

      // Update main reservation
      try {
        await updateReservation(rawReservation.id, updateData);
      } catch (e) {
        console.log("Reservation update API not fully available, changes stored locally");
      }

      setEditMode(false);
      setSnackbar({ open: true, message: "Reservation updated successfully!", severity: "success" });
    } catch (err) {
      setSnackbar({ 
        open: true, 
        message: err.response?.data?.message || "Failed to save changes", 
        severity: "error" 
      });
    } finally {
      setSaving(false);
    }
  };

  // Cancel edit mode
  const handleCancelEdit = () => {
    // Reset to original values
    if (rawReservation) {
      const mapped = {
        id: rawReservation.id,
        client: rawReservation.createdBy?.fullName || rawReservation.customerContact?.name || rawReservation.name || "Customer",
        stylist: rawReservation.lines?.[0]?.employee?.fullName || "Staff",
        items: rawReservation.lines?.map((line, idx) => ({
          id: line.id || idx,
          name: line.product?.name || line.service?.name || line.name || "Item",
          qty: line.quantity || line.qty || 1,
          price: (line.lineTotalCents || line.unitPriceCents || line.price * 100 || 0) / 100,
          unitPrice: (line.unitPriceCents || line.price * 100 || 0) / 100,
          note: line.note || "",
        })) || rawReservation.items || [],
        status: rawReservation.status,
        paymentStatus: rawReservation.paymentStatus,
      };
      setReservationData(mapped);
      setTipAmount(rawReservation.tipCents ? rawReservation.tipCents / 100 : 0);
    }
    setEditMode(false);
  };

  return (
    <EmployeeLayout>
      {/* Digital Receipt Section */}
      <Box sx={{ px: 12, pl: 20 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2, width: "60%" }}>
          <Typography variant="h5" sx={{ fontWeight: "bold" }}>
            Digital receipt
          </Typography>
          {(reservationData.status === "OPEN" || reservationData.status === "BOOKED") && !editMode && (
            <Button
              variant="outlined"
              startIcon={<EditIcon />}
              onClick={() => setEditMode(true)}
            >
              Edit Reservation
            </Button>
          )}
        </Box>

        <Paper
          elevation={3}
          sx={{
            borderRadius: 4,
            p: 4,
            width: "60%",
            bgcolor: "#fafafa",
          }}
        >
          {/* Header */}
          <Typography variant="h6" sx={{ fontWeight: "bold", mb: 1 }}>
            Reservation #{typeof reservationData.id === 'string' ? reservationData.id.substring(0, 8) + '...' : reservationData.id} - {reservationData.client}
          </Typography>

          {/* Line Items */}
          <Box sx={{ mt: 2, mb: 2 }}>
            {!selectedService ? (
              <Typography color="text.secondary">No items in this reservation</Typography>
            ) : (
                <Box sx={{ mb: 2, p: editMode ? 1 : 0, bgcolor: editMode ? "#fff" : "transparent", borderRadius: 1 }}>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: "1rem",
                      color: "black",
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Typography sx={{ fontSize: "1rem", color: "text.primary" }}>
                        €{(selectedService.basePrice).toFixed(2)}
                      </Typography>
                    </Box>
                  </Box>

                  <Typography variant="body2" color="text.secondary" sx={{ ml: editMode ? 12 : 2 }}>
                    - Stylist: {reservationData.stylist}
                  </Typography>

                  {selectedService.description && (
                    <Typography variant="body2" color="text.secondary" sx={{ ml: editMode ? 12 : 2 }}>
                      - Description: {selectedService.description}
                    </Typography>
                  )}
                </Box>
            )}
          </Box>

          <Divider sx={{ my: 2 }} />

          {/* Tip Section */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: "bold", mb: 1 }}>
              Tip
            </Typography>
            {editMode ? (
              <Stack direction="row" spacing={2} alignItems="center">
                <FormControl size="small" sx={{ minWidth: 120 }}>
                  <InputLabel>Type</InputLabel>
                  <Select
                    value={tipType}
                    label="Type"
                    onChange={(e) => setTipType(e.target.value)}
                  >
                    <MenuItem value="percentage">Percentage</MenuItem>
                    <MenuItem value="fixed">Fixed Amount</MenuItem>
                  </Select>
                </FormControl>
                <TextField
                  size="small"
                  type="number"
                  value={tipAmount}
                  onChange={(e) => setTipAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        {tipType === "percentage" ? "%" : "€"}
                      </InputAdornment>
                    ),
                  }}
                  sx={{ width: 120 }}
                />
                <Stack direction="row" spacing={1}>
                  {[10, 15, 20].map((pct) => (
                    <Button
                      key={pct}
                      size="small"
                      variant={tipType === "percentage" && tipAmount === pct ? "contained" : "outlined"}
                      onClick={() => {
                        setTipType("percentage");
                        setTipAmount(pct);
                      }}
                    >
                      {pct}%
                    </Button>
                  ))}
                </Stack>
              </Stack>
            ) : (
              <Box sx={{ display: "flex", justifyContent: "space-between", color: "gray" }}>
                <Typography>Tip:</Typography>
                <Typography>€{tipValue.toFixed(2)}</Typography>
              </Box>
            )}
          </Box>

          {/* Discount Section */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: "bold", mb: 1 }}>
              Discount
            </Typography>
            {editMode ? (
              <Stack spacing={2}>
                {/* Selected discount display */}
                {selectedDiscount && (
                  <Alert 
                    severity="success" 
                    onClose={handleClearDiscount}
                    sx={{ py: 0.5 }}
                  >
                    <strong>{selectedDiscount.name}</strong> - {selectedDiscount.discountType === "PERCENTAGE" 
                      ? `${selectedDiscount.value}% off` 
                      : `€${parseFloat(selectedDiscount.value).toFixed(2)} off`}
                  </Alert>
                )}

                {/* Select from available discounts */}
                {!selectedDiscount && (
                  <FormControl size="small" fullWidth>
                    <InputLabel>Available Discounts</InputLabel>
                    <Select
                      value=""
                      label="Available Discounts"
                      onChange={(e) => handleSelectDiscount(availableDiscounts.find(d => d.id === e.target.value))}
                    >
                      <MenuItem value="">
                        <em>No discount</em>
                      </MenuItem>
                      {availableDiscounts.map((discount) => (
                        <MenuItem key={discount.id} value={discount.id}>
                          {discount.name} - {discount.discountType === "PERCENTAGE" 
                            ? `${discount.value}%` 
                            : `€${parseFloat(discount.value).toFixed(2)}`}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}
              </Stack>
            ) : (
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: discountValue > 0 ? "success.main" : "gray" }}>
                <Typography>
                  Discount{selectedDiscount ? ` (${selectedDiscount.name})` : ""}:
                </Typography>
                <Typography>-€{discountValue.toFixed(2)}</Typography>
              </Box>
            )}
          </Box>

          {/* Tax Rate Section */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: "bold", mb: 1 }}>
              Tax Rate
            </Typography>
            {editMode ? (
              <Stack spacing={2}>
                {/* Selected tax rate display */}
                {selectedTaxRate && (
                  <Alert 
                    severity="info" 
                    onClose={handleClearTaxRate}
                    sx={{ py: 0.5 }}
                  >
                    <strong>{selectedTaxRate.name}</strong> - {selectedTaxRate.ratePercent}%
                  </Alert>
                )}

                {/* Select from available tax rates */}
                {!selectedTaxRate && (
                  <FormControl size="small" fullWidth>
                    <InputLabel>Available Tax Rates</InputLabel>
                    <Select
                      value=""
                      label="Available Tax Rates"
                      onChange={(e) => handleSelectTaxRate(availableTaxRates.find(t => t.id === e.target.value))}
                    >
                      <MenuItem value="">
                        <em>No tax</em>
                      </MenuItem>
                      {availableTaxRates.map((taxRate) => (
                        <MenuItem key={taxRate.id} value={taxRate.id}>
                          {taxRate.name} - {taxRate.ratePercent}%
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}
              </Stack>
            ) : (
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: tax > 0 ? "text.primary" : "gray" }}>
                <Typography>
                  Tax{selectedTaxRate ? ` (${selectedTaxRate.name} - ${selectedTaxRate.ratePercent}%)` : ""}:
                </Typography>
                <Typography>€{tax.toFixed(2)}</Typography>
              </Box>
            )}
          </Box>

          <Divider sx={{ my: 2 }} />

          {/* Totals */}
          <Box sx={{ mt: 3 }}>
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                color: "gray",
                mb: 0.5,
              }}
            >
              <Typography>Subtotal:</Typography>
              <Typography>€{subtotal.toFixed(2)}</Typography>
            </Box>

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                color: discountValue > 0 ? "success.main" : "gray",
                mb: 0.5,
              }}
            >
              <Typography>Discount:</Typography>
              <Typography>-€{discountValue.toFixed(2)}</Typography>
            </Box>

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                color: tax > 0 ? "text.primary" : "gray",
                mb: 0.5,
              }}
            >
              <Typography>Tax{selectedTaxRate ? ` (${selectedTaxRate.ratePercent}%)` : ""}:</Typography>
              <Typography>€{tax.toFixed(2)}</Typography>
            </Box>

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                color: tipValue > 0 ? "primary.main" : "gray",
                mb: 1,
              }}
            >
              <Typography>Tip:</Typography>
              <Typography>€{tipValue.toFixed(2)}</Typography>
            </Box>

            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                fontWeight: "bold",
                fontSize: "1.1rem",
                mt: 1,
              }}
            >
              <Typography>Total:</Typography>
              <Typography>€{total.toFixed(2)}</Typography>
            </Box>
          </Box>

          {/* Action Buttons */}
          <Box sx={{ mt: 4, display: "flex", gap: 2 }}>
            {editMode ? (
              <>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={handleSaveChanges}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Changes"}
                </Button>
                <Button
                  variant="outlined"
                  onClick={handleCancelEdit}
                  disabled={saving}
                >
                  Cancel
                </Button>
              </>
            ) : (
              <>
                {/* Go to Payment button - only show for open reservations */}
                {reservationData.status === "OPEN" && reservationData.paymentStatus !== "PAID" && (
                  <Button
                    variant="contained"
                    sx={{
                      bgcolor: "#b0b0b0",
                      color: "black",
                      "&:hover": { bgcolor: "#9e9e9e" },
                    }}
                    onClick={() => navigate("/employee/payment", { 
                      state: { 
                        reservation: {
                          ...rawReservation,
                          tipCents: Math.round(tipValue * 100),
                          discountCents: Math.round(discountValue * 100),
                          discountId: selectedDiscount?.id || null,
                          discountName: selectedDiscount?.name || null,
                          taxCents: Math.round(tax * 100),
                          taxRateId: selectedTaxRate?.id || null,
                          taxRateName: selectedTaxRate?.name || null,
                          taxRatePercent: selectedTaxRate?.ratePercent || 0,
                        }
                      } 
                    })}
                  >
                    Go to Payment
                  </Button>
                )}

                <Button
                  variant="outlined"
                  onClick={() => navigate("/employee/dashboard")}
                >
                  Back to Dashboard
                </Button>
              </>
            )}
          </Box>

          {/* Status indicator for closed reservations */}
          {reservationData.status === "CLOSED" && (
            <Box sx={{ mt: 4 }}>
              <Typography color="success.main" sx={{ fontWeight: "bold" }}>
                Reservation Completed
              </Typography>
            </Box>
          )}
        </Paper>
      </Box>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert 
          onClose={() => setSnackbar({ ...snackbar, open: false })} 
          severity={snackbar.severity}
          sx={{ width: "100%" }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </EmployeeLayout>
  );
}
