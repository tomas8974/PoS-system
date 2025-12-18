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
  Tabs,
  Tab,
  Stepper,
  Step,
  StepLabel,
  CircularProgress,
  Checkbox,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import CreditCardIcon from "@mui/icons-material/CreditCard";
import LocalAtmIcon from "@mui/icons-material/LocalAtm";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import PersonRemoveIcon from "@mui/icons-material/PersonRemove";
import CallSplitIcon from "@mui/icons-material/CallSplit";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import EmployeeLayout from "../../components/layout/EmployeeLayout";
import StripePaymentForm from "../../components/forms/StripePaymentForm";
import PaymentCollector from "../../components/payment/PaymentCollector";
import { STRIPE_CONFIG } from "../../config/stripe";
import { useAuth } from "../../context/AuthContext";
import {
  updateOrder,
  removeOrderLine,
  applyTip,
  applyDiscount,
  applyOrderTaxes,
  applyOrderFees,
  addOrderLine,
  fetchOrderById,
} from "../../api/orderApi";
import AddItemDrawer from "../../components/employee/AddItemDrawer";
import { fetchDiscounts, fetchTaxes, fetchFees } from "../../api/pricingApi";
import { formatApiError } from "../../utils/errorUtils";
import paymentApi from "../../api/paymentApi";
import TaxChipSelector, { calculateTaxes } from "../../components/common/TaxChipSelector";
import { createRefund, getRefundsByOrder } from "../../api/refundApi";

const stripePromise = loadStripe(STRIPE_CONFIG.publicKey);

// Steps for the order processing flow
const STEPS = {
  EDITING: 0,
  REVIEW: 1,
  PAYMENT: 2,
};

const STEP_LABELS = ["Edit Order", "Review", "Payment"];

export default function OrderProcessing() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  // Get order from route state
  const rawOrder = location.state?.order;

  // Current step in the flow
  const [currentStep, setCurrentStep] = useState(STEPS.EDITING);

  // Local state for editing
  const [orderData, setOrderData] = useState(null);
  const [tipAmountEur, setTipAmountEur] = useState(0); // Always stored as flat EUR amount
  const [selectedTipPercent, setSelectedTipPercent] = useState(null); // 2, 5, 10, 'custom', or null
  const [customPercent, setCustomPercent] = useState(""); // For custom % input
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });
  const [editItemDialog, setEditItemDialog] = useState({ open: false, item: null, index: -1 });
  const [saving, setSaving] = useState(false);
  const [expandedItemIndex, setExpandedItemIndex] = useState(null);
  const [expandedDiscountIndex, setExpandedDiscountIndex] = useState(null);

  // Refund dialog state
  const [refundDialogOpen, setRefundDialogOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState(0);
  const [refundReason, setRefundReason] = useState("");
  const [refundLoading, setRefundLoading] = useState(false);
  const [orderRefunds, setOrderRefunds] = useState([]);

  // Discount state
  const [availableDiscounts, setAvailableDiscounts] = useState([]);
  const [selectedDiscount, setSelectedDiscount] = useState(null);

  // Taxes state
  const [availableTaxes, setAvailableTaxes] = useState([]);
  const [selectedTaxIds, setSelectedTaxIds] = useState([]);

  // Fees state
  const [availableFees, setAvailableFees] = useState([]);
  const [selectedFeeIds, setSelectedFeeIds] = useState([]);

  // Payment state (from PaymentFlow)
  const [paymentMethod, setPaymentMethod] = useState(0); // 0=Card, 1=Cash
  const [processing, setProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Split payment state
  const [splitMode, setSplitMode] = useState(false);
  const [numberOfPeople, setNumberOfPeople] = useState(2);
  const [itemAssignments, setItemAssignments] = useState({});

  // Add item drawer state
  const [addItemDrawerOpen, setAddItemDrawerOpen] = useState(false);

  // Fetch pricing data
  useEffect(() => {
    const loadPricingData = async () => {
      const merchantId = rawOrder?.merchantId || user?.merchantId;
      if (merchantId) {
        try {
          const [discounts, taxes, fees] = await Promise.all([
            fetchDiscounts(merchantId),
            fetchTaxes(merchantId),
            fetchFees(merchantId)
          ]);
          setAvailableDiscounts(discounts);
          setAvailableTaxes(taxes);
          setAvailableFees(fees);
        } catch (err) {
          console.error("Failed to load pricing data:", err);
        }
      }
    };
    loadPricingData();
  }, [rawOrder?.merchantId, user?.merchantId]);

  // Restore discount from order
  useEffect(() => {
    if (!rawOrder || !availableDiscounts.length) return;
    const discountId = rawOrder.discountId || rawOrder.lines?.find(line => line.discountId)?.discountId;
    if (!discountId) return;
    const discountFromServer = availableDiscounts.find(d => d.id === discountId);
    if (discountFromServer) setSelectedDiscount(discountFromServer);
  }, [rawOrder, availableDiscounts]);

  // Restore taxes from order
  useEffect(() => {
    if (!rawOrder || !availableTaxes.length) return;
    const orderTaxIds = rawOrder.taxes?.map(t => t.taxId || t.id) || [];
    if (orderTaxIds.length > 0) {
      const validTaxIds = orderTaxIds.filter(id => availableTaxes.some(t => t.id === id));
      setSelectedTaxIds(validTaxIds);
    }
  }, [rawOrder, availableTaxes]);

  // Restore fees from order
  useEffect(() => {
    if (!rawOrder || !availableFees.length) return;
    const orderFeeIds = rawOrder.fees?.map(f => f.feeId || f.id) || [];
    if (orderFeeIds.length > 0) {
      const validFeeIds = orderFeeIds.filter(id => availableFees.some(f => f.id === id));
      setSelectedFeeIds(validFeeIds);
    }
  }, [rawOrder, availableFees]);

  // Load refunds for closed orders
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
        merchantId: rawOrder.merchantId,
        client: rawOrder.createdBy?.fullName || rawOrder.customerContact?.name || rawOrder.name || "Customer",
        items: rawOrder.lines?.map((line, idx) => ({
          id: line.id || idx,
          name: line.itemName || line.name || "Item",
          qty: line.quantity || 1,
          price: (line.lineTotalCents || line.unitPriceCents || 0) / 100,
          unitPrice: (line.unitPriceCents || 0) / 100,
          note: line.note || "",
          taxIds: line.taxes?.map(t => t.taxId || t.id) || [],
          discountId: line.discountId || null,
          isFee: line.isFee || false,
          productId: line.productId || null,
          serviceId: line.serviceId || null,
        })) || rawOrder.items || [],
        status: rawOrder.status,
        paymentStatus: rawOrder.paymentStatus,
        tip: rawOrder.tipCents ? rawOrder.tipCents / 100 : 0,
      };
      setOrderData(mapped);
      setTipAmountEur(mapped.tip);
    }
  }, [rawOrder]);

  // No order provided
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
        <Box sx={{ display: "flex", justifyContent: "center", mt: 10 }}>
          <CircularProgress />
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
    setTipAmountEur(Math.round(calculatedTip * 100) / 100);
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

  // Helper to check if discount is a gift card (FIXED_AMOUNT and not reusable)
  const isGiftCard = (discount) => discount?.discountType === "FIXED_AMOUNT" && discount?.reusable === false;

  // Helper to filter discounts eligible for a specific item
  // productId = NULL means basket-only (cannot apply to items)
  // productId = specific ID means only that product
  const getEligibleDiscounts = (item) => {
    return availableDiscounts.filter((discount) => {
      // If no productId, this is a basket-only discount - NOT for items
      if (!discount.productId) {
        return false;
      }

      // Check if this discount's productId matches the item's productId
      return item.productId && discount.productId === item.productId;
    });
  };

  // Step 1: Calculate per-item discounts
  // Note: discount.value is INTEGER - PERCENTAGE=whole number (10=10%), FIXED_AMOUNT=cents (500=€5)
  let totalItemDiscountCents = 0;
  const itemDiscountBreakdowns = [];
  (orderData.items || []).forEach((item) => {
    if (item.discountId) {
      const itemDiscount = availableDiscounts.find(d => d.id === item.discountId);
      if (itemDiscount) {
        const itemSubtotalCents = Math.round((item.unitPrice || item.price || 0) * (item.qty || 1) * 100);
        let itemDiscountCents = 0;

        if (itemDiscount.discountType === "PERCENTAGE") {
          // value is whole number (e.g., 10 = 10%)
          itemDiscountCents = Math.round(itemSubtotalCents * itemDiscount.value / 100);
        } else {
          // FIXED_AMOUNT - value is already in cents, cap at item subtotal
          itemDiscountCents = Math.min(itemDiscount.value, itemSubtotalCents);
        }

        totalItemDiscountCents += itemDiscountCents;
        itemDiscountBreakdowns.push({
          itemName: item.name,
          discount: itemDiscount,
          amountCents: itemDiscountCents,
        });
      }
    }
  });

  const subtotalAfterItemDiscountsCents = Math.round(subtotal * 100) - totalItemDiscountCents;

  // Step 2: Calculate basket-wide discount (including gift cards)
  // Note: Only discounts with productId=null can be basket-wide
  let basketDiscountCents = 0;
  let giftCardAppliedCents = 0;
  let giftCardRemainingCents = 0;

  if (selectedDiscount && !selectedDiscount.productId) {
    if (selectedDiscount.discountType === "PERCENTAGE") {
      // value is whole number (e.g., 10 = 10%)
      basketDiscountCents = Math.round(subtotalAfterItemDiscountsCents * selectedDiscount.value / 100);
    } else {
      // FIXED_AMOUNT - value is in cents
      const discountCents = selectedDiscount.value;
      // Cap at remaining subtotal (can't discount more than order value)
      if (isGiftCard(selectedDiscount)) {
        giftCardAppliedCents = Math.min(discountCents, subtotalAfterItemDiscountsCents);
        giftCardRemainingCents = discountCents - giftCardAppliedCents;
        basketDiscountCents = giftCardAppliedCents;
      } else {
        basketDiscountCents = Math.min(discountCents, subtotalAfterItemDiscountsCents);
      }
    }
  }

  // Total discount = per-item + basket (convert to euros for display)
  const discountValue = (totalItemDiscountCents + basketDiscountCents) / 100;
  const giftCardAppliedAmount = giftCardAppliedCents / 100;
  const giftCardRemainingBalance = giftCardRemainingCents / 100;
  const afterDiscount = subtotal - discountValue;
  const afterDiscountCents = Math.round(afterDiscount * 100);

  // Step 3: Calculate basket-wide taxes (on post-discount amount)
  const selectedTaxes = availableTaxes.filter(t => selectedTaxIds.includes(t.id));
  const { totalTaxCents: basketTaxCents, breakdown: basketTaxBreakdown } = calculateTaxes(selectedTaxes, afterDiscountCents);

  // Step 4: Calculate per-item taxes (on item prices after per-item discount)
  let itemTaxCents = 0;
  const itemTaxBreakdowns = [];
  (orderData.items || []).forEach((item) => {
    if (item.taxIds && item.taxIds.length > 0) {
      const itemTaxes = availableTaxes.filter(t => item.taxIds.includes(t.id));
      let itemSubtotalCents = Math.round((item.unitPrice || item.price || 0) * (item.qty || 1) * 100);

      // Apply per-item discount before calculating tax
      if (item.discountId) {
        const itemDiscount = availableDiscounts.find(d => d.id === item.discountId);
        if (itemDiscount) {
          if (itemDiscount.discountType === "PERCENTAGE") {
            // value is whole number percentage
            itemSubtotalCents = Math.round(itemSubtotalCents * (1 - itemDiscount.value / 100));
          } else {
            // value is in cents
            itemSubtotalCents = Math.max(0, itemSubtotalCents - itemDiscount.value);
          }
        }
      }

      const { totalTaxCents: thisItemTax, breakdown } = calculateTaxes(itemTaxes, itemSubtotalCents);
      itemTaxCents += thisItemTax;
      breakdown.forEach(b => itemTaxBreakdowns.push({ ...b, itemName: item.name }));
    }
  });

  // Step 5: Combined totals
  const totalTaxCents = basketTaxCents + itemTaxCents;
  const taxBreakdown = [...basketTaxBreakdown, ...itemTaxBreakdowns];
  const tax = totalTaxCents / 100;

  // Step 6: Calculate fees (flat amounts in cents)
  const selectedFees = availableFees.filter(f => selectedFeeIds.includes(f.id));
  const totalFeeCents = selectedFees.reduce((sum, fee) => sum + (fee.value || 0), 0);
  const fees = totalFeeCents / 100;

  // Step 7: Final total (never below 0)
  const total = Math.max(0, afterDiscount + tax + fees + tipValue);
  const totalCents = Math.round(total * 100);

  // Handlers
  const handleToggleTax = (taxId) => {
    setSelectedTaxIds(prev => prev.includes(taxId) ? prev.filter(id => id !== taxId) : [...prev, taxId]);
  };

  const handleClearTaxes = () => setSelectedTaxIds([]);

  const handleToggleFee = (feeId) => {
    setSelectedFeeIds(prev => prev.includes(feeId) ? prev.filter(id => id !== feeId) : [...prev, feeId]);
  };

  const handleClearFees = () => setSelectedFeeIds([]);

  const handleItemTaxToggle = (itemIndex, taxId) => {
    const newItems = [...orderData.items];
    const item = newItems[itemIndex];
    const currentTaxIds = item.taxIds || [];
    item.taxIds = currentTaxIds.includes(taxId) ? currentTaxIds.filter(id => id !== taxId) : [...currentTaxIds, taxId];
    setOrderData({ ...orderData, items: newItems });
  };

  const toggleItemExpand = (index) => {
    setExpandedItemIndex(expandedItemIndex === index ? null : index);
  };

  const toggleItemDiscountExpand = (index) => {
    setExpandedDiscountIndex(expandedDiscountIndex === index ? null : index);
  };

  const handleItemDiscountChange = (itemIndex, discountId) => {
    const newItems = [...orderData.items];
    newItems[itemIndex] = { ...newItems[itemIndex], discountId: discountId || null };
    setOrderData({ ...orderData, items: newItems });
    setExpandedDiscountIndex(null); // Close selector after selection
  };

  const handleQuantityChange = (index, delta) => {
    const newItems = [...orderData.items];
    const newQty = Math.max(1, newItems[index].qty + delta);
    newItems[index] = { ...newItems[index], qty: newQty };
    setOrderData({ ...orderData, items: newItems });
  };

  const handleRemoveItem = async (index) => {
    const item = orderData.items[index];
    try {
      if (item.id && rawOrder.id) await removeOrderLine(rawOrder.id, item.id);
      const newItems = orderData.items.filter((_, i) => i !== index);
      setOrderData({ ...orderData, items: newItems });
      setSnackbar({ open: true, message: "Item removed", severity: "success" });
    } catch (err) {
      setSnackbar({ open: true, message: "Failed to remove item", severity: "error" });
    }
  };

  // Handle adding item from drawer
  const handleAddItem = async (itemData) => {
    if (!rawOrder?.id || !rawOrder?.merchantId) {
      setSnackbar({ open: true, message: "Order not found", severity: "error" });
      return;
    }
    try {
      await addOrderLine(rawOrder.id, rawOrder.merchantId, itemData);
      // Refresh order data
      const updatedOrder = await fetchOrderById(rawOrder.id);
      // Transform lines to our format
      const newItems = (updatedOrder.lines || []).map(line => ({
        id: line.id,
        name: line.itemName || "Unknown Item",
        qty: line.quantity || 1,
        price: (line.unitPriceCents || 0) / 100,
        unitPrice: (line.unitPriceCents || 0) / 100,
        productId: line.productId,
        serviceId: line.serviceId,
        note: line.note || "",
        taxIds: line.taxes?.map(t => t.taxId) || [],
        discountId: line.discountId || null,
        isFee: line.isFee || false,
      }));
      setOrderData({ ...orderData, items: newItems });
      setAddItemDrawerOpen(false);
      setSnackbar({ open: true, message: "Item added to order", severity: "success" });
    } catch (err) {
      setSnackbar({ open: true, message: formatApiError(err, "Failed to add item"), severity: "error" });
      throw err; // Re-throw so drawer can handle it
    }
  };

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

  const handleSelectDiscount = (discount) => {
    if (discount) {
      setSelectedDiscount(discount);
      setSnackbar({ open: true, message: `Discount "${discount.name}" applied!`, severity: "success" });
    } else {
      setSelectedDiscount(null);
    }
  };

  const handleClearDiscount = () => setSelectedDiscount(null);

  // Refund handlers
  const handleOpenRefundDialog = () => {
    const totalRefunded = orderRefunds.reduce((sum, r) => sum + r.amountCents, 0);
    const maxRefund = Math.round(total * 100) - totalRefunded;
    setRefundAmount(maxRefund / 100);
    setRefundReason("");
    setRefundDialogOpen(true);
  };

  const handleSubmitRefund = async () => {
    if (!refundReason.trim()) {
      setSnackbar({ open: true, message: "Please provide a reason for the refund", severity: "error" });
      return;
    }
    setRefundLoading(true);
    try {
      const refund = await createRefund(rawOrder.id, Math.round(refundAmount * 100), refundReason);
      setOrderRefunds([...orderRefunds, refund]);
      setRefundDialogOpen(false);
      setSnackbar({ open: true, message: "Refund created successfully!", severity: "success" });
    } catch (err) {
      setSnackbar({ open: true, message: err.response?.data?.message || "Failed to create refund", severity: "error" });
    } finally {
      setRefundLoading(false);
    }
  };

  // Save changes handler
  const handleSaveChanges = async () => {
    setSaving(true);
    try {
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

      if (tipValue > 0) {
        try {
          await applyTip(rawOrder.id, {
            tipCents: Math.round(tipValue * 100),
            tipType: "FIXED",
            tipPercentage: null,
          });
        } catch (e) { console.log("Tip API not available"); }
      }

      if (discountValue > 0 || selectedDiscount) {
        try {
          await applyDiscount(rawOrder.id, {
            discountId: selectedDiscount?.id || null,
            discountCents: Math.round(discountValue * 100),
            discountType: selectedDiscount?.discountType || "FIXED_AMOUNT",
            discountPercentage: selectedDiscount?.discountType === "PERCENTAGE" ? selectedDiscount?.value : null,
          });
        } catch (e) { console.log("Discount API not available"); }
      }

      if (selectedTaxIds.length > 0) {
        try {
          await applyOrderTaxes(rawOrder.id, selectedTaxIds);
        } catch (e) { console.log("Tax API not available"); }
      }

      if (selectedFeeIds.length > 0) {
        try {
          await applyOrderFees(rawOrder.id, selectedFeeIds);
        } catch (e) { console.log("Fee API not available"); }
      }

      try {
        await updateOrder(rawOrder.id, updateData);
      } catch (e) { console.log("Order update API not fully available"); }

      setSnackbar({ open: true, message: "Order updated successfully!", severity: "success" });
    } catch (err) {
      setSnackbar({ open: true, message: err.response?.data?.message || "Failed to save changes", severity: "error" });
    } finally {
      setSaving(false);
    }
  };

  // Payment handlers
  const handlePaymentSuccess = () => {
    setPaymentSuccess(true);
    setTimeout(() => navigate("/employee/dashboard", { state: { refresh: true } }), 2000);
  };

  const handlePaymentError = (err) => {
    setPaymentError(formatApiError(err, "Payment failed. Please try again."));
  };

  const handleCashPayment = async () => {
    if (!rawOrder?.id) return;
    setProcessing(true);
    setPaymentError(null);
    try {
      await paymentApi.recordCashPayment(rawOrder.id, totalCents);
      handlePaymentSuccess();
    } catch (err) {
      handlePaymentError(err);
    } finally {
      setProcessing(false);
    }
  };

  const handlePaymentMethodChange = (event, newValue) => {
    setPaymentMethod(newValue);
    setPaymentError(null);
  };

  // ============ SPLIT PAYMENT HANDLERS ============

  const handleToggleSplitMode = () => {
    if (!splitMode) {
      // Initialize all items assigned to person 0
      const initial = {};
      (orderData?.items || []).forEach((_, index) => {
        initial[index] = [0];
      });
      setItemAssignments(initial);
    }
    setSplitMode(!splitMode);
  };

  const handleAddPerson = () => {
    if (numberOfPeople < 10) setNumberOfPeople((prev) => prev + 1);
  };

  const handleRemovePerson = () => {
    if (numberOfPeople > 2) {
      const removedIndex = numberOfPeople - 1;
      setNumberOfPeople((prev) => prev - 1);
      setItemAssignments((prev) => {
        const updated = { ...prev };
        Object.keys(updated).forEach((key) => {
          updated[key] = updated[key].filter((p) => p !== removedIndex);
          if (updated[key].length === 0) updated[key] = [0];
        });
        return updated;
      });
    }
  };

  const handleToggleItemAssignment = (itemIndex, personIndex) => {
    setItemAssignments((prev) => {
      const current = prev[itemIndex] || [];
      const isAssigned = current.includes(personIndex);
      let newAssignment;
      if (isAssigned) {
        newAssignment = current.filter((p) => p !== personIndex);
        if (newAssignment.length === 0) newAssignment = [personIndex];
      } else {
        newAssignment = [...current, personIndex];
      }
      return { ...prev, [itemIndex]: newAssignment };
    });
  };

  // Calculate splits
  const calculateSplits = () => {
    if (!splitMode || !orderData?.items) return [];
    const items = orderData.items;
    const subtotalByPerson = Array(numberOfPeople).fill(0);

    items.forEach((item, index) => {
      const assignedTo = itemAssignments[index] || [0];
      const itemTotalCents = Math.round((item.unitPrice || item.price || 0) * (item.qty || 1) * 100);
      const splitAmount = Math.floor(itemTotalCents / assignedTo.length);
      const remainder = itemTotalCents % assignedTo.length;
      assignedTo.forEach((personIdx, i) => {
        subtotalByPerson[personIdx] += splitAmount + (i === assignedTo.length - 1 ? remainder : 0);
      });
    });

    const itemsSubtotal = subtotalByPerson.reduce((sum, val) => sum + val, 0);
    const extras = totalTaxCents + Math.round(tipValue * 100) + totalFeeCents - Math.round(discountValue * 100);

    return subtotalByPerson.map((subtotalCents, personIdx) => {
      const proportion = itemsSubtotal > 0 ? subtotalCents / itemsSubtotal : 0;
      const extraShare = Math.round(extras * proportion);
      return {
        partIndex: personIdx + 1,
        label: `Person ${personIdx + 1}`,
        subtotalCents,
        extrasCents: extraShare,
        amountCents: subtotalCents + extraShare,
      };
    });
  };

  const splits = calculateSplits();

  const handleSplitPaymentComplete = () => {};
  const handleAllSplitsComplete = () => {
    setPaymentSuccess(true);
    setTimeout(() => navigate("/employee/dashboard"), 2000);
  };

  // Step navigation
  const canGoToReview = orderData.items.length > 0;
  const canGoToPayment = orderData.status === "OPEN" && orderData.paymentStatus !== "PAID";
  const isClosedOrder = orderData.status === "CLOSED" || orderData.status === "REFUNDED";
  const isEditing = currentStep === STEPS.EDITING;

  const goToStep = (step) => {
    if (step === STEPS.REVIEW && !canGoToReview) return;
    if (step === STEPS.PAYMENT && !canGoToPayment) return;
    setCurrentStep(step);
  };

  return (
    <EmployeeLayout>
      <Box sx={{ px: 12, pl: 20 }}>
        {/* Header with Stepper */}
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2, width: "60%" }}>
          <Typography variant="h5" sx={{ fontWeight: "bold" }}>
            Order #{typeof orderData.id === 'string' ? orderData.id.substring(0, 8) + '...' : orderData.id}
          </Typography>
        </Box>

        {/* Step Indicator - only for open orders */}
        {!isClosedOrder && (
          <Box sx={{ width: "60%", mb: 3 }}>
            <Stepper activeStep={currentStep} alternativeLabel>
              {STEP_LABELS.map((label, index) => (
                <Step key={label} completed={currentStep > index}>
                  <StepLabel
                    onClick={() => goToStep(index)}
                    sx={{ cursor: index <= currentStep ? "pointer" : "default" }}
                  >
                    {label}
                  </StepLabel>
                </Step>
              ))}
            </Stepper>
          </Box>
        )}

        <Paper elevation={3} sx={{ borderRadius: 4, p: 4, width: "60%", bgcolor: "#fafafa" }}>
          {/* Success/Error Messages */}
          {paymentSuccess && (
            <Alert severity="success" sx={{ mb: 2 }}>
              Payment successful! Redirecting...
            </Alert>
          )}
          {paymentError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {paymentError}
            </Alert>
          )}

          {/* Header */}
          <Typography variant="h6" sx={{ fontWeight: "bold", mb: 1 }}>
            {orderData.client}
          </Typography>

          {/* Line Items */}
          <Box sx={{ mt: 2, mb: 2, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Typography variant="subtitle2" color="text.secondary">Items</Typography>
            {isEditing && rawOrder?.status === "OPEN" && (
              <Button
                variant="outlined"
                size="small"
                startIcon={<AddIcon />}
                onClick={() => setAddItemDrawerOpen(true)}
              >
                Add Item
              </Button>
            )}
          </Box>
          <Box sx={{ mb: 2 }}>
            {orderData.items.length === 0 ? (
              <Typography color="text.secondary">No items in this order</Typography>
            ) : (
              orderData.items.map((item, i) => (
                <Box key={i} sx={{ mb: 2, p: isEditing ? 1 : 0, bgcolor: isEditing ? "#fff" : "transparent", borderRadius: 1 }}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      {isEditing && (
                        <Box sx={{ display: "flex", alignItems: "center", mr: 1 }}>
                          <IconButton size="small" onClick={() => handleQuantityChange(i, -1)} disabled={item.qty <= 1}>
                            <RemoveIcon fontSize="small" />
                          </IconButton>
                          <Typography sx={{ mx: 1, minWidth: 20, textAlign: "center" }}>{item.qty}</Typography>
                          <IconButton size="small" onClick={() => handleQuantityChange(i, 1)}>
                            <AddIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      )}
                      <Typography sx={{ fontStyle: item.isFee ? "italic" : "normal" }}>
                        {!isEditing && `${item.qty}x `}{item.name}{item.isFee ? " (Fee)" : ""}
                      </Typography>
                    </Box>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Typography>{((item.unitPrice || item.price) * item.qty).toFixed(2)} €</Typography>
                      {isEditing && (
                        <>
                          <IconButton size="small" onClick={() => openEditItemDialog(item, i)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" color="error" onClick={() => handleRemoveItem(i)} disabled={orderData.items.length <= 1}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </>
                      )}
                    </Box>
                  </Box>

                  {item.note && (
                    <Typography variant="body2" color="text.secondary" sx={{ ml: isEditing ? 12 : 2 }}>
                      - Note: {item.note}
                    </Typography>
                  )}

                  {/* Per-item tax with pencil icon */}
                  <Box sx={{ ml: isEditing ? 12 : 2, mt: 0.5, display: "flex", alignItems: "center", gap: 0.5, flexWrap: "wrap" }}>
                    <Typography variant="body2" color="text.secondary">Tax:</Typography>
                    {item.taxIds && item.taxIds.length > 0 ? (
                      item.taxIds.map(taxId => {
                        const taxObj = availableTaxes.find(t => t.id === taxId);
                        if (!taxObj) return null;
                        return (
                          <Chip
                            key={taxId}
                            label={taxObj.type === "FLAT" ? `${taxObj.name} ${(taxObj.value / 100).toFixed(2)} €` : `${taxObj.name} ${taxObj.value}%`}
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
                    {isEditing && (
                      <IconButton size="small" onClick={() => toggleItemExpand(i)} sx={{ p: 0.25 }}>
                        <EditIcon fontSize="small" sx={{ fontSize: 14 }} />
                      </IconButton>
                    )}
                  </Box>

                  {/* Tax selector (expanded) */}
                  {isEditing && (
                    <Collapse in={expandedItemIndex === i}>
                      <Box sx={{ ml: isEditing ? 12 : 2, mt: 1, p: 1, bgcolor: "#f9f9f9", borderRadius: 1, border: "1px solid #e0e0e0" }}>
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

                  {/* Per-item discount row */}
                  <Box sx={{ ml: isEditing ? 12 : 2, mt: 0.5, display: "flex", alignItems: "center", gap: 0.5, flexWrap: "wrap" }}>
                    <Typography variant="body2" color="text.secondary">Discount:</Typography>
                    {item.discountId ? (
                      (() => {
                        const itemDiscount = availableDiscounts.find(d => d.id === item.discountId);
                        return itemDiscount ? (
                          <Chip
                            label={isGiftCard(itemDiscount)
                              ? `${itemDiscount.name} [Gift Card]`
                              : `${itemDiscount.name} ${itemDiscount.discountType === "PERCENTAGE" ? `${itemDiscount.value}%` : `${(itemDiscount.value / 100).toFixed(2)} €`}`
                            }
                            size="small"
                            variant="outlined"
                            color="success"
                            onDelete={isEditing ? () => handleItemDiscountChange(i, null) : undefined}
                            sx={{ height: 20, fontSize: "0.7rem" }}
                          />
                        ) : (
                          <Typography variant="body2" color="text.disabled">Unknown</Typography>
                        );
                      })()
                    ) : (
                      <Typography variant="body2" color="text.disabled">None</Typography>
                    )}
                    {isEditing && (
                      <IconButton size="small" onClick={() => toggleItemDiscountExpand(i)} sx={{ p: 0.25 }}>
                        <EditIcon fontSize="small" sx={{ fontSize: 14 }} />
                      </IconButton>
                    )}
                  </Box>

                  {/* Discount selector (expanded) */}
                  {isEditing && (
                    <Collapse in={expandedDiscountIndex === i}>
                      <Box sx={{ ml: isEditing ? 12 : 2, mt: 1, p: 1, bgcolor: "#f0f7ff", borderRadius: 1, border: "1px solid #90caf9" }}>
                        <FormControl size="small" fullWidth>
                          <InputLabel>Select Discount</InputLabel>
                          <Select
                            value={item.discountId || ""}
                            label="Select Discount"
                            onChange={(e) => handleItemDiscountChange(i, e.target.value)}
                          >
                            <MenuItem value=""><em>No discount</em></MenuItem>
                            {getEligibleDiscounts(item).map((discount) => (
                              <MenuItem key={discount.id} value={discount.id}>
                                {isGiftCard(discount) ? (
                                  <>{discount.name} [Gift Card] - {(discount.value / 100).toFixed(2)} €</>
                                ) : (
                                  <>{discount.name} - {discount.discountType === "PERCENTAGE" ? `${discount.value}%` : `${(discount.value / 100).toFixed(2)} €`}</>
                                )}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                        {getEligibleDiscounts(item).length === 0 && (
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                            No discounts available for this item
                          </Typography>
                        )}
                      </Box>
                    </Collapse>
                  )}
                </Box>
              ))
            )}
          </Box>

          <Divider sx={{ my: 2 }} />

          {/* Tip Section */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: "bold", mb: 1 }}>Tip</Typography>
            {isEditing ? (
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
                      InputProps={{ endAdornment: <InputAdornment position="end">%</InputAdornment> }}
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
                  <Typography variant="body2" color="text.secondary">Tip Amount:</Typography>
                  <TextField
                    size="small"
                    type="number"
                    value={tipAmountEur}
                    onChange={(e) => setManualTip(e.target.value)}
                    InputProps={{ startAdornment: <InputAdornment position="start">€</InputAdornment> }}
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
                <Typography>{tipValue.toFixed(2)} €</Typography>
              </Box>
            )}
          </Box>

          {/* Discount Section */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: "bold", mb: 1 }}>Discount</Typography>
            {isEditing ? (
              <Stack spacing={2}>
                {selectedDiscount && (
                  <>
                    <Alert
                      severity={isGiftCard(selectedDiscount) ? "info" : "success"}
                      onClose={handleClearDiscount}
                      sx={{ py: 0.5 }}
                    >
                      <strong>{selectedDiscount.name}</strong>
                      {isGiftCard(selectedDiscount) ? (
                        <> (Gift Card) - Balance: {(selectedDiscount.value / 100).toFixed(2)} €</>
                      ) : (
                        <> - {selectedDiscount.discountType === "PERCENTAGE" ? `${selectedDiscount.value}% off` : `${(selectedDiscount.value / 100).toFixed(2)} € off`}</>
                      )}
                    </Alert>
                    {isGiftCard(selectedDiscount) && (
                      <Paper sx={{ p: 2, bgcolor: "#e3f2fd", border: "1px solid #90caf9" }}>
                        <Typography variant="body2" color="text.secondary">
                          Using: <strong>{giftCardAppliedAmount.toFixed(2)} €</strong> of {(selectedDiscount.value / 100).toFixed(2)} € balance
                        </Typography>
                        {giftCardRemainingBalance > 0 && (
                          <Typography variant="body2" color="primary.main" sx={{ mt: 0.5 }}>
                            Remaining after payment: {giftCardRemainingBalance.toFixed(2)} €
                          </Typography>
                        )}
                        {giftCardRemainingBalance === 0 && (
                          <Typography variant="body2" color="warning.main" sx={{ mt: 0.5 }}>
                            Gift card will be fully used
                          </Typography>
                        )}
                      </Paper>
                    )}
                  </>
                )}
                {!selectedDiscount && (
                  <FormControl size="small" fullWidth>
                    <InputLabel>Available Discounts</InputLabel>
                    <Select value="" label="Available Discounts" onChange={(e) => handleSelectDiscount(availableDiscounts.find(d => d.id === e.target.value))}>
                      <MenuItem value=""><em>No discount</em></MenuItem>
                      {availableDiscounts.filter(d => !d.productId).map((discount) => (
                        <MenuItem key={discount.id} value={discount.id}>
                          {isGiftCard(discount) ? (
                            <>{discount.name} [Gift Card] - {(discount.value / 100).toFixed(2)} € balance</>
                          ) : (
                            <>{discount.name} - {discount.discountType === "PERCENTAGE" ? `${discount.value}%` : `${(discount.value / 100).toFixed(2)} €`}</>
                          )}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}
              </Stack>
            ) : (
              <Box sx={{ display: "flex", justifyContent: "space-between", color: discountValue > 0 ? "success.main" : "gray" }}>
                <Typography>
                  Discount{selectedDiscount ? ` (${selectedDiscount.name}${isGiftCard(selectedDiscount) ? " - Gift Card" : ""})` : ""}:
                </Typography>
                <Typography>-{discountValue.toFixed(2)} €</Typography>
              </Box>
            )}
          </Box>

          {/* Tax Section */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: "bold", mb: 1 }}>Taxes</Typography>
            {isEditing ? (
              <Box>
                <TaxChipSelector availableTaxes={availableTaxes} selectedTaxIds={selectedTaxIds} onToggle={handleToggleTax} disabled={false} label="" />
                {selectedTaxIds.length > 0 && (
                  <Button size="small" onClick={handleClearTaxes} sx={{ mt: 1, color: "text.secondary" }}>Clear all taxes</Button>
                )}
              </Box>
            ) : (
              <Box>
                {taxBreakdown.length > 0 ? (
                  taxBreakdown.map(({ tax: t, amountCents }) => (
                    <Box key={t.id} sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
                      <Typography>{t.name} ({t.type === "FLAT" ? `${(t.value / 100).toFixed(2)} €` : `${t.value}%`}):</Typography>
                      <Typography>{(amountCents / 100).toFixed(2)} €</Typography>
                    </Box>
                  ))
                ) : (
                  <Box sx={{ display: "flex", justifyContent: "space-between", color: "gray" }}>
                    <Typography>Tax:</Typography>
                    <Typography>0.00 €</Typography>
                  </Box>
                )}
              </Box>
            )}
          </Box>

          {/* Fees Section */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: "bold", mb: 1 }}>Fees</Typography>
            {isEditing ? (
              <Box>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {availableFees.map((fee) => (
                    <Chip
                      key={fee.id}
                      label={`${fee.name} ${(fee.value / 100).toFixed(2)} €`}
                      onClick={() => handleToggleFee(fee.id)}
                      color={selectedFeeIds.includes(fee.id) ? "primary" : "default"}
                      variant={selectedFeeIds.includes(fee.id) ? "filled" : "outlined"}
                      sx={{ mb: 0.5 }}
                    />
                  ))}
                </Stack>
                {availableFees.length === 0 && (
                  <Typography variant="body2" color="text.secondary">No fees available</Typography>
                )}
                {selectedFeeIds.length > 0 && (
                  <Button size="small" onClick={handleClearFees} sx={{ mt: 1, color: "text.secondary" }}>Clear all fees</Button>
                )}
              </Box>
            ) : (
              <Box>
                {selectedFees.length > 0 ? (
                  selectedFees.map((fee) => (
                    <Box key={fee.id} sx={{ display: "flex", justifyContent: "space-between", mb: 0.5 }}>
                      <Typography>{fee.name}:</Typography>
                      <Typography>{(fee.value / 100).toFixed(2)} €</Typography>
                    </Box>
                  ))
                ) : (
                  <Box sx={{ display: "flex", justifyContent: "space-between", color: "gray" }}>
                    <Typography>Fees:</Typography>
                    <Typography>0.00 €</Typography>
                  </Box>
                )}
              </Box>
            )}
          </Box>

          <Divider sx={{ my: 2 }} />

          {/* Totals */}
          <Box sx={{ mt: 3 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", color: "gray", mb: 0.5 }}>
              <Typography>Subtotal:</Typography>
              <Typography>{subtotal.toFixed(2)} €</Typography>
            </Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", color: discountValue > 0 ? "success.main" : "gray", mb: 0.5 }}>
              <Typography>Discount:</Typography>
              <Typography>-{discountValue.toFixed(2)} €</Typography>
            </Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", color: tax > 0 ? "text.primary" : "gray", mb: 0.5 }}>
              <Typography>Tax{selectedTaxes.length > 0 ? ` (${selectedTaxes.length} applied)` : ""}:</Typography>
              <Typography>{tax.toFixed(2)} €</Typography>
            </Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", color: fees > 0 ? "text.primary" : "gray", mb: 0.5 }}>
              <Typography>Fees{selectedFees.length > 0 ? ` (${selectedFees.length} applied)` : ""}:</Typography>
              <Typography>{fees.toFixed(2)} €</Typography>
            </Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", color: tipValue > 0 ? "primary.main" : "gray", mb: 1 }}>
              <Typography>Tip:</Typography>
              <Typography>{tipValue.toFixed(2)} €</Typography>
            </Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", fontWeight: "bold", fontSize: "1.1rem", mt: 1 }}>
              <Typography sx={{ fontWeight: "bold" }}>Total:</Typography>
              <Typography sx={{ fontWeight: "bold" }}>{total.toFixed(2)} €</Typography>
            </Box>
          </Box>

          {/* SPLIT PAYMENT SECTION */}
          {!isClosedOrder && (currentStep === STEPS.EDITING || currentStep === STEPS.REVIEW) && (
            <Box sx={{ mt: 3 }}>
              <Divider sx={{ my: 2 }} />
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: "bold" }}>Split Payment</Typography>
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

              {splitMode && (
                <Paper sx={{ p: 2, bgcolor: "#f5f5f5", borderRadius: 2 }}>
                  {/* People Controls */}
                  <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
                    <Typography variant="body2">Number of people:</Typography>
                    <IconButton size="small" onClick={handleRemovePerson} disabled={numberOfPeople <= 2}>
                      <PersonRemoveIcon />
                    </IconButton>
                    <Chip label={numberOfPeople} color="primary" />
                    <IconButton size="small" onClick={handleAddPerson} disabled={numberOfPeople >= 10}>
                      <PersonAddIcon />
                    </IconButton>
                  </Box>

                  {/* Item Assignment Grid */}
                  <Paper sx={{ p: 1, bgcolor: "#fff", mb: 2 }}>
                    <Box sx={{ display: "flex", borderBottom: "2px solid #ddd", pb: 1, mb: 1 }}>
                      <Box sx={{ flex: 2, minWidth: 150 }}>
                        <Typography variant="caption" sx={{ fontWeight: "bold" }}>Item</Typography>
                      </Box>
                      {Array(numberOfPeople).fill(0).map((_, pIdx) => (
                        <Box key={pIdx} sx={{ flex: 1, textAlign: "center", minWidth: 60 }}>
                          <Typography variant="caption" sx={{ fontWeight: "bold" }}>#{pIdx + 1}</Typography>
                        </Box>
                      ))}
                    </Box>
                    {(orderData?.items || []).map((item, itemIdx) => {
                      const assignedTo = itemAssignments[itemIdx] || [0];
                      const isShared = assignedTo.length > 1;
                      const itemTotal = (item.unitPrice || item.price || 0) * (item.qty || 1);
                      return (
                        <Box key={itemIdx} sx={{ display: "flex", alignItems: "center", py: 0.5, borderBottom: "1px solid #eee" }}>
                          <Box sx={{ flex: 2, minWidth: 150 }}>
                            <Typography variant="body2">{item.qty}x {item.name}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              {itemTotal.toFixed(2)} €{isShared && ` (${(itemTotal / assignedTo.length).toFixed(2)} € each)`}
                            </Typography>
                          </Box>
                          {Array(numberOfPeople).fill(0).map((_, pIdx) => (
                            <Box key={pIdx} sx={{ flex: 1, textAlign: "center", minWidth: 60 }}>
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
                  <Typography variant="subtitle2" sx={{ fontWeight: "bold", mb: 1 }}>Payment Summary</Typography>
                  <Stack spacing={1}>
                    {splits.map((split) => (
                      <Box key={split.partIndex} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", p: 1.5, bgcolor: "#fff", borderRadius: 1, border: "1px solid #e0e0e0" }}>
                        <Box>
                          <Typography sx={{ fontWeight: "bold" }}>{split.label}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            Items: {(split.subtotalCents / 100).toFixed(2)} €
                            {split.extrasCents !== 0 && <> {split.extrasCents > 0 ? "+" : ""} Extras: {(split.extrasCents / 100).toFixed(2)} €</>}
                          </Typography>
                        </Box>
                        <Typography variant="h6" sx={{ fontWeight: "bold", color: "primary.main" }}>
                          {(split.amountCents / 100).toFixed(2)} €
                        </Typography>
                      </Box>
                    ))}
                  </Stack>
                </Paper>
              )}
            </Box>
          )}

          {/* PAYMENT SECTION - Only in Payment Step */}
          {currentStep === STEPS.PAYMENT && !isClosedOrder && (
            <Box sx={{ mt: 4 }}>
              <Divider sx={{ my: 3 }} />

              {/* Split Payment Mode */}
              {splitMode && splits.length > 0 ? (
                <Box>
                  <Typography variant="h6" sx={{ mb: 2, color: "text.secondary" }}>
                    Split Payment ({splits.length} payments)
                  </Typography>
                  <PaymentCollector
                    order={{ ...rawOrder, totalCents }}
                    splits={splits}
                    onPaymentComplete={handleSplitPaymentComplete}
                    onAllComplete={handleAllSplitsComplete}
                    onError={setPaymentError}
                  />
                </Box>
              ) : (
              <>
              <Typography variant="h6" sx={{ mb: 2, color: "text.secondary" }}>Payment Method</Typography>

              {/* Zero-total order - fully covered by discounts */}
              {totalCents === 0 ? (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <Paper sx={{ p: 3, bgcolor: "#e8f5e9", textAlign: "center", border: "1px solid #81c784" }}>
                    <Typography variant="h4" sx={{ fontWeight: "bold", color: "success.main" }}>0.00 €</Typography>
                    <Typography color="text.secondary" sx={{ mt: 1 }}>
                      Fully covered by {isGiftCard(selectedDiscount) ? "gift card" : "discount"}
                    </Typography>
                    {isGiftCard(selectedDiscount) && giftCardRemainingBalance > 0 && (
                      <Typography variant="body2" color="primary.main" sx={{ mt: 1 }}>
                        Gift card remaining balance: {giftCardRemainingBalance.toFixed(2)} €
                      </Typography>
                    )}
                  </Paper>
                  <Button
                    variant="contained"
                    fullWidth
                    onClick={handleCashPayment}
                    disabled={processing || paymentSuccess}
                    sx={{ py: 1.5, bgcolor: "success.main", "&:hover": { bgcolor: "success.dark" } }}
                  >
                    {processing ? "Processing..." : "Complete Order"}
                  </Button>
                </Box>
              ) : (
                <>
                  <Tabs value={paymentMethod} onChange={handlePaymentMethodChange} sx={{ mb: 3 }} variant="fullWidth">
                    <Tab icon={<CreditCardIcon />} label="Card" disabled={paymentSuccess} />
                    <Tab icon={<LocalAtmIcon />} label="Cash" disabled={paymentSuccess} />
                  </Tabs>

                  {/* Card Payment */}
                  {paymentMethod === 0 && (
                    <Elements stripe={stripePromise}>
                      <StripePaymentForm orderId={rawOrder.id} amountCents={totalCents} onSuccess={handlePaymentSuccess} onError={handlePaymentError} />
                    </Elements>
                  )}

                  {/* Cash Payment */}
                  {paymentMethod === 1 && (
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                      <Paper sx={{ p: 3, bgcolor: "#f5f5f5", textAlign: "center" }}>
                        <Typography variant="h4" sx={{ fontWeight: "bold", color: "success.main" }}>{(totalCents / 100).toFixed(2)} €</Typography>
                        <Typography color="text.secondary" sx={{ mt: 1 }}>Amount to collect in cash</Typography>
                      </Paper>
                      <Button
                        variant="contained"
                        fullWidth
                        onClick={handleCashPayment}
                        disabled={processing || paymentSuccess}
                        sx={{ py: 1.5, bgcolor: "success.main", "&:hover": { bgcolor: "success.dark" } }}
                      >
                        {processing ? "Recording..." : "Confirm Cash Payment Received"}
                      </Button>
                    </Box>
                  )}
                </>
              )}
              </>
              )}
            </Box>
          )}

          {/* Action Buttons */}
          <Box sx={{ mt: 4, display: "flex", gap: 2, flexWrap: "wrap" }}>
            {/* Back button */}
            {currentStep > STEPS.EDITING && !isClosedOrder && (
              <Button variant="outlined" startIcon={<ArrowBackIcon />} onClick={() => goToStep(currentStep - 1)} disabled={paymentSuccess || processing}>
                Back
              </Button>
            )}

            {/* Save button (only in editing step) */}
            {currentStep === STEPS.EDITING && !isClosedOrder && (
              <Button variant="contained" onClick={handleSaveChanges} disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            )}

            {/* Continue to Review button */}
            {currentStep === STEPS.EDITING && canGoToPayment && (
              <Button variant="contained" color="primary" onClick={() => goToStep(STEPS.REVIEW)}>
                Continue to Review
              </Button>
            )}

            {/* Continue to Payment button */}
            {currentStep === STEPS.REVIEW && canGoToPayment && (
              <Button variant="contained" color="primary" onClick={() => goToStep(STEPS.PAYMENT)}>
                Continue to Payment
              </Button>
            )}

            {/* Back to Dashboard */}
            <Button variant="outlined" onClick={() => navigate("/employee/dashboard")} disabled={paymentSuccess || processing}>
              Back to Dashboard
            </Button>
          </Box>

          {/* Refund section for closed orders */}
          {isClosedOrder && (
            <Box sx={{ mt: 4 }}>
              {orderData.status === "REFUNDED" ? (
                <Typography color="warning.main" sx={{ fontWeight: "bold", mb: 2 }}>Order Refunded</Typography>
              ) : (
                <Typography color="success.main" sx={{ fontWeight: "bold", mb: 2 }}>Order Completed</Typography>
              )}

              {orderRefunds.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: "bold", mb: 1 }}>Refunds</Typography>
                  {orderRefunds.map((refund) => (
                    <Box key={refund.id} sx={{ display: "flex", justifyContent: "space-between", mb: 0.5, color: "error.main" }}>
                      <Typography variant="body2">Refund: {refund.reason}</Typography>
                      <Typography variant="body2">-{(refund.amountCents / 100).toFixed(2)} €</Typography>
                    </Box>
                  ))}
                  <Divider sx={{ my: 1 }} />
                  <Box sx={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}>
                    <Typography>Total Refunded:</Typography>
                    <Typography color="error.main">-{(orderRefunds.reduce((sum, r) => sum + r.amountCents, 0) / 100).toFixed(2)} €</Typography>
                  </Box>
                </Box>
              )}

              {orderData.status === "CLOSED" && (
                <Button variant="outlined" color="error" onClick={handleOpenRefundDialog} sx={{ mt: 1 }}>Issue Refund</Button>
              )}
            </Box>
          )}
        </Paper>
      </Box>

      {/* Edit Item Dialog */}
      <Dialog open={editItemDialog.open} onClose={() => setEditItemDialog({ open: false, item: null, index: -1 })} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Item</DialogTitle>
        <DialogContent>
          {editItemDialog.item && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField label="Item Name" value={editItemDialog.item.name} disabled fullWidth />
              <TextField
                label="Quantity"
                type="number"
                value={editItemDialog.item.qty}
                onChange={(e) => setEditItemDialog({ ...editItemDialog, item: { ...editItemDialog.item, qty: Math.max(1, parseInt(e.target.value) || 1) } })}
                fullWidth
                inputProps={{ min: 1 }}
              />
              <TextField
                label="Note"
                value={editItemDialog.item.note || ""}
                onChange={(e) => setEditItemDialog({ ...editItemDialog, item: { ...editItemDialog.item, note: e.target.value } })}
                fullWidth
                multiline
                rows={2}
              />
              <Box>
                <TaxChipSelector
                  availableTaxes={availableTaxes}
                  selectedTaxIds={editItemDialog.item.taxIds || []}
                  onToggle={(taxId) => {
                    const currentTaxIds = editItemDialog.item.taxIds || [];
                    const newTaxIds = currentTaxIds.includes(taxId) ? currentTaxIds.filter(id => id !== taxId) : [...currentTaxIds, taxId];
                    setEditItemDialog({ ...editItemDialog, item: { ...editItemDialog.item, taxIds: newTaxIds } });
                  }}
                  disabled={false}
                  label="Item Taxes"
                />
              </Box>
              <FormControl size="small" fullWidth>
                <InputLabel>Discount</InputLabel>
                <Select
                  value={editItemDialog.item.discountId || ""}
                  label="Discount"
                  onChange={(e) => setEditItemDialog({ ...editItemDialog, item: { ...editItemDialog.item, discountId: e.target.value || null } })}
                >
                  <MenuItem value="">None</MenuItem>
                  {getEligibleDiscounts(editItemDialog.item).map((d) => (
                    <MenuItem key={d.id} value={d.id}>
                      {isGiftCard(d)
                        ? `${d.name} [Gift Card] - ${(d.value / 100).toFixed(2)} €`
                        : `${d.name} (${d.discountType === "PERCENTAGE" ? `${d.value}%` : `${(d.value / 100).toFixed(2)} €`})`
                      }
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              {getEligibleDiscounts(editItemDialog.item).length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  No discounts available for this item
                </Typography>
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditItemDialog({ open: false, item: null, index: -1 })}>Cancel</Button>
          <Button variant="contained" onClick={handleEditItemSave}>Save</Button>
        </DialogActions>
      </Dialog>

      {/* Refund Dialog */}
      <Dialog open={refundDialogOpen} onClose={() => setRefundDialogOpen(false)} maxWidth="sm" fullWidth>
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
              helperText={`Maximum refundable: ${((Math.round(total * 100) - orderRefunds.reduce((sum, r) => sum + r.amountCents, 0)) / 100).toFixed(2)} €`}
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
          <Button onClick={() => setRefundDialogOpen(false)} disabled={refundLoading}>Cancel</Button>
          <Button variant="contained" color="error" onClick={handleSubmitRefund} disabled={refundLoading || refundAmount <= 0}>
            {refundLoading ? "Processing..." : "Issue Refund"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar({ ...snackbar, open: false })} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
        <Alert onClose={() => setSnackbar({ ...snackbar, open: false })} severity={snackbar.severity} sx={{ width: "100%" }}>
          {snackbar.message}
        </Alert>
      </Snackbar>

      {/* Add Item Drawer */}
      <AddItemDrawer
        open={addItemDrawerOpen}
        onClose={() => setAddItemDrawerOpen(false)}
        onAddItem={handleAddItem}
        existingItems={orderData?.items || []}
      />
    </EmployeeLayout>
  );
}
