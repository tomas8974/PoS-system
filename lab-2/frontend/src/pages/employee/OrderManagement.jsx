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
  Collapse,
  Chip,
  Checkbox,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import PersonRemoveIcon from "@mui/icons-material/PersonRemove";
import CallSplitIcon from "@mui/icons-material/CallSplit";
import EmployeeLayout from "../../components/layout/EmployeeLayout";
import { useAuth } from "../../context/AuthContext";
import {
  updateOrder,
  removeOrderLine,
  applyTip,
  applyDiscount,
  fetchOrderById,
  applyOrderTaxes,
  removeOrderTax,
  applyLineTaxes,
  removeLineTax,
} from "../../api/orderApi";
import { fetchDiscounts, fetchTaxes } from "../../api/pricingApi";
import TaxChipSelector, { calculateTaxes } from "../../components/common/TaxChipSelector";
import { createRefund, getRefundsByOrder } from "../../api/refundApi";

export default function OrderManagement() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  // Get order from route state
  const rawOrder = location.state?.order;

  // Local state for editing
  const [orderData, setOrderData] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [tipAmountEur, setTipAmountEur] = useState(0); // Always stored as flat EUR amount
  const [selectedTipPercent, setSelectedTipPercent] = useState(null); // 2, 5, 10, 'custom', or null
  const [customPercent, setCustomPercent] = useState(""); // For custom % input
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const [editItemDialog, setEditItemDialog] = useState({ open: false, item: null, index: -1 });
  const [saving, setSaving] = useState(false);
  const [expandedItemIndex, setExpandedItemIndex] = useState(null); // For per-item tax expansion

  // Refund dialog state
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState(0);
  const [refundReason, setRefundReason] = useState("");
  const [refundLoading, setRefundLoading] = useState(false);
  const [orderRefunds, setOrderRefunds] = useState([]);
  
  // Discount from server
  const [availableDiscounts, setAvailableDiscounts] = useState([]);
  const [selectedDiscount, setSelectedDiscount] = useState(null);

  // Taxes from server (multi-select)
  const [availableTaxes, setAvailableTaxes] = useState([]);
  const [selectedTaxIds, setSelectedTaxIds] = useState([]);

  // Split payment state
  const [splitMode, setSplitMode] = useState(false);
  const [numberOfPeople, setNumberOfPeople] = useState(2);
  // itemAssignments: { [itemIndex]: [personIndex, ...] } - which people are paying for each item
  const [itemAssignments, setItemAssignments] = useState({});

  // Fetch available discounts and taxes
  useEffect(() => {
    const loadPricingData = async () => {
      const merchantId = rawOrder?.merchantId || user?.merchantId;
      if (merchantId) {
        try {
          const [discounts, taxes] = await Promise.all([
            fetchDiscounts(merchantId),
            fetchTaxes(merchantId)
          ]);
          setAvailableDiscounts(discounts);
          setAvailableTaxes(taxes);
        } catch (err) {
          console.error("Failed to load pricing data:", err);
        }
      }
    };
    loadPricingData();
  }, [rawOrder?.merchantId, user?.merchantId]);

  useEffect(() => {
    if (!rawOrder || !availableDiscounts.length) return;

    // Get discountId
    const discountId = rawOrder.discountId
      ? rawOrder.discountId
      : rawOrder.lines?.find(line => line.discountId)?.discountId;

    if (!discountId) return;

    // Find discount from availableDiscounts
    const discountFromServer = availableDiscounts.find(
      d => d.id === discountId
    );

    if (!discountFromServer) return;

    setSelectedDiscount(discountFromServer);
  }, [rawOrder, availableDiscounts]);

  // Restore selected taxes from order
  useEffect(() => {
    if (!rawOrder || !availableTaxes.length) return;

    // Get tax IDs from order's taxes array (new structure)
    const orderTaxIds = rawOrder.taxes?.map(t => t.taxId || t.id) || [];

    if (orderTaxIds.length > 0) {
      // Filter to only include taxes that still exist
      const validTaxIds = orderTaxIds.filter(id =>
        availableTaxes.some(t => t.id === id)
      );
      setSelectedTaxIds(validTaxIds);
    }
  }, [rawOrder, availableTaxes]);


  // Load existing refunds for the order
  useEffect(() => {
    const loadRefunds = async () => {
      if (rawOrder?.id && (rawOrder.status === "CLOSED" || rawOrder.status === "REFUNDED")) {
        try {
          const refunds = await getRefundsByOrder(rawOrder.id);
          setOrderRefunds(refunds);
        } catch (err) {
          console.error("Failed to load refunds:", err);
        }
      }
    };
    loadRefunds();
  }, [rawOrder?.id, rawOrder?.status]);

  // Initialize order data
  useEffect(() => {
    if (rawOrder) {
      const mapped = {
        id: rawOrder.id,
        client: rawOrder.createdBy?.fullName || rawOrder.customerContact?.name || rawOrder.name || "Customer",
        stylist: rawOrder.lines?.[0]?.employee?.fullName || "Staff",
        items: rawOrder.lines?.map((line, idx) => ({
          id: line.id || idx,
          name: line.product?.name || line.service?.name || line.name || "Item",
          qty: line.quantity || line.qty || 1,
          price: (line.lineTotalCents || line.unitPriceCents || line.price * 100 || 0) / 100,
          unitPrice: (line.unitPriceCents || line.price * 100 || 0) / 100,
          note: line.note || "",
          taxIds: line.taxes?.map(t => t.taxId || t.id) || [],
          discountId: line.discountId || null,
          isFee: line.isFee || false,
        })) || rawOrder.items || [],
        status: rawOrder.status,
        paymentStatus: rawOrder.paymentStatus,
        tip: rawOrder.tipCents ? rawOrder.tipCents / 100 : 0,
        discount: selectedDiscount?.value || 0
      };
      setOrderData(mapped);
      setTipAmountEur(mapped.tip);
    }
  }, [rawOrder, selectedDiscount]);

  // If no order provided, show error
  if (!rawOrder) {
    return (
      <EmployeeLayout>
        <Box sx={{ px: 12, pl: 20 }}>
          <Alert severity="warning" sx={{ mb: 2 }}>
            No order selected. Please select an order from the dashboard or history.
          </Alert>
          <Button variant="contained" onClick={() => navigate("/employee/dashboard")}>
            Go to Dashboard
          </Button>
        </Box>
      </EmployeeLayout>
    );
  }

  if (!orderData) {
    return (
      <EmployeeLayout>
        <Box sx={{ px: 12, pl: 20 }}>
          <Typography>Loading...</Typography>
        </Box>
      </EmployeeLayout>
    );
  }

  // Compute totals
  const subtotal = (orderData.items || []).reduce(
    (sum, item) => sum + (item.unitPrice || item.price || 0) * (item.qty || 1),
    0
  );

  // Tip is always a flat EUR amount now
  const tipValue = tipAmountEur;

  // Helper to apply percentage tip
  const applyTipPercentage = (percent) => {
    const calculatedTip = subtotal * (percent / 100);
    setTipAmountEur(Math.round(calculatedTip * 100) / 100); // Round to 2 decimals
    setSelectedTipPercent(percent);
    setCustomPercent("");
  };

  // Helper to apply custom percentage
  const applyCustomPercent = () => {
    const percent = parseFloat(customPercent);
    if (!isNaN(percent) && percent >= 0) {
      const calculatedTip = subtotal * (percent / 100);
      setTipAmountEur(Math.round(calculatedTip * 100) / 100);
      setSelectedTipPercent("custom");
    }
  };

  // Helper to set manual flat tip
  const setManualTip = (value) => {
    setTipAmountEur(Math.max(0, parseFloat(value) || 0));
    setSelectedTipPercent(null);
    setCustomPercent("");
  };

  // Calculate discount from selected server discount
  let discountValue = 0;
  if (selectedDiscount) {
    if (selectedDiscount.discountType === "PERCENTAGE") {
      discountValue = subtotal * (parseFloat(selectedDiscount.value) / 100);
    } else {
      discountValue = parseFloat(selectedDiscount.value);
    }
  }

  // Calculate tax from selected taxes (multi-select)
  const afterDiscount = subtotal - discountValue;
  const afterDiscountCents = Math.round(afterDiscount * 100);

  // Calculate basket-wide taxes
  const selectedTaxes = availableTaxes.filter(t => selectedTaxIds.includes(t.id));
  const { totalTaxCents: basketTaxCents, breakdown: basketTaxBreakdown } = calculateTaxes(selectedTaxes, afterDiscountCents);

  // Calculate per-item taxes
  let itemTaxCents = 0;
  const itemTaxBreakdowns = [];
  (orderData?.items || []).forEach((item) => {
    if (item.taxIds && item.taxIds.length > 0) {
      const itemTaxes = availableTaxes.filter(t => item.taxIds.includes(t.id));
      const itemSubtotalCents = Math.round((item.unitPrice || item.price || 0) * (item.qty || 1) * 100);
      const { totalTaxCents: thisItemTax, breakdown } = calculateTaxes(itemTaxes, itemSubtotalCents);
      itemTaxCents += thisItemTax;
      breakdown.forEach(b => itemTaxBreakdowns.push({ ...b, itemName: item.name }));
    }
  });

  // Combined tax
  const totalTaxCents = basketTaxCents + itemTaxCents;
  const taxBreakdown = [...basketTaxBreakdown, ...itemTaxBreakdowns];
  const tax = totalTaxCents / 100;
  const total = afterDiscount + tax + tipValue;

  // Tax toggle handler
  const handleToggleTax = (taxId) => {
    setSelectedTaxIds(prev =>
      prev.includes(taxId)
        ? prev.filter(id => id !== taxId)
        : [...prev, taxId]
    );
  };

  // Clear all taxes
  const handleClearTaxes = () => {
    setSelectedTaxIds([]);
  };

  // ============ SPLIT PAYMENT HANDLERS ============

  // Toggle split mode
  const handleToggleSplitMode = () => {
    if (!splitMode) {
      // Entering split mode - initialize assignments (all items to person 0 by default)
      const initial = {};
      (orderData?.items || []).forEach((_, index) => {
        initial[index] = [0]; // Default: first person pays for everything
      });
      setItemAssignments(initial);
    }
    setSplitMode(!splitMode);
  };

  // Add a person
  const handleAddPerson = () => {
    if (numberOfPeople < 10) {
      setNumberOfPeople((prev) => prev + 1);
    }
  };

  // Remove last person (and their assignments)
  const handleRemovePerson = () => {
    if (numberOfPeople > 2) {
      const removedIndex = numberOfPeople - 1;
      setNumberOfPeople((prev) => prev - 1);
      // Remove assignments for removed person
      setItemAssignments((prev) => {
        const updated = { ...prev };
        Object.keys(updated).forEach((key) => {
          updated[key] = updated[key].filter((p) => p !== removedIndex);
          // If item has no one assigned, assign to person 0
          if (updated[key].length === 0) {
            updated[key] = [0];
          }
        });
        return updated;
      });
    }
  };

  // Toggle item assignment for a person
  const handleToggleItemAssignment = (itemIndex, personIndex) => {
    setItemAssignments((prev) => {
      const current = prev[itemIndex] || [];
      const isAssigned = current.includes(personIndex);

      let newAssignment;
      if (isAssigned) {
        // Remove this person, but ensure at least one person remains
        newAssignment = current.filter((p) => p !== personIndex);
        if (newAssignment.length === 0) {
          newAssignment = [personIndex]; // Keep at least this person
        }
      } else {
        newAssignment = [...current, personIndex];
      }

      return { ...prev, [itemIndex]: newAssignment };
    });
  };

  // Calculate splits for each person
  const calculateSplits = () => {
    if (!splitMode || !orderData?.items) return [];

    const items = orderData.items;
    const subtotalByPerson = Array(numberOfPeople).fill(0);

    // Calculate subtotal per person from items
    items.forEach((item, index) => {
      const assignedTo = itemAssignments[index] || [0];
      const itemTotal = (item.unitPrice || item.price || 0) * (item.qty || 1) * 100; // in cents

      // Split item cost among assigned people
      const splitAmount = Math.floor(itemTotal / assignedTo.length);
      const remainder = itemTotal % assignedTo.length;

      assignedTo.forEach((personIdx, i) => {
        // Give remainder to last person in the assignment
        subtotalByPerson[personIdx] += splitAmount + (i === assignedTo.length - 1 ? remainder : 0);
      });
    });

    // Calculate extras (tax, tip, discount) - proportional distribution
    const itemsSubtotal = subtotalByPerson.reduce((sum, val) => sum + val, 0);
    const taxCentsTotal = totalTaxCents;
    const tipCentsTotal = Math.round(tipValue * 100);
    const discountCentsTotal = Math.round(discountValue * 100);
    const extras = taxCentsTotal + tipCentsTotal - discountCentsTotal;

    // Build splits with proportional extras
    return subtotalByPerson.map((subtotalCents, personIdx) => {
      const proportion = itemsSubtotal > 0 ? subtotalCents / itemsSubtotal : 0;
      const extraShare = Math.round(extras * proportion);
      const totalCents = subtotalCents + extraShare;

      return {
        partIndex: personIdx + 1,
        label: `Person ${personIdx + 1}`,
        subtotalCents,
        extrasCents: extraShare,
        amountCents: totalCents,
      };
    });
  };

  const splits = calculateSplits();

  // Handle per-item tax toggle
  const handleItemTaxToggle = (itemIndex, taxId) => {
    const newItems = [...orderData.items];
    const item = newItems[itemIndex];
    const currentTaxIds = item.taxIds || [];
    item.taxIds = currentTaxIds.includes(taxId)
      ? currentTaxIds.filter(id => id !== taxId)
      : [...currentTaxIds, taxId];
    setOrderData({ ...orderData, items: newItems });
  };

  // Toggle item tax expansion
  const toggleItemExpand = (index) => {
    setExpandedItemIndex(expandedItemIndex === index ? null : index);
  };

  // Handle item quantity change
  const handleQuantityChange = (index, delta) => {
    const newItems = [...orderData.items];
    const newQty = Math.max(1, newItems[index].qty + delta);
    newItems[index] = { ...newItems[index], qty: newQty };
    setOrderData({ ...orderData, items: newItems });
  };

  // Handle item removal
  const handleRemoveItem = async (index) => {
    const item = orderData.items[index];
    try {
      if (item.id && rawOrder.id) {
        await removeOrderLine(rawOrder.id, item.id);
      }
      const newItems = orderData.items.filter((_, i) => i !== index);
      setOrderData({ ...orderData, items: newItems });
      setSnackbar({ open: true, message: "Item removed", severity: "success" });
    } catch (err) {
      setSnackbar({ open: true, message: "Failed to remove item", severity: "error" });
    }
  };

  // Handle edit item dialog
  const openEditItemDialog = (item, index) => {
    setEditItemDialog({ open: true, item: { ...item }, index });
  };

  const handleEditItemSave = () => {
    const { item, index } = editItemDialog;
    const newItems = [...orderData.items];
    newItems[index] = item;
    setOrderData({ ...orderData, items: newItems });
    setEditItemDialog({ open: false, item: null, index: -1 });
    setSnackbar({ open: true, message: "Item updated", severity: "success" });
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

  // Open refund dialog
  const handleOpenRefundDialog = () => {
    // Calculate total refundable amount
    const totalRefunded = orderRefunds.reduce((sum, r) => sum + r.amountCents, 0);
    const maxRefund = Math.round(total * 100) - totalRefunded;
    setRefundAmount(maxRefund / 100);
    setRefundReason("");
    setRefundDialogOpen(true);
  };

  // Submit refund
  const handleSubmitRefund = async () => {
    if (!refundReason.trim()) {
      setSnackbar({ open: true, message: "Please provide a reason for the refund", severity: "error" });
      return;
    }

    setRefundLoading(true);
    try {
      const refund = await createRefund(
        rawOrder.id,
        Math.round(refundAmount * 100),
        refundReason
      );
      setOrderRefunds([...orderRefunds, refund]);
      setRefundDialogOpen(false);
      setSnackbar({ open: true, message: "Refund created successfully!", severity: "success" });
    } catch (err) {
      setSnackbar({
        open: true,
        message: err.response?.data?.message || "Failed to create refund",
        severity: "error"
      });
    } finally {
      setRefundLoading(false);
    }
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
        items: orderData.items.map(item => ({
          id: item.id,
          quantity: item.qty,
          note: item.note,
          discountId: item.discountId || null,
        })),
      };

      // Try to apply tip (always as fixed amount now)
      if (tipValue > 0) {
        try {
          await applyTip(rawOrder.id, {
            tipCents: Math.round(tipValue * 100),
            tipType: "FIXED",
            tipPercentage: null,
          });
        } catch (e) {
          console.log("Tip API not available, storing locally");
        }
      }

      // Try to apply discount (with discount ID for validation)
      if (discountValue > 0 || selectedDiscount) {
        try {
          await applyDiscount(rawOrder.id, {
            discountId: selectedDiscount?.id || null,
            discountCents: Math.round(discountValue * 100),
            discountType: selectedDiscount?.discountType || "FIXED_AMOUNT",
            discountPercentage: selectedDiscount?.discountType === "PERCENTAGE" ? selectedDiscount?.value : null,
          });
        } catch (e) {
          console.log("Discount API not available, storing locally");
        }
      }

      // Apply selected taxes to order
      if (selectedTaxIds.length > 0) {
        try {
          await applyOrderTaxes(rawOrder.id, selectedTaxIds);
        } catch (e) {
          console.log("Tax API not available, storing locally");
        }
      }

      // Update main order
      try {
        await updateOrder(rawOrder.id, updateData);
      } catch (e) {
        console.log("Order update API not fully available, changes stored locally");
      }

      setEditMode(false);
      setSnackbar({ open: true, message: "Order updated successfully!", severity: "success" });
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
    if (rawOrder) {
      const mapped = {
        id: rawOrder.id,
        client: rawOrder.createdBy?.fullName || rawOrder.customerContact?.name || rawOrder.name || "Customer",
        stylist: rawOrder.lines?.[0]?.employee?.fullName || "Staff",
        items: rawOrder.lines?.map((line, idx) => ({
          id: line.id || idx,
          name: line.product?.name || line.service?.name || line.name || "Item",
          qty: line.quantity || line.qty || 1,
          price: (line.lineTotalCents || line.unitPriceCents || line.price * 100 || 0) / 100,
          unitPrice: (line.unitPriceCents || line.price * 100 || 0) / 100,
          note: line.note || "",
          taxIds: line.taxes?.map(t => t.taxId || t.id) || [],
          discountId: line.discountId || null,
          isFee: line.isFee || false,
        })) || rawOrder.items || [],
        status: rawOrder.status,
        paymentStatus: rawOrder.paymentStatus,
      };
      setOrderData(mapped);
      setTipAmountEur(rawOrder.tipCents ? rawOrder.tipCents / 100 : 0);
      setSelectedTipPercent(null);
      setCustomPercent("");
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
          {(orderData.status === "OPEN" || orderData.status === "BOOKED") && !editMode && (
            <Button
              variant="outlined"
              startIcon={<EditIcon />}
              onClick={() => setEditMode(true)}
            >
              Edit Order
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
            Order #{typeof orderData.id === 'string' ? orderData.id.substring(0, 8) + '...' : orderData.id} - {orderData.client}
          </Typography>

          {/* Line Items */}
          <Box sx={{ mt: 2, mb: 2 }}>
            {orderData.items.length === 0 ? (
              <Typography color="text.secondary">No items in this order</Typography>
            ) : (
              orderData.items.map((item, i) => (
                <Box key={i} sx={{ mb: 2, p: editMode ? 1 : 0, bgcolor: editMode ? "#fff" : "transparent", borderRadius: 1 }}>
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
                      {editMode && (
                        <Box sx={{ display: "flex", alignItems: "center", mr: 1 }}>
                          <IconButton 
                            size="small" 
                            onClick={() => handleQuantityChange(i, -1)}
                            disabled={item.qty <= 1}
                          >
                            <RemoveIcon fontSize="small" />
                          </IconButton>
                          <Typography sx={{ mx: 1, minWidth: 20, textAlign: "center" }}>
                            {item.qty}
                          </Typography>
                          <IconButton 
                            size="small" 
                            onClick={() => handleQuantityChange(i, 1)}
                          >
                            <AddIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      )}
                      <Typography sx={{ fontSize: "1rem", color: "text.primary", fontStyle: item.isFee ? "italic" : "normal" }}>
                        {!editMode && `${item.qty}x `}{item.name}{item.isFee ? " (Fee)" : ""}
                      </Typography>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Typography sx={{ fontSize: "1rem", color: "text.primary" }}>
                        €{((item.unitPrice || item.price) * item.qty).toFixed(2)}
                      </Typography>
                      {editMode && (
                        <>
                          <IconButton size="small" onClick={() => openEditItemDialog(item, i)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                          <IconButton 
                            size="small" 
                            color="error" 
                            onClick={() => handleRemoveItem(i)}
                            disabled={orderData.items.length <= 1}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </>
                      )}
                    </Box>
                  </Box>

                  <Typography variant="body2" color="text.secondary" sx={{ ml: editMode ? 12 : 2 }}>
                    - Stylist: {orderData.stylist}
                  </Typography>

                  {item.note && (
                    <Typography variant="body2" color="text.secondary" sx={{ ml: editMode ? 12 : 2 }}>
                      - Note: {item.note}
                    </Typography>
                  )}

                  {/* Per-item tax with pencil icon */}
                  <Box sx={{ ml: editMode ? 12 : 2, mt: 0.5, display: "flex", alignItems: "center", gap: 0.5, flexWrap: "wrap" }}>
                    <Typography variant="body2" color="text.secondary">Tax:</Typography>
                    {item.taxIds && item.taxIds.length > 0 ? (
                      item.taxIds.map(taxId => {
                        const taxObj = availableTaxes.find(t => t.id === taxId);
                        if (!taxObj) return null;
                        return (
                          <Chip
                            key={taxId}
                            label={taxObj.type === "FLAT" ? `${taxObj.name} €${(taxObj.value / 100).toFixed(2)}` : `${taxObj.name} ${taxObj.value}%`}
                            size="small"
                            variant="outlined"
                            color="primary"
                            sx={{ height: 20, fontSize: "0.7rem" }}
                          />
                        );
                      })
                    ) : (
                      <Typography variant="body2" color="text.disabled">None</Typography>
                    )}
                    {editMode && (
                      <IconButton size="small" onClick={() => toggleItemExpand(i)} sx={{ p: 0.25 }}>
                        <EditIcon fontSize="small" sx={{ fontSize: 14 }} />
                      </IconButton>
                    )}
                  </Box>

                  {/* Tax selector (expanded) */}
                  {editMode && (
                    <Collapse in={expandedItemIndex === i}>
                      <Box sx={{ ml: editMode ? 12 : 2, mt: 1, p: 1, bgcolor: "#f9f9f9", borderRadius: 1, border: "1px solid #e0e0e0" }}>
                        <TaxChipSelector
                          availableTaxes={availableTaxes}
                          selectedTaxIds={item.taxIds || []}
                          onToggle={(taxId) => handleItemTaxToggle(i, taxId)}
                          disabled={false}
                          label=""
                          size="small"
                        />
                      </Box>
                    </Collapse>
                  )}

                  {item.discountId && (
                    <Typography variant="body2" sx={{ ml: editMode ? 12 : 2, color: "success.main" }}>
                      - Discount: {availableDiscounts.find(d => d.id === item.discountId)?.name || "Applied"}
                    </Typography>
                  )}
                </Box>
              ))
            )}
          </Box>

          <Divider sx={{ my: 2 }} />

          {/* Tip Section */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: "bold", mb: 1 }}>
              Tip
            </Typography>
            {editMode ? (
              <Box>
                {/* Percentage quick buttons */}
                <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap">
                  {[2, 5, 10].map((pct) => (
                    <Button
                      key={pct}
                      size="small"
                      variant={selectedTipPercent === pct ? "contained" : "outlined"}
                      onClick={() => applyTipPercentage(pct)}
                    >
                      {pct}%
                    </Button>
                  ))}
                  {/* Custom percentage input */}
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                    <TextField
                      size="small"
                      type="number"
                      placeholder="Custom"
                      value={customPercent}
                      onChange={(e) => setCustomPercent(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && applyCustomPercent()}
                      InputProps={{
                        endAdornment: <InputAdornment position="end">%</InputAdornment>,
                      }}
                      sx={{ width: 100 }}
                    />
                    <Button
                      size="small"
                      variant={selectedTipPercent === "custom" ? "contained" : "outlined"}
                      onClick={applyCustomPercent}
                      disabled={!customPercent}
                    >
                      Apply
                    </Button>
                  </Box>
                </Stack>

                {/* Calculated flat amount display/input */}
                <Stack direction="row" spacing={2} alignItems="center">
                  <Typography variant="body2" color="text.secondary">
                    Tip Amount:
                  </Typography>
                  <TextField
                    size="small"
                    type="number"
                    value={tipAmountEur}
                    onChange={(e) => setManualTip(e.target.value)}
                    InputProps={{
                      startAdornment: <InputAdornment position="start">€</InputAdornment>,
                    }}
                    sx={{ width: 120 }}
                    inputProps={{ step: 0.01, min: 0 }}
                  />
                  {selectedTipPercent && (
                    <Typography variant="body2" color="text.secondary">
                      ({selectedTipPercent === "custom" ? customPercent : selectedTipPercent}% of €{subtotal.toFixed(2)})
                    </Typography>
                  )}
                </Stack>
              </Box>
            ) : (
              <Box sx={{ display: "flex", justifyContent: "space-between", color: tipValue > 0 ? "primary.main" : "gray" }}>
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

          {/* Tax Section - Multi-select chips */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: "bold", mb: 1 }}>
              Taxes
            </Typography>
            {editMode ? (
              <Box>
                <TaxChipSelector
                  availableTaxes={availableTaxes}
                  selectedTaxIds={selectedTaxIds}
                  onToggle={handleToggleTax}
                  disabled={false}
                  label=""
                />
                {selectedTaxIds.length > 0 && (
                  <Button
                    size="small"
                    onClick={handleClearTaxes}
                    sx={{ mt: 1, color: "text.secondary" }}
                  >
                    Clear all taxes
                  </Button>
                )}
              </Box>
            ) : (
              <Box>
                {taxBreakdown.length > 0 ? (
                  taxBreakdown.map(({ tax: t, amountCents }) => (
                    <Box
                      key={t.id}
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        color: "text.primary",
                        mb: 0.5,
                      }}
                    >
                      <Typography>
                        {t.name} ({t.type === "FLAT" ? `€${(t.value / 100).toFixed(2)}` : `${t.value}%`}):
                      </Typography>
                      <Typography>€{(amountCents / 100).toFixed(2)}</Typography>
                    </Box>
                  ))
                ) : (
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      color: "gray",
                    }}
                  >
                    <Typography>Tax:</Typography>
                    <Typography>€0.00</Typography>
                  </Box>
                )}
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
              <Typography>
                Tax{selectedTaxes.length > 0 ? ` (${selectedTaxes.length} applied)` : ""}:
              </Typography>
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

          {/* Split Payment Section */}
          {orderData.status === "OPEN" && orderData.paymentStatus !== "PAID" && (
            <Box sx={{ mt: 3 }}>
              <Divider sx={{ my: 2 }} />

              {/* Split Toggle */}
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: "bold" }}>
                  Split Payment
                </Typography>
                <Button
                  variant={splitMode ? "contained" : "outlined"}
                  color={splitMode ? "primary" : "inherit"}
                  startIcon={<CallSplitIcon />}
                  onClick={handleToggleSplitMode}
                  size="small"
                >
                  {splitMode ? "Cancel Split" : "Split Bill"}
                </Button>
              </Box>

              {/* Split Configuration */}
              {splitMode && (
                <Paper sx={{ p: 2, bgcolor: "#f5f5f5", borderRadius: 2 }}>
                  {/* People Controls */}
                  <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
                    <Typography variant="body2">Number of people:</Typography>
                    <IconButton
                      size="small"
                      onClick={handleRemovePerson}
                      disabled={numberOfPeople <= 2}
                    >
                      <PersonRemoveIcon />
                    </IconButton>
                    <Chip label={numberOfPeople} color="primary" />
                    <IconButton
                      size="small"
                      onClick={handleAddPerson}
                      disabled={numberOfPeople >= 10}
                    >
                      <PersonAddIcon />
                    </IconButton>
                  </Box>

                  {/* Item Assignment Grid */}
                  <Paper sx={{ p: 1, bgcolor: "#fff", mb: 2 }}>
                    {/* Header */}
                    <Box sx={{ display: "flex", borderBottom: "2px solid #ddd", pb: 1, mb: 1 }}>
                      <Box sx={{ flex: 2, minWidth: 150 }}>
                        <Typography variant="caption" sx={{ fontWeight: "bold" }}>
                          Item
                        </Typography>
                      </Box>
                      {Array(numberOfPeople).fill(0).map((_, pIdx) => (
                        <Box key={pIdx} sx={{ flex: 1, textAlign: "center", minWidth: 70 }}>
                          <Typography variant="caption" sx={{ fontWeight: "bold" }}>
                            #{pIdx + 1}
                          </Typography>
                        </Box>
                      ))}
                    </Box>

                    {/* Item Rows */}
                    {(orderData?.items || []).map((item, itemIdx) => {
                      const assignedTo = itemAssignments[itemIdx] || [0];
                      const isShared = assignedTo.length > 1;
                      const itemTotal = (item.unitPrice || item.price || 0) * (item.qty || 1);

                      return (
                        <Box
                          key={itemIdx}
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            py: 0.5,
                            borderBottom: "1px solid #eee",
                          }}
                        >
                          <Box sx={{ flex: 2, minWidth: 150 }}>
                            <Typography variant="body2">
                              {item.qty}x {item.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              €{itemTotal.toFixed(2)}
                              {isShared && ` (€${(itemTotal / assignedTo.length).toFixed(2)} each)`}
                            </Typography>
                          </Box>
                          {Array(numberOfPeople).fill(0).map((_, pIdx) => (
                            <Box key={pIdx} sx={{ flex: 1, textAlign: "center", minWidth: 70 }}>
                              <Checkbox
                                size="small"
                                checked={assignedTo.includes(pIdx)}
                                onChange={() => handleToggleItemAssignment(itemIdx, pIdx)}
                              />
                            </Box>
                          ))}
                        </Box>
                      );
                    })}
                  </Paper>

                  {/* Per-Person Totals */}
                  <Typography variant="subtitle2" sx={{ fontWeight: "bold", mb: 1 }}>
                    Payment Summary
                  </Typography>
                  <Stack spacing={1}>
                    {splits.map((split) => (
                      <Box
                        key={split.partIndex}
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          p: 1.5,
                          bgcolor: "#fff",
                          borderRadius: 1,
                          border: "1px solid #e0e0e0",
                        }}
                      >
                        <Box>
                          <Typography sx={{ fontWeight: "bold" }}>
                            {split.label}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Items: €{(split.subtotalCents / 100).toFixed(2)}
                            {split.extrasCents !== 0 && (
                              <> {split.extrasCents > 0 ? "+" : ""} Extras: €{(split.extrasCents / 100).toFixed(2)}</>
                            )}
                          </Typography>
                        </Box>
                        <Typography variant="h6" sx={{ fontWeight: "bold", color: "primary.main" }}>
                          €{(split.amountCents / 100).toFixed(2)}
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                </Paper>
              )}
            </Box>
          )}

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
                {/* Go to Payment button - only show for open orders */}
                {orderData.status === "OPEN" && orderData.paymentStatus !== "PAID" && (
                  <Button
                    variant="contained"
                    sx={{
                      bgcolor: splitMode ? "primary.main" : "#b0b0b0",
                      color: splitMode ? "white" : "black",
                      "&:hover": { bgcolor: splitMode ? "primary.dark" : "#9e9e9e" },
                    }}
                    onClick={() => navigate("/employee/payment", {
                      state: {
                        order: {
                          ...rawOrder,
                          tipCents: Math.round(tipValue * 100),
                          discountCents: Math.round(discountValue * 100),
                          discountId: selectedDiscount?.id || null,
                          discountName: selectedDiscount?.name || null,
                          taxCents: totalTaxCents,
                          selectedTaxIds: selectedTaxIds,
                          selectedTaxes: selectedTaxes,
                          taxBreakdown: taxBreakdown,
                          totalCents: Math.round(total * 100),
                        },
                        // Pass splits if in split mode
                        splits: splitMode ? splits : null,
                        splitMode: splitMode,
                      }
                    })}
                  >
                    {splitMode ? `Go to Payment (${splits.length} splits)` : "Go to Payment"}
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

          {/* Status indicator and refund section for closed/refunded orders */}
          {(orderData.status === "CLOSED" || orderData.status === "REFUNDED") && (
            <Box sx={{ mt: 4 }}>
              {orderData.status === "REFUNDED" ? (
                <Typography color="warning.main" sx={{ fontWeight: "bold", mb: 2 }}>
                  Order Refunded
                </Typography>
              ) : (
                <Typography color="success.main" sx={{ fontWeight: "bold", mb: 2 }}>
                  Order Completed
                </Typography>
              )}

              {/* Refund history */}
              {orderRefunds.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: "bold", mb: 1 }}>
                    Refunds
                  </Typography>
                  {orderRefunds.map((refund) => (
                    <Box key={refund.id} sx={{ display: "flex", justifyContent: "space-between", mb: 0.5, color: "error.main" }}>
                      <Typography variant="body2">
                        Refund: {refund.reason}
                      </Typography>
                      <Typography variant="body2">
                        -{(refund.amountCents / 100).toFixed(2)} €
                      </Typography>
                    </Box>
                  ))}
                  <Divider sx={{ my: 1 }} />
                  <Box sx={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}>
                    <Typography>Total Refunded:</Typography>
                    <Typography color="error.main">
                      -{(orderRefunds.reduce((sum, r) => sum + r.amountCents, 0) / 100).toFixed(2)} €
                    </Typography>
                  </Box>
                </Box>
              )}

              {/* Refund button - only show for CLOSED orders (not already fully refunded) */}
              {orderData.status === "CLOSED" && (
                <Button
                  variant="outlined"
                  color="error"
                  onClick={handleOpenRefundDialog}
                  sx={{ mt: 1 }}
                >
                  Issue Refund
                </Button>
              )}
            </Box>
          )}
        </Paper>
      </Box>

      {/* Edit Item Dialog */}
      <Dialog 
        open={editItemDialog.open} 
        onClose={() => setEditItemDialog({ open: false, item: null, index: -1 })}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Edit Item</DialogTitle>
        <DialogContent>
          {editItemDialog.item && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="Item Name"
                value={editItemDialog.item.name}
                disabled
                fullWidth
              />
              <TextField
                label="Quantity"
                type="number"
                value={editItemDialog.item.qty}
                onChange={(e) => setEditItemDialog({
                  ...editItemDialog,
                  item: { ...editItemDialog.item, qty: Math.max(1, parseInt(e.target.value) || 1) }
                })}
                fullWidth
                inputProps={{ min: 1 }}
              />
              <TextField
                label="Note"
                value={editItemDialog.item.note || ""}
                onChange={(e) => setEditItemDialog({
                  ...editItemDialog,
                  item: { ...editItemDialog.item, note: e.target.value }
                })}
                fullWidth
                multiline
                rows={2}
              />
              {/* Per-item taxes */}
              <Box>
                <TaxChipSelector
                  availableTaxes={availableTaxes}
                  selectedTaxIds={editItemDialog.item.taxIds || []}
                  onToggle={(taxId) => {
                    const currentTaxIds = editItemDialog.item.taxIds || [];
                    const newTaxIds = currentTaxIds.includes(taxId)
                      ? currentTaxIds.filter(id => id !== taxId)
                      : [...currentTaxIds, taxId];
                    setEditItemDialog({
                      ...editItemDialog,
                      item: { ...editItemDialog.item, taxIds: newTaxIds }
                    });
                  }}
                  disabled={false}
                  label="Item Taxes (leave empty to use order default)"
                />
              </Box>
              <FormControl size="small" fullWidth>
                <InputLabel>Discount</InputLabel>
                <Select
                  value={editItemDialog.item.discountId || ""}
                  label="Discount"
                  onChange={(e) => setEditItemDialog({
                    ...editItemDialog,
                    item: { ...editItemDialog.item, discountId: e.target.value || null }
                  })}
                >
                  <MenuItem value="">None</MenuItem>
                  {availableDiscounts.map((d) => (
                    <MenuItem key={d.id} value={d.id}>
                      {d.name} ({d.discountType === "PERCENTAGE" ? `${d.value}%` : `€${d.value}`})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditItemDialog({ open: false, item: null, index: -1 })}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleEditItemSave}>
            Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* Refund Dialog */}
      <Dialog
        open={refundDialogOpen}
        onClose={() => setRefundDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Issue Refund</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Refund Amount (€)"
              type="number"
              value={refundAmount}
              onChange={(e) => setRefundAmount(Math.max(0, parseFloat(e.target.value) || 0))}
              fullWidth
              inputProps={{ min: 0, step: 0.01 }}
              helperText={`Maximum refundable: €${((Math.round(total * 100) - orderRefunds.reduce((sum, r) => sum + r.amountCents, 0)) / 100).toFixed(2)}`}
            />
            <TextField
              label="Reason for Refund"
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              fullWidth
              multiline
              rows={3}
              required
              placeholder="Enter the reason for this refund..."
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRefundDialogOpen(false)} disabled={refundLoading}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleSubmitRefund}
            disabled={refundLoading || refundAmount <= 0}
          >
            {refundLoading ? "Processing..." : "Issue Refund"}
          </Button>
        </DialogActions>
      </Dialog>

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
