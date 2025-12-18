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
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import AdminLayout from "../../components/layout/AdminLayout";
import MerchantSelector from "../../components/common/MerchantSelector";
import { useAuth } from "../../context/AuthContext";
import { fetchAllFees, createFee, updateFee, deactivateFee } from "../../api/pricingApi";
import { formatApiError } from "../../utils/errorUtils";

export default function FeeManagement() {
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

  // Data state
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Modal states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedFee, setSelectedFee] = useState(null);
  const [saving, setSaving] = useState(false);

  // Snackbar state
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    value: "",
  });

  // Fetch fees when merchant changes
  useEffect(() => {
    if (!selectedMerchantId) {
      setFees([]);
      return;
    }

    const loadFees = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchAllFees(selectedMerchantId);
        setFees(data);
      } catch (err) {
        console.error("Failed to fetch fees:", err);
        setError(formatApiError(err, "Unable to load fees."));
      } finally {
        setLoading(false);
      }
    };

    loadFees();
  }, [selectedMerchantId]);

  // Handlers
  const handleCreate = () => {
    if (!selectedMerchantId) {
      setSnackbar({ open: true, message: "Please select a business first", severity: "warning" });
      return;
    }
    setFormData({
      name: "",
      value: "",
    });
    setCreateDialogOpen(true);
  };

  const handleEdit = (fee) => {
    setSelectedFee(fee);
    setFormData({
      name: fee.name,
      value: (fee.value / 100).toString(), // Convert cents to EUR for display
    });
    setEditDialogOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSaveCreate = async () => {
    if (!selectedMerchantId) return;

    setSaving(true);
    try {
      const data = {
        name: formData.name,
        value: Math.round(parseFloat(formData.value) * 100), // Convert EUR to cents
      };
      const newFee = await createFee(selectedMerchantId, data);
      setFees((prev) => [newFee, ...prev]);
      setCreateDialogOpen(false);
      setSnackbar({
        open: true,
        message: "Fee created successfully!",
        severity: "success",
      });
    } catch (err) {
      console.error("Failed to create fee:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to create fee."),
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedFee) return;

    setSaving(true);
    try {
      const data = {
        name: formData.name,
        value: Math.round(parseFloat(formData.value) * 100), // Convert EUR to cents
      };
      const updatedFee = await updateFee(selectedFee.id, data);
      setFees((prev) => prev.map((f) => (f.id === selectedFee.id ? updatedFee : f)));
      setEditDialogOpen(false);
      setSnackbar({
        open: true,
        message: "Fee updated successfully!",
        severity: "success",
      });
    } catch (err) {
      console.error("Failed to update fee:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to update fee."),
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (fee) => {
    setSelectedFee(fee);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedFee) return;

    setSaving(true);
    try {
      await deactivateFee(selectedFee.id);
      setFees((prev) => prev.filter((f) => f.id !== selectedFee.id));
      setDeleteDialogOpen(false);
      setSnackbar({ open: true, message: "Fee deactivated!", severity: "success" });
    } catch (err) {
      console.error("Failed to deactivate fee:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to deactivate fee."),
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const formatValue = (fee) => {
    return `${(fee.value / 100).toFixed(2)} €`;
  };

  return (
    <AdminLayout>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: "bold" }}>
          Fee Management
        </Typography>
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
          Create Fee
        </Button>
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
                mt: 2,
              }}
            >
              <Table stickyHeader>
                <TableHead>
                  <TableRow sx={{ bgcolor: "#f5f5f5" }}>
                    {["Name", "Amount", "Actions"].map((head) => (
                      <TableCell key={head} sx={{ fontWeight: "bold", color: "text.primary" }}>
                        {head}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {fees.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">No fees found</Typography>
                        <Button variant="outlined" onClick={handleCreate} sx={{ mt: 2 }}>
                          Create First Fee
                        </Button>
                      </TableCell>
                    </TableRow>
                  ) : (
                    fees.map((fee) => (
                      <TableRow key={fee.id} hover>
                        <TableCell sx={{ fontWeight: "bold" }}>{fee.name}</TableCell>
                        <TableCell sx={{ fontWeight: "bold", color: "primary.main" }}>
                          {formatValue(fee)}
                        </TableCell>
                        <TableCell>
                          <IconButton
                            sx={{ color: "#1976d2" }}
                            onClick={() => handleEdit(fee)}
                            title="Edit"
                          >
                            <EditIcon />
                          </IconButton>
                          <IconButton
                            sx={{ color: "#d32f2f" }}
                            onClick={() => handleDelete(fee)}
                            title="Delete"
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
        <DialogTitle>Create Fee</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              label="Name"
              name="name"
              value={formData.name}
              onChange={handleFormChange}
              fullWidth
              required
              placeholder="e.g., Delivery Fee, Service Charge"
              helperText="A descriptive name for this fee"
            />
            <TextField
              label="Amount (€)"
              name="value"
              type="number"
              value={formData.value}
              onChange={handleFormChange}
              fullWidth
              required
              placeholder="e.g., 5.00"
              inputProps={{ min: 0, step: 0.01 }}
              helperText="Flat fee amount in €"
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
            disabled={!formData.name || !formData.value || saving}
          >
            {saving ? "Creating..." : "Create"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Fee</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              label="Name"
              name="name"
              value={formData.name}
              onChange={handleFormChange}
              fullWidth
              required
            />
            <TextField
              label="Amount (€)"
              name="value"
              type="number"
              value={formData.value}
              onChange={handleFormChange}
              fullWidth
              required
              inputProps={{ min: 0, step: 0.01 }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button
            onClick={handleSaveEdit}
            variant="contained"
            disabled={!formData.name || !formData.value || saving}
          >
            {saving ? "Saving..." : "Save"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Deactivate Fee</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to deactivate "{selectedFee?.name}"? This will prevent it from being used on new orders.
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
