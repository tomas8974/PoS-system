import React, { useState, useEffect } from "react";
import {
  Typography,
  Box,
  Button,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper,
  IconButton,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  Alert,
  CircularProgress,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Switch,
  Tabs,
  Tab,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import SearchIcon from "@mui/icons-material/Search";
import AdminLayout from "../../components/layout/AdminLayout";
import MerchantSelector from "../../components/common/MerchantSelector";
import { useAuth } from "../../context/AuthContext";
import discountApi from "../../api/discountApi";
import { formatApiError } from "../../utils/errorUtils";

export default function DiscountManagement() {
  const { user } = useAuth();

  // MANAGER uses their own merchantId, ADMIN/SUPER_ADMIN can select
  const isManager = user?.role === "MANAGER";
  const [selectedMerchantId, setSelectedMerchantId] = useState(
    isManager ? user?.merchantId : ""
  );

  // If manager, auto-set their merchant ID
  useEffect(() => {
    if (isManager && user?.merchantId) {
      setSelectedMerchantId(user.merchantId);
    }
  }, [isManager, user?.merchantId]);

  // Tab state (0 = All, 1 = Discounts, 2 = Gift Cards)
  const [tabValue, setTabValue] = useState(0);

  // Data state
  const [discounts, setDiscounts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Modal states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [balanceDialogOpen, setBalanceDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedDiscount, setSelectedDiscount] = useState(null);
  const [saving, setSaving] = useState(false);

  // Snackbar state
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    discountType: "PERCENTAGE",
    value: "",
    reusable: true,
    effectiveTo: "",
  });

  // Balance check state
  const [balanceCheckCode, setBalanceCheckCode] = useState("");
  const [balanceResult, setBalanceResult] = useState(null);
  const [checkingBalance, setCheckingBalance] = useState(false);

  // Helper to identify gift cards
  const isGiftCard = (d) => d.discountType === "FIXED_AMOUNT" && !d.reusable;

  // Filter discounts based on tab
  const filteredDiscounts = discounts.filter((d) => {
    if (tabValue === 0) return true; // All
    if (tabValue === 1) return !isGiftCard(d); // Regular discounts
    if (tabValue === 2) return isGiftCard(d); // Gift cards
    return true;
  });

  // Fetch discounts when merchant changes
  useEffect(() => {
    if (!selectedMerchantId) {
      setDiscounts([]);
      return;
    }

    const loadDiscounts = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await discountApi.getDiscounts(selectedMerchantId);
        setDiscounts(data);
      } catch (err) {
        console.error("Failed to fetch discounts:", err);
        setError(formatApiError(err, "Unable to load discounts."));
      } finally {
        setLoading(false);
      }
    };

    loadDiscounts();
  }, [selectedMerchantId]);

  // Handlers
  const handleCreate = () => {
    if (!selectedMerchantId) {
      setSnackbar({ open: true, message: "Please select a business first", severity: "warning" });
      return;
    }
    setFormData({
      name: "",
      code: "",
      discountType: "PERCENTAGE",
      value: "",
      reusable: true,
      effectiveTo: "",
    });
    setCreateDialogOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value, checked, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSaveCreate = async () => {
    if (!selectedMerchantId) return;

    setSaving(true);
    try {
      const data = {
        name: formData.name || `${formData.reusable ? "Discount" : "Gift Card"} ${formData.code}`,
        code: formData.code.toUpperCase(),
        discountType: formData.discountType,
        value: parseFloat(formData.value),
        reusable: formData.reusable,
        effectiveTo: formData.effectiveTo || null,
      };
      const newDiscount = await discountApi.createDiscount(data, selectedMerchantId);
      setDiscounts((prev) => [newDiscount, ...prev]);
      setCreateDialogOpen(false);
      setSnackbar({
        open: true,
        message: `${formData.reusable ? "Discount" : "Gift card"} created successfully!`,
        severity: "success",
      });
    } catch (err) {
      console.error("Failed to create discount:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to create discount."),
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (discount) => {
    setSelectedDiscount(discount);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedDiscount) return;

    setSaving(true);
    try {
      await discountApi.deactivateDiscount(selectedDiscount.id);
      setDiscounts((prev) => prev.filter((d) => d.id !== selectedDiscount.id));
      setDeleteDialogOpen(false);
      setSnackbar({ open: true, message: "Discount deactivated!", severity: "success" });
    } catch (err) {
      console.error("Failed to deactivate discount:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to deactivate discount."),
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCheckBalance = async () => {
    if (!balanceCheckCode || !selectedMerchantId) return;

    setCheckingBalance(true);
    setBalanceResult(null);
    try {
      const result = await discountApi.getBalance(balanceCheckCode, selectedMerchantId);
      setBalanceResult(result);
    } catch (err) {
      console.error("Failed to check balance:", err);
      setBalanceResult({ error: formatApiError(err, "Discount not found.") });
    } finally {
      setCheckingBalance(false);
    }
  };

  const formatValue = (discount) => {
    if (discount.discountType === "PERCENTAGE") {
      return `${discount.value}%`;
    }
    // FIXED_AMOUNT value is stored in cents, convert to euros
    return `${(discount.value / 100)?.toFixed(2) || "0.00"} €`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Never";
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <AdminLayout>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: "bold" }}>
          Discount Management
        </Typography>
        <Box sx={{ display: "flex", gap: 2 }}>
          <Button
            variant="outlined"
            onClick={() => setBalanceDialogOpen(true)}
            startIcon={<SearchIcon />}
            disabled={!selectedMerchantId}
          >
            Check Balance
          </Button>
          <Button
            variant="contained"
            onClick={handleCreate}
            disabled={!selectedMerchantId}
            sx={{
              backgroundColor: "#424242",
              "&:hover": { backgroundColor: "#333333" },
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            Create Discount
          </Button>
        </Box>
      </Box>

      {/* Merchant Selector - Only for ADMIN/SUPER_ADMIN, not MANAGER */}
      {!isManager && (
        <MerchantSelector
          value={selectedMerchantId}
          onChange={setSelectedMerchantId}
          label="Select Business"
        />
      )}

      {selectedMerchantId && (
        <>
          {/* Tabs for filtering */}
          <Tabs
            value={tabValue}
            onChange={(_, newValue) => setTabValue(newValue)}
            sx={{ mb: 2 }}
          >
            <Tab label={`All (${discounts.length})`} />
            <Tab label={`Discounts (${discounts.filter((d) => !isGiftCard(d)).length})`} />
            <Tab label={`Gift Cards (${discounts.filter(isGiftCard).length})`} />
          </Tabs>

          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
              <CircularProgress />
            </Box>
          ) : error ? (
            <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
          ) : (
            <TableContainer
              component={Paper}
              sx={{
                borderRadius: 2,
                boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
                maxHeight: 500,
                overflowY: "auto",
              }}
            >
              <Table stickyHeader>
                <TableHead>
                  <TableRow sx={{ bgcolor: "#f5f5f5" }}>
                    {["Code", "Name", "Type", "Value", "Reusable", "Status", "Expires", "Actions"].map((head) => (
                      <TableCell key={head} sx={{ fontWeight: "bold", color: "text.primary" }}>
                        {head}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredDiscounts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">No discounts found</Typography>
                        <Button variant="outlined" onClick={handleCreate} sx={{ mt: 2 }}>
                          Create First Discount
                        </Button>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredDiscounts.map((discount) => (
                      <TableRow key={discount.id} hover>
                        <TableCell sx={{ fontFamily: "monospace", fontWeight: "bold" }}>
                          {discount.code}
                        </TableCell>
                        <TableCell>{discount.name}</TableCell>
                        <TableCell>
                          <Chip
                            label={isGiftCard(discount) ? "Gift Card" : discount.discountType}
                            color={isGiftCard(discount) ? "secondary" : "primary"}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell sx={{ fontWeight: "bold" }}>{formatValue(discount)}</TableCell>
                        <TableCell>
                          <Chip
                            label={discount.reusable ? "Yes" : "No"}
                            color={discount.reusable ? "success" : "default"}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={discount.isActive ? "Active" : "Inactive"}
                            color={discount.isActive ? "success" : "default"}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>{formatDate(discount.effectiveTo)}</TableCell>
                        <TableCell>
                          <IconButton
                            sx={{ color: "#d32f2f" }}
                            onClick={() => handleDelete(discount)}
                            title="Deactivate"
                            disabled={!discount.isActive}
                          >
                            <DeleteIcon />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </>
      )}

      {/* Create Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Discount</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              label="Code"
              name="code"
              value={formData.code}
              onChange={handleFormChange}
              fullWidth
              required
              placeholder="e.g., SUMMER20 or GIFT50"
              helperText="Unique code for the discount"
            />
            <TextField
              label="Name (optional)"
              name="name"
              value={formData.name}
              onChange={handleFormChange}
              fullWidth
              placeholder="e.g., Summer Sale 20%"
            />
            <FormControl fullWidth>
              <InputLabel>Type</InputLabel>
              <Select
                name="discountType"
                value={formData.discountType}
                label="Type"
                onChange={handleFormChange}
              >
                <MenuItem value="PERCENTAGE">Percentage (%)</MenuItem>
                <MenuItem value="FIXED_AMOUNT">Fixed Amount (€)</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label={formData.discountType === "PERCENTAGE" ? "Discount (%)" : "Value (€)"}
              name="value"
              type="number"
              value={formData.value}
              onChange={handleFormChange}
              fullWidth
              required
              placeholder={formData.discountType === "PERCENTAGE" ? "e.g., 20" : "e.g., 50.00"}
              inputProps={{ min: 0, step: formData.discountType === "PERCENTAGE" ? 1 : 0.01 }}
            />
            <FormControlLabel
              control={
                <Switch
                  name="reusable"
                  checked={formData.reusable}
                  onChange={handleFormChange}
                />
              }
              label={formData.reusable ? "Reusable (can be used multiple times)" : "Gift Card (one-time use, balance depletes)"}
            />
            <TextField
              label="Expires At (optional)"
              name="effectiveTo"
              type="datetime-local"
              value={formData.effectiveTo}
              onChange={handleFormChange}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button
            onClick={handleSaveCreate}
            variant="contained"
            disabled={!formData.code || !formData.value || saving}
          >
            {saving ? "Creating..." : "Create"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Balance Check Dialog */}
      <Dialog
        open={balanceDialogOpen}
        onClose={() => {
          setBalanceDialogOpen(false);
          setBalanceResult(null);
          setBalanceCheckCode("");
        }}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Check Discount / Gift Card Balance</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <Box sx={{ display: "flex", gap: 2 }}>
              <TextField
                label="Discount Code"
                value={balanceCheckCode}
                onChange={(e) => setBalanceCheckCode(e.target.value.toUpperCase())}
                fullWidth
                placeholder="Enter code"
              />
              <Button
                variant="contained"
                onClick={handleCheckBalance}
                disabled={!balanceCheckCode || checkingBalance}
                sx={{ minWidth: 100 }}
              >
                {checkingBalance ? "..." : "Check"}
              </Button>
            </Box>
            {balanceResult && (
              <Paper sx={{ p: 2, bgcolor: balanceResult.error ? "#ffebee" : "#e8f5e9" }}>
                {balanceResult.error ? (
                  <Typography color="error">{balanceResult.error}</Typography>
                ) : (
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Code: {balanceResult.code}
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: "bold", color: "success.main", mt: 1 }}>
                      {balanceResult.discountType === "PERCENTAGE"
                        ? `${balanceResult.balance || 0}%`
                        : `${(balanceResult.balance / 100)?.toFixed(2) || "0.00"} €`}
                    </Typography>
                    <Chip
                      label={balanceResult.isValid ? "Valid" : "Invalid"}
                      color={balanceResult.isValid ? "success" : "error"}
                      size="small"
                      sx={{ mt: 1 }}
                    />
                  </Box>
                )}
              </Paper>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setBalanceDialogOpen(false);
              setBalanceResult(null);
              setBalanceCheckCode("");
            }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Deactivate Discount</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to deactivate "{selectedDiscount?.code}"? This will prevent it from
            being used.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleConfirmDelete} color="error" variant="contained" disabled={saving}>
            {saving ? "Deactivating..." : "Deactivate"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar({ ...snackbar, open: false })}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </AdminLayout>
  );
}
