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
import AdminLayout from "../../components/layout/AdminLayout";
import { useAuth } from "../../context/AuthContext";
import { fetchMerchantById, updateMerchant } from "../../api/merchantApi";

export default function BusinessManagement() {
  const { user } = useAuth();

  // Data state
  const [businessData, setBusinessData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal states
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Snackbar state
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Form state for edit
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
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

  // Fetch merchant on mount
  useEffect(() => {
    const loadMerchant = async () => {
      if (!user?.merchantId) return;

      try {
        setLoading(true);
        setError(null);
        const data = await fetchMerchantById(user.merchantId);
        setBusinessData(mapMerchantData(data));
      } catch (err) {
        console.error("Failed to fetch merchant:", err);
        setError(err.response?.data?.message || err.message || "Failed to load business details");
      } finally {
        setLoading(false);
      }
    };

    loadMerchant();
  }, [user?.merchantId]);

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
  const handleView = () => {
    setViewDialogOpen(true);
  };

  const handleEdit = () => {
    if (!businessData) return;
    setFormData({
      name: businessData.name,
      email: businessData.email,
      phone: businessData.phone,
    });
    setEditDialogOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveEdit = async () => {
    if (!businessData) return;

    setSaving(true);
    try {
      const updateData = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
      };
      const updated = await updateMerchant(businessData.id, updateData);
      setBusinessData(mapMerchantData(updated));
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

  // No data state
  if (!businessData) {
    return (
      <AdminLayout>
        <Typography color="text.secondary">No business information available</Typography>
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
      </Box>

      <TableContainer
        component={Paper}
        sx={{
          borderRadius: 2,
          boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
        }}
      >
        <Table>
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
            <TableRow hover>
              <TableCell sx={{ fontFamily: "monospace", fontSize: "0.8rem" }}>
                {businessData.id?.substring(0, 8)}...
              </TableCell>
              <TableCell>{businessData.name}</TableCell>
              <TableCell>{businessData.email}</TableCell>
              <TableCell>{businessData.phone || "-"}</TableCell>
              <TableCell>
                <Box component="span" sx={getPlanStyle(businessData.plan)}>
                  {businessData.plan}
                </Box>
              </TableCell>
              <TableCell>{businessData.created}</TableCell>
              <TableCell>
                <Stack direction="row" spacing={1}>
                  <IconButton sx={{ color: "#1976d2" }} onClick={handleView} title="View Details">
                    <VisibilityIcon />
                  </IconButton>
                  <IconButton sx={{ color: "#424242" }} onClick={handleEdit} title="Edit">
                    <EditIcon />
                  </IconButton>
                </Stack>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>

      {/* View Dialog */}
      <Dialog open={viewDialogOpen} onClose={() => setViewDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Business Details</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Typography variant="body1" sx={{ mb: 1 }}><strong>ID:</strong> {businessData.id}</Typography>
            <Typography variant="body1" sx={{ mb: 1 }}><strong>Name:</strong> {businessData.name}</Typography>
            <Typography variant="body1" sx={{ mb: 1 }}><strong>Email:</strong> {businessData.email}</Typography>
            <Typography variant="body1" sx={{ mb: 1 }}><strong>Phone:</strong> {businessData.phone || "-"}</Typography>
            <Typography variant="body1" sx={{ mb: 1 }}><strong>Plan:</strong> {businessData.plan}</Typography>
            <Typography variant="body1" sx={{ mb: 1 }}><strong>Created:</strong> {businessData.created}</Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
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
            <Typography variant="body2" color="text.secondary">
              Note: Subscription plan changes require contacting support.
            </Typography>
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
