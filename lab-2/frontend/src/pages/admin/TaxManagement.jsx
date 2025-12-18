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
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import AdminLayout from "../../components/layout/AdminLayout";
import MerchantSelector from "../../components/common/MerchantSelector";
import { useAuth } from "../../context/AuthContext";
import { fetchAllTaxes, createTax, updateTax, deactivateTax } from "../../api/pricingApi";
import { formatApiError } from "../../utils/errorUtils";

export default function TaxManagement() {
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
  const [taxes, setTaxes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Modal states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTax, setSelectedTax] = useState(null);
  const [saving, setSaving] = useState(false);

  // Snackbar state
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    type: "PERCENTAGE",
    value: "",
  });

  // Fetch taxes when merchant changes
  useEffect(() => {
    if (!selectedMerchantId) {
      setTaxes([]);
      return;
    }

    const loadTaxes = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchAllTaxes(selectedMerchantId);
        setTaxes(data);
      } catch (err) {
        console.error("Failed to fetch taxes:", err);
        setError(formatApiError(err, "Unable to load taxes."));
      } finally {
        setLoading(false);
      }
    };

    loadTaxes();
  }, [selectedMerchantId]);

  // Handlers
  const handleCreate = () => {
    if (!selectedMerchantId) {
      setSnackbar({ open: true, message: "Please select a business first", severity: "warning" });
      return;
    }
    setFormData({
      name: "",
      type: "PERCENTAGE",
      value: "",
    });
    setCreateDialogOpen(true);
  };

  const handleEdit = (tax) => {
    setSelectedTax(tax);
    setFormData({
      name: tax.name,
      type: tax.type,
      value: tax.type === "FLAT" ? (tax.value / 100).toString() : tax.value.toString(),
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
        type: formData.type,
        value: formData.type === "FLAT"
          ? parseFloat(formData.value) * 100 // Convert EUR to cents
          : parseFloat(formData.value),
      };
      const newTax = await createTax(selectedMerchantId, data);
      setTaxes((prev) => [newTax, ...prev]);
      setCreateDialogOpen(false);
      setSnackbar({
        open: true,
        message: "Tax created successfully!",
        severity: "success",
      });
    } catch (err) {
      console.error("Failed to create tax:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to create tax."),
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedTax) return;

    setSaving(true);
    try {
      const data = {
        name: formData.name,
        type: formData.type,
        value: formData.type === "FLAT"
          ? parseFloat(formData.value) * 100 // Convert EUR to cents
          : parseFloat(formData.value),
      };
      const updatedTax = await updateTax(selectedTax.id, data);
      setTaxes((prev) => prev.map((t) => (t.id === selectedTax.id ? updatedTax : t)));
      setEditDialogOpen(false);
      setSnackbar({
        open: true,
        message: "Tax updated successfully!",
        severity: "success",
      });
    } catch (err) {
      console.error("Failed to update tax:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to update tax."),
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (tax) => {
    setSelectedTax(tax);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedTax) return;

    setSaving(true);
    try {
      await deactivateTax(selectedTax.id);
      setTaxes((prev) => prev.filter((t) => t.id !== selectedTax.id));
      setDeleteDialogOpen(false);
      setSnackbar({ open: true, message: "Tax deactivated!", severity: "success" });
    } catch (err) {
      console.error("Failed to deactivate tax:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to deactivate tax."),
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const formatValue = (tax) => {
    if (tax.type === "PERCENTAGE") {
      return `${tax.value}%`;
    }
    return `${(tax.value / 100).toFixed(2)} €`;
  };

  return (
    <AdminLayout>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: "bold" }}>
          Tax Management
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
          Create Tax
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
                    {["Name", "Type", "Value", "Actions"].map((head) => (
                      <TableCell key={head} sx={{ fontWeight: "bold", color: "text.primary" }}>
                        {head}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {taxes.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">No taxes found</Typography>
                        <Button variant="outlined" onClick={handleCreate} sx={{ mt: 2 }}>
                          Create First Tax
                        </Button>
                      </TableCell>
                    </TableRow>
                  ) : (
                    taxes.map((tax) => (
                      <TableRow key={tax.id} hover>
                        <TableCell sx={{ fontWeight: "bold" }}>{tax.name}</TableCell>
                        <TableCell>
                          <Chip
                            label={tax.type}
                            color={tax.type === "PERCENTAGE" ? "primary" : "secondary"}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell sx={{ fontWeight: "bold" }}>{formatValue(tax)}</TableCell>
                        <TableCell>
                          <IconButton
                            sx={{ color: "#1976d2" }}
                            onClick={() => handleEdit(tax)}
                            title="Edit"
                          >
                            <EditIcon />
                          </IconButton>
                          <IconButton
                            sx={{ color: "#d32f2f" }}
                            onClick={() => handleDelete(tax)}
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
        <DialogTitle>Create Tax</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              label="Name"
              name="name"
              value={formData.name}
              onChange={handleFormChange}
              fullWidth
              required
              placeholder="e.g., VAT, Service Tax"
            />
            <FormControl fullWidth>
              <InputLabel>Type</InputLabel>
              <Select
                name="type"
                value={formData.type}
                label="Type"
                onChange={handleFormChange}
              >
                <MenuItem value="PERCENTAGE">Percentage (%)</MenuItem>
                <MenuItem value="FLAT">Flat Amount (€)</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label={formData.type === "PERCENTAGE" ? "Rate (%)" : "Amount (€)"}
              name="value"
              type="number"
              value={formData.value}
              onChange={handleFormChange}
              fullWidth
              required
              placeholder={formData.type === "PERCENTAGE" ? "e.g., 21" : "e.g., 2.50"}
              inputProps={{ min: 0, step: formData.type === "PERCENTAGE" ? 0.1 : 0.01 }}
              helperText={formData.type === "PERCENTAGE" ? "Enter percentage value (e.g., 21 for 21%)" : "Enter flat amount in €"}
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
        <DialogTitle>Edit Tax</DialogTitle>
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
            <FormControl fullWidth>
              <InputLabel>Type</InputLabel>
              <Select
                name="type"
                value={formData.type}
                label="Type"
                onChange={handleFormChange}
              >
                <MenuItem value="PERCENTAGE">Percentage (%)</MenuItem>
                <MenuItem value="FLAT">Flat Amount (€)</MenuItem>
              </Select>
            </FormControl>
            <TextField
              label={formData.type === "PERCENTAGE" ? "Rate (%)" : "Amount (€)"}
              name="value"
              type="number"
              value={formData.value}
              onChange={handleFormChange}
              fullWidth
              required
              inputProps={{ min: 0, step: formData.type === "PERCENTAGE" ? 0.1 : 0.01 }}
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
        <DialogTitle>Deactivate Tax</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to deactivate "{selectedTax?.name}"? This will prevent it from being used on new orders.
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
