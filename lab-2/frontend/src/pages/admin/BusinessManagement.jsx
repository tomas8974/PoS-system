import React, { useState } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Avatar,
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
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import ReceiptIcon from "@mui/icons-material/Receipt";
import DeleteIcon from "@mui/icons-material/Delete";
import { useNavigate } from "react-router-dom";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu";

export default function BusinessManagement() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  // Modal states
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedBusiness, setSelectedBusiness] = useState(null);

  // Snackbar state
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Form state for add/edit
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    plan: "Free",
  });

  const [businessData, setBusinessData] = useState([
    {
      id: "mch9s2fj",
      name: "Bella's Salon",
      email: "bella@salon.com",
      phone: "555-234-5678",
      plan: "Pro",
      created: "2023-08-14",
    },
    {
      id: "mch1k9zr",
      name: "Glow Studio",
      email: "info@glowstudio.com",
      phone: "555-764-3322",
      plan: "Basic",
      created: "2024-02-05",
    },
    {
      id: "mch3d8op",
      name: "Urban Cuts",
      email: "contact@urbancuts.com",
      phone: "555-879-2231",
      plan: "Free",
      created: "2024-11-01",
    },
    ...Array.from({ length: 15 }).map((_, i) => ({
      id: `mch${Math.random().toString(36).slice(2, 10)}`,
      name: `Test Business ${i + 1}`,
      email: `business${i + 1}@mail.com`,
      phone: `555-000-${1000 + i}`,
      plan: i % 3 === 0 ? "Pro" : i % 3 === 1 ? "Basic" : "Free",
      created: `2024-0${(i % 9) + 1}-15`,
    })),
  ]);

  const getPlanStyle = (plan) => {
    switch (plan) {
      case "Pro":
        return {
          backgroundColor: "#f3e5f5",
          color: "#6a1b9a",
          borderRadius: "12px",
          px: 2,
          py: 0.5,
          fontWeight: 500,
        };
      case "Basic":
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

  const navItems = [
    { label: "Employee", path: "/admin/employee-management" },
    { label: "Business", path: "/admin/business-management" },
    { label: "Order", path: "/admin/order-management" },
    { label: "Catalogue", path: "/admin/catalogue-management" },
  ];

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
      plan: business.plan,
    });
    setEditDialogOpen(true);
  };

  const handleAdd = () => {
    setFormData({ name: "", email: "", phone: "", plan: "Free" });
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

  const handleSaveAdd = () => {
    const newBusiness = {
      id: `mch${Math.random().toString(36).slice(2, 10)}`,
      ...formData,
      created: new Date().toISOString().split("T")[0],
    };
    setBusinessData((prev) => [newBusiness, ...prev]);
    setAddDialogOpen(false);
    setSnackbar({ open: true, message: "Business added successfully!", severity: "success" });
  };

  const handleSaveEdit = () => {
    setBusinessData((prev) =>
      prev.map((b) =>
        b.id === selectedBusiness.id ? { ...b, ...formData } : b
      )
    );
    setEditDialogOpen(false);
    setSnackbar({ open: true, message: "Business updated successfully!", severity: "success" });
  };

  const handleConfirmDelete = () => {
    setBusinessData((prev) => prev.filter((b) => b.id !== selectedBusiness.id));
    setDeleteDialogOpen(false);
    setSnackbar({ open: true, message: "Business deleted successfully!", severity: "success" });
  };

  const filteredData = businessData.filter(
    (biz) =>
      biz.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      biz.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      biz.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ flexGrow: 1, bgcolor: "#fafafa", minHeight: "100vh" }}>
      {/* Top App Bar */}
      <AppBar
        position="static"
        color="default"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: "divider", px: 10 }}
      >
        <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
          <Typography
            variant="h6"
            sx={{ fontWeight: "bold", cursor: "pointer" }}
            onClick={() => navigate("/")}
          >
            LOGO
          </Typography>

          <Box sx={{ display: "flex", gap: 4 }}>
            {navItems.map((item) => (
              <Typography
                key={item.label}
                variant="body1"
                sx={{
                  cursor: "pointer",
                  "&:hover": { color: "primary.main" },
                  fontWeight: 500,
                  textDecoration:
                    window.location.pathname === item.path ? "underline" : "none",
                }}
                onClick={() => navigate(item.path)}
              >
                {item.label}
              </Typography>
            ))}
          </Box>

          <AvatarWithMenu/>
        </Toolbar>
      </AppBar>

      {/* Page Content */}
      <Box sx={{ px: 10, mt: 6 }}>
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
              {filteredData.map((biz) => (
                <TableRow key={biz.id} hover>
                  <TableCell>{biz.id}</TableCell>
                  <TableCell>{biz.name}</TableCell>
                  <TableCell>{biz.email}</TableCell>
                  <TableCell>{biz.phone}</TableCell>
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
      </Box>

      {/* View Dialog */}
      <Dialog open={viewDialogOpen} onClose={() => setViewDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Business Details</DialogTitle>
        <DialogContent>
          {selectedBusiness && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>ID:</strong> {selectedBusiness.id}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Name:</strong> {selectedBusiness.name}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Email:</strong> {selectedBusiness.email}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Phone:</strong> {selectedBusiness.phone}</Typography>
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
              <InputLabel>Plan</InputLabel>
              <Select
                name="plan"
                value={formData.plan}
                label="Plan"
                onChange={handleFormChange}
              >
                <MenuItem value="Free">Free</MenuItem>
                <MenuItem value="Basic">Basic</MenuItem>
                <MenuItem value="Pro">Pro</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveAdd} variant="contained" disabled={!formData.name || !formData.email}>
            Add Business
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
              <InputLabel>Plan</InputLabel>
              <Select
                name="plan"
                value={formData.plan}
                label="Plan"
                onChange={handleFormChange}
              >
                <MenuItem value="Free">Free</MenuItem>
                <MenuItem value="Basic">Basic</MenuItem>
                <MenuItem value="Pro">Pro</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveEdit} variant="contained" disabled={!formData.name || !formData.email}>
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete "{selectedBusiness?.name}"? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleConfirmDelete} color="error" variant="contained">
            Delete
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
    </Box>
  );
}
