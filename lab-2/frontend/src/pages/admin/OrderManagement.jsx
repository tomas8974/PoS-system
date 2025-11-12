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
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { useNavigate } from "react-router-dom";

export default function OrderManagement() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  const navItems = [
    { label: "Employee", path: "/admin/employee-management" },
    { label: "Business", path: "/admin/business-management" },
    { label: "Order", path: "/admin/order-management" },
    { label: "Catalogue", path: "/admin/catalogue-management" },
  ];

  // ---------- MOCK ORDER DATA ----------
  const baseOrders = [
    {
      id: "ORD-001",
      customer: "Alice Johnson",
      total: "$49.99",
      status: "Completed",
      date: "2024-11-01",
    },
    {
      id: "ORD-002",
      customer: "Brian Smith",
      total: "$72.50",
      status: "Pending",
      date: "2024-11-03",
    },
    {
      id: "ORD-003",
      customer: "Carla Diaz",
      total: "$120.00",
      status: "In-Progress",
      date: "2024-11-04",
    },
    {
      id: "ORD-004",
      customer: "Daniel Wu",
      total: "$25.00",
      status: "Cancelled",
      date: "2024-11-05",
    },
  ];

  const testOrders = Array.from({ length: 16 }, (_, i) => {
    const statuses = ["Completed", "Pending", "In-Progress", "Cancelled"];
    const status = statuses[i % 4];
    return {
      id: `ORD-${(i + 5).toString().padStart(3, "0")}`,
      customer: `Test Customer ${i + 5}`,
      total: `$${(30 + i * 5).toFixed(2)}`,
      status,
      date: `2024-11-${(i % 28) + 1}`,
    };
  });

  const orders = [...baseOrders, ...testOrders];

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

  // ---------- SEARCH FILTER ----------
  const filteredOrders = orders.filter(
    (ord) =>
      ord.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ord.customer.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ord.status.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // ---------- RETURN ----------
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
          {/* Logo */}
          <Typography
            variant="h6"
            sx={{ fontWeight: "bold", cursor: "pointer" }}
            onClick={() => navigate("/")}
          >
            LOGO
          </Typography>

          {/* Navigation */}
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
                    window.location.pathname === item.path
                      ? "underline"
                      : "none",
                }}
                onClick={() => navigate(item.path)}
              >
                {item.label}
              </Typography>
            ))}
          </Box>

          {/* Profile */}
          <Avatar />
        </Toolbar>
      </AppBar>

      {/* Page Content */}
      <Box sx={{ px: 10, mt: 6 }}>
        {/* Header row */}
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

        {/* Search Bar */}
        <TextField
          fullWidth
          placeholder="Search by ID, customer, or status"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          sx={{ mb: 2 }}
          size="medium"
        />

        {/* Orders Table */}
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
                {[
                  "Order ID",
                  "Customer",
                  "Total",
                  "Status",
                  "Date",
                  "Actions",
                ].map((head) => (
                  <TableCell
                    key={head}
                    sx={{ fontWeight: "bold", color: "text.primary" }}
                  >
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
                      <IconButton sx={{ color: "#1976d2" }}>
                        <VisibilityIcon />
                      </IconButton>
                      <IconButton sx={{ color: "#424242" }}>
                        <EditIcon />
                      </IconButton>
                      <IconButton sx={{ color: "#2e7d32" }}>
                        <CheckCircleIcon />
                      </IconButton>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>
    </Box>
  );
}
