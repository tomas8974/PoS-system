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
  Stack,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Snackbar,
  Alert,
  CircularProgress,
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import AdminLayout from "../../components/layout/AdminLayout";
import { fetchMerchants, createMerchant, updateMerchant, deleteMerchant, fetchAccessibleMerchants } from "../../api/merchantApi";

export default function BusinessManagement() {
  const [searchTerm, setSearchTerm] = useState("");

  // Data state
  const [businessData, setBusinessData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal states
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [saving, setSaving] = useState(false);

  // Snackbar state
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subscriptionPlan: "FREE",
  });

  // Map backend data to frontend format
  const mapMerchantData = (merchant) => ({
    id: merchant.id,
    name: merchant.name,
    email: merchant.email || "",
    phone: merchant.phone || "",
    plan: merchant.subscriptionPlan || "FREE",
    created: merchant.createdAt ? new Date(merchant.createdAt).toISOString().split("T")[0] : "N/A",
  });

  // Fetch all merchants on mount
  useEffect(() => {
    const loadMerchants = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchAccessibleMerchants();
        setBusinessData(data.map(mapMerchantData));
      } catch (err) {
        console.error("Failed to fetch merchants:", err);
        setError(err.response?.data?.message || err.message || "Failed to load businesses");
      } finally {
        setLoading(false);
      }
    };

    loadMerchants();
  }, []);

  const getPlanStyle = (plan) => {
    const planUpper = (plan || "").toUpperCase();
    switch (planUpper) {
      case "PRO":
        return {
          backgroundColor: "#f3e5f5",
          color: "#6a1b9a",
          borderRadius: "12px",
          px: 2,
          py: 0.5,
          fontWeight: 500,
        };
      case "BASIC":
        return {
          backgroundColor: "#e3f2fd",
          color: "#1565c0",
          borderRadius: "12px",
          px: 2,
          py: 0.5,
          fontWeight: 500,
        };
      default:
        return {
          backgroundColor: "#f5f5f5",
          color: "#424242",
          borderRadius: "12px",
          px: 2,
          py: 0.5,
          fontWeight: 500,
        };
    }
  };

  // Handlers
  const handleView = (business) => {
    setSelectedBusiness(business);
    setViewDialogOpen(true);
  };

  const handleEdit = (business) => {
    setSelectedBusiness(business);
    setFormData({
      name: business.name,
      email: business.email,
      phone: business.phone,
      subscriptionPlan: business.plan,
    });
    setEditDialogOpen(true);
  };

  const handleAdd = () => {
    setFormData({ name: "", email: "", phone: "", subscriptionPlan: "FREE" });
    setAddDialogOpen(true);
  };

  const handleDelete = (business) => {
    setSelectedBusiness(business);
    setDeleteDialogOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveAdd = async () => {
    setSaving(true);
    try {
      const merchantData = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        subscriptionPlan: formData.subscriptionPlan,
      };
      const newMerchant = await createMerchant(merchantData);
      setBusinessData((prev) => [mapMerchantData(newMerchant), ...prev]);
      setAddDialogOpen(false);
      setSnackbar({ open: true, message: "Business added successfully!", severity: "success" });
    } catch (err) {
      console.error("Failed to create merchant:", err);
      setSnackbar({
        open: true,
        message: err.response?.data?.message || "Failed to add business",
        severity: "error"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedBusiness) return;

    setSaving(true);
    try {
      const updateData = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        subscriptionPlan: formData.subscriptionPlan,
      };
      const updated = await updateMerchant(selectedBusiness.id, updateData);
      setBusinessData((prev) =>
        prev.map((b) => (b.id === selectedBusiness.id ? mapMerchantData(updated) : b))
      );
      setEditDialogOpen(false);
      setSnackbar({ open: true, message: "Business updated successfully!", severity: "success" });
    } catch (err) {
      console.error("Failed to update merchant:", err);
      setSnackbar({
        open: true,
        message: err.response?.data?.message || "Failed to update business",
        severity: "error"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedBusiness) return;

    setSaving(true);
    try {
      await deleteMerchant(selectedBusiness.id);
      setBusinessData((prev) => prev.filter((b) => b.id !== selectedBusiness.id));
      setDeleteDialogOpen(false);
      setSnackbar({ open: true, message: "Business deleted successfully!", severity: "success" });
    } catch (err) {
      console.error("Failed to delete merchant:", err);
      setSnackbar({
        open: true,
        message: err.response?.data?.message || "Failed to delete business",
        severity: "error"
      });
    } finally {
      setSaving(false);
    }
  };

  // Filter businesses
  const filteredBusinesses = businessData.filter(
    (biz) =>
      (biz.id?.toString() || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (biz.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (biz.email || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Loading state
  if (loading) {
    return (
      <AdminLayout>
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: 400 }}>
          <CircularProgress />
        </Box>
      </AdminLayout>
    );
  }

  // Error state
  if (error) {
    return (
      <AdminLayout>
        <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
        }}
      >
        <Typography variant="h5" sx={{ fontWeight: "bold" }}>
          Business Management
        </Typography>
        <Button
          variant="contained"
          onClick={handleAdd}
          sx={{
            backgroundColor: "#424242",
            "&:hover": { backgroundColor: "#333333" },
            textTransform: "none",
            fontWeight: 600,
          }}
        >
          Add Business
        </Button>
      </Box>

      <TextField
        fullWidth
        placeholder="Search by ID, name, or email"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        sx={{ mb: 2 }}
        size="medium"
      />

      <TableContainer
        component={Paper}
        sx={{
          borderRadius: 2,
          boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
          maxHeight: 550,
          overflowY: "auto",
        }}
      >
        <Table stickyHeader>
          <TableHead>
            <TableRow sx={{ bgcolor: "#f5f5f5" }}>
              {["Merchant ID", "Business Name", "Email", "Phone", "Plan", "Created", "Actions"].map((head) => (
                <TableCell key={head} sx={{ fontWeight: "bold", color: "text.primary" }}>
                  {head}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredBusinesses.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">No businesses found</Typography>
                </TableCell>
              </TableRow>
            ) : filteredBusinesses.map((biz) => (
              <TableRow key={biz.id} hover>
                <TableCell sx={{ fontFamily: "monospace", fontSize: "0.8rem" }}>
                  {biz.id?.substring(0, 8)}...
                </TableCell>
                <TableCell>{biz.name}</TableCell>
                <TableCell>{biz.email}</TableCell>
                <TableCell>{biz.phone || "-"}</TableCell>
                <TableCell>
                  <Box component="span" sx={getPlanStyle(biz.plan)}>
                    {biz.plan}
                  </Box>
                </TableCell>
                <TableCell>{biz.created}</TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1}>
                    <IconButton sx={{ color: "#1976d2" }} onClick={() => handleView(biz)} title="View Details">
                      <VisibilityIcon />
                    </IconButton>
                    <IconButton sx={{ color: "#424242" }} onClick={() => handleEdit(biz)} title="Edit">
                      <EditIcon />
                    </IconButton>
                    <IconButton sx={{ color: "#d32f2f" }} onClick={() => handleDelete(biz)} title="Delete">
                      <DeleteIcon />
                    </IconButton>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* View Dialog */}
      <Dialog open={viewDialogOpen} onClose={() => setViewDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Business Details</DialogTitle>
        <DialogContent>
          {selectedBusiness && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>ID:</strong> {selectedBusiness.id}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Name:</strong> {selectedBusiness.name}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Email:</strong> {selectedBusiness.email}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Phone:</strong> {selectedBusiness.phone || "-"}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Plan:</strong> {selectedBusiness.plan}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Created:</strong> {selectedBusiness.created}</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Add Dialog */}
      <Dialog open={addDialogOpen} onClose={() => setAddDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Business</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              label="Business Name"
              name="name"
              value={formData.name}
              onChange={handleFormChange}
              fullWidth
              required
            />
            <TextField
              label="Email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleFormChange}
              fullWidth
              required
            />
            <TextField
              label="Phone"
              name="phone"
              value={formData.phone}
              onChange={handleFormChange}
              fullWidth
            />
            <FormControl fullWidth>
              <InputLabel>Subscription Plan</InputLabel>
              <Select
                name="subscriptionPlan"
                value={formData.subscriptionPlan}
                label="Subscription Plan"
                onChange={handleFormChange}
              >
                <MenuItem value="FREE">Free</MenuItem>
                <MenuItem value="BASIC">Basic</MenuItem>
                <MenuItem value="PRO">Pro</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddDialogOpen(false)} disabled={saving}>Cancel</Button>
          <Button
            onClick={handleSaveAdd}
            variant="contained"
            disabled={!formData.name || !formData.email || saving}
          >
            {saving ? "Adding..." : "Add Business"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Business</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              label="Business Name"
              name="name"
              value={formData.name}
              onChange={handleFormChange}
              fullWidth
              required
            />
            <TextField
              label="Email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleFormChange}
              fullWidth
              required
            />
            <TextField
              label="Phone"
              name="phone"
              value={formData.phone}
              onChange={handleFormChange}
              fullWidth
            />
            <FormControl fullWidth>
              <InputLabel>Subscription Plan</InputLabel>
              <Select
                name="subscriptionPlan"
                value={formData.subscriptionPlan}
                label="Subscription Plan"
                onChange={handleFormChange}
              >
                <MenuItem value="FREE">Free</MenuItem>
                <MenuItem value="BASIC">Basic</MenuItem>
                <MenuItem value="PRO">Pro</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)} disabled={saving}>Cancel</Button>
          <Button
            onClick={handleSaveEdit}
            variant="contained"
            disabled={!formData.name || !formData.email || saving}
          >
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete "{selectedBusiness?.name}"? This action cannot be undone and will delete all associated data.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={saving}>Cancel</Button>
          <Button onClick={handleConfirmDelete} color="error" variant="contained" disabled={saving}>
            {saving ? "Deleting..." : "Delete"}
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