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
  Divider,
  List,
  ListItem,
  ListItemText,
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import { useNavigate } from "react-router-dom";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu";

export default function OrderManagement() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  // Modal states
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Snackbar
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Form state
  const [formData, setFormData] = useState({
    customer: "",
    status: "Pending",
  });

  const navItems = [
    { label: "Employee", path: "/admin/employee-management" },
    { label: "Business", path: "/admin/business-management" },
    { label: "Order", path: "/admin/order-management" },
    { label: "Catalogue", path: "/admin/catalogue-management" },
  ];

  // ---------- MOCK ORDER DATA ----------
  const [orderData, setOrderData] = useState([
    {
      id: "ORD-001",
      customer: "Alice Johnson",
      total: "$49.99",
      status: "Completed",
      date: "2024-11-01",
      items: [
        { name: "Hair Gel", quantity: 2, price: "$25.98" },
        { name: "Shampoo", quantity: 1, price: "$9.99" },
        { name: "Haircut Service", quantity: 1, price: "$14.02" },
      ],
    },
    {
      id: "ORD-002",
      customer: "Brian Smith",
      total: "$72.50",
      status: "Pending",
      date: "2024-11-03",
      items: [
        { name: "Hair Coloring", quantity: 1, price: "$60.00" },
        { name: "Conditioner", quantity: 1, price: "$12.50" },
      ],
    },
    {
      id: "ORD-003",
      customer: "Carla Diaz",
      total: "$120.00",
      status: "In-Progress",
      date: "2024-11-04",
      items: [
        { name: "Hair Coloring", quantity: 1, price: "$60.00" },
        { name: "Haircut", quantity: 1, price: "$25.00" },
        { name: "Beard Trim", quantity: 1, price: "$15.00" },
        { name: "Hair Products Bundle", quantity: 1, price: "$20.00" },
      ],
    },
    {
      id: "ORD-004",
      customer: "Daniel Wu",
      total: "$25.00",
      status: "Cancelled",
      date: "2024-11-05",
      items: [{ name: "Haircut", quantity: 1, price: "$25.00" }],
    },
    ...Array.from({ length: 16 }, (_, i) => {
      const statuses = ["Completed", "Pending", "In-Progress", "Cancelled"];
      const status = statuses[i % 4];
      return {
        id: `ORD-${(i + 5).toString().padStart(3, "0")}`,
        customer: `Test Customer ${i + 5}`,
        total: `$${(30 + i * 5).toFixed(2)}`,
        status,
        date: `2024-11-${String((i % 28) + 1).padStart(2, "0")}`,
        items: [
          { name: `Product ${i + 1}`, quantity: 1, price: `$${(15 + i * 2).toFixed(2)}` },
          { name: `Service ${i + 1}`, quantity: 1, price: `$${(15 + i * 3).toFixed(2)}` },
        ],
      };
    }),
  ]);

  // ---------- STATUS STYLING ----------
  const getStatusStyle = (status) => {
    switch (status) {
      case "Completed":
        return {
          backgroundColor: "#e8f5e9",
          color: "#2e7d32",
          borderRadius: "12px",
          px: 2,
          py: 0.5,
          fontWeight: 600,
          textAlign: "center",
        };
      case "Pending":
      case "In-Progress":
        return {
          backgroundColor: "#fff8e1",
          color: "#f9a825",
          borderRadius: "12px",
          px: 2,
          py: 0.5,
          fontWeight: 600,
          textAlign: "center",
        };
      case "Cancelled":
        return {
          backgroundColor: "#ffebee",
          color: "#c62828",
          borderRadius: "12px",
          px: 2,
          py: 0.5,
          fontWeight: 600,
          textAlign: "center",
        };
      default:
        return {};
    }
  };

  // ---------- HANDLERS ----------
  const handleView = (order) => {
    setSelectedOrder(order);
    setViewDialogOpen(true);
  };

  const handleEdit = (order) => {
    setSelectedOrder(order);
    setFormData({
      customer: order.customer,
      status: order.status,
    });
    setEditDialogOpen(true);
  };

  const handleCreate = () => {
    setFormData({ customer: "", status: "Pending" });
    setCreateDialogOpen(true);
  };

  const handleComplete = (order) => {
    setSelectedOrder(order);
    setCompleteDialogOpen(true);
  };

  const handleCancel = (order) => {
    setSelectedOrder(order);
    setCancelDialogOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveCreate = () => {
    const newOrder = {
      id: `ORD-${String(orderData.length + 1).padStart(3, "0")}`,
      customer: formData.customer,
      total: "$0.00",
      status: formData.status,
      date: new Date().toISOString().split("T")[0],
      items: [],
    };
    setOrderData((prev) => [newOrder, ...prev]);
    setCreateDialogOpen(false);
    setSnackbar({ open: true, message: "Order created successfully!", severity: "success" });
  };

  const handleSaveEdit = () => {
    setOrderData((prev) =>
      prev.map((o) =>
        o.id === selectedOrder.id
          ? { ...o, customer: formData.customer, status: formData.status }
          : o
      )
    );
    setEditDialogOpen(false);
    setSnackbar({ open: true, message: "Order updated successfully!", severity: "success" });
  };

  const handleConfirmComplete = () => {
    setOrderData((prev) =>
      prev.map((o) =>
        o.id === selectedOrder.id ? { ...o, status: "Completed" } : o
      )
    );
    setCompleteDialogOpen(false);
    setSnackbar({ open: true, message: "Order marked as completed!", severity: "success" });
  };

  const handleConfirmCancel = () => {
    setOrderData((prev) =>
      prev.map((o) =>
        o.id === selectedOrder.id ? { ...o, status: "Cancelled" } : o
      )
    );
    setCancelDialogOpen(false);
    setSnackbar({ open: true, message: "Order has been cancelled.", severity: "info" });
  };

  // ---------- SEARCH FILTER ----------
  const filteredOrders = orderData.filter(
    (ord) =>
      ord.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ord.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ord.status.toLowerCase().includes(searchTerm.toLowerCase())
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

          <AvatarWithMenu />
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
            Order Management
          </Typography>
          <Button
            variant="contained"
            onClick={handleCreate}
            sx={{
              backgroundColor: "#424242",
              "&:hover": { backgroundColor: "#333333" },
              textTransform: "none",
              fontWeight: 600,
            }}
          >
            Create Order
          </Button>
        </Box>

        <TextField
          fullWidth
          placeholder="Search by ID, customer, or status"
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
                {["Order ID", "Customer", "Total", "Status", "Date", "Actions"].map((head) => (
                  <TableCell key={head} sx={{ fontWeight: "bold", color: "text.primary" }}>
                    {head}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {filteredOrders.map((order) => (
                <TableRow key={order.id} hover>
                  <TableCell>{order.id}</TableCell>
                  <TableCell>{order.customer}</TableCell>
                  <TableCell>{order.total}</TableCell>
                  <TableCell>
                    <Box component="span" sx={getStatusStyle(order.status)}>
                      {order.status}
                    </Box>
                  </TableCell>
                  <TableCell>{order.date}</TableCell>
                  <TableCell>
                    <Box sx={{ display: "flex", gap: 1 }}>
                      <IconButton sx={{ color: "#1976d2" }} onClick={() => handleView(order)} title="View Details">
                        <VisibilityIcon />
                      </IconButton>
                      <IconButton
                        sx={{ color: "#424242" }}
                        onClick={() => handleEdit(order)}
                        title="Edit"
                        disabled={order.status === "Completed" || order.status === "Cancelled"}
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton
                        sx={{ color: "#2e7d32" }}
                        onClick={() => handleComplete(order)}
                        title="Mark Complete"
                        disabled={order.status === "Completed" || order.status === "Cancelled"}
                      >
                        <CheckCircleIcon />
                      </IconButton>
                      <IconButton
                        sx={{ color: "#d32f2f" }}
                        onClick={() => handleCancel(order)}
                        title="Cancel Order"
                        disabled={order.status === "Completed" || order.status === "Cancelled"}
                      >
                        <CancelIcon />
                      </IconButton>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      {/* View Dialog */}
      <Dialog open={viewDialogOpen} onClose={() => setViewDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Order Details</DialogTitle>
        <DialogContent>
          {selectedOrder && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Order ID:</strong> {selectedOrder.id}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Customer:</strong> {selectedOrder.customer}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Date:</strong> {selectedOrder.date}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Status:</strong> {selectedOrder.status}</Typography>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle1" sx={{ fontWeight: "bold", mb: 1 }}>Order Items</Typography>
              <List dense>
                {selectedOrder.items.map((item, idx) => (
                  <ListItem key={idx} sx={{ py: 0.5 }}>
                    <ListItemText
                      primary={`${item.name} x${item.quantity}`}
                      secondary={item.price}
                    />
                  </ListItem>
                ))}
              </List>
              <Divider sx={{ my: 2 }} />
              <Typography variant="h6" sx={{ fontWeight: "bold" }}>Total: {selectedOrder.total}</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Create Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Order</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              label="Customer Name"
              name="customer"
              value={formData.customer}
              onChange={handleFormChange}
              fullWidth
              required
            />
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                name="status"
                value={formData.status}
                label="Status"
                onChange={handleFormChange}
              >
                <MenuItem value="Pending">Pending</MenuItem>
                <MenuItem value="In-Progress">In-Progress</MenuItem>
              </Select>
            </FormControl>
            <Typography variant="body2" color="text.secondary">
              Note: Add items to the order after creation via the order details page.
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveCreate} variant="contained" disabled={!formData.customer}>
            Create Order
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Order</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              label="Customer Name"
              name="customer"
              value={formData.customer}
              onChange={handleFormChange}
              fullWidth
              required
            />
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                name="status"
                value={formData.status}
                label="Status"
                onChange={handleFormChange}
              >
                <MenuItem value="Pending">Pending</MenuItem>
                <MenuItem value="In-Progress">In-Progress</MenuItem>
                <MenuItem value="Completed">Completed</MenuItem>
                <MenuItem value="Cancelled">Cancelled</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveEdit} variant="contained" disabled={!formData.customer}>
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Complete Confirmation Dialog */}
      <Dialog open={completeDialogOpen} onClose={() => setCompleteDialogOpen(false)}>
        <DialogTitle>Confirm Completion</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to mark order "{selectedOrder?.id}" as completed?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCompleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleConfirmComplete} color="success" variant="contained">
            Mark Complete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Cancel Confirmation Dialog */}
      <Dialog open={cancelDialogOpen} onClose={() => setCancelDialogOpen(false)}>
        <DialogTitle>Cancel Order</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to cancel order "{selectedOrder?.id}"? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelDialogOpen(false)}>Keep Order</Button>
          <Button onClick={handleConfirmCancel} color="error" variant="contained">
            Cancel Order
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
