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
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import ReceiptIcon from "@mui/icons-material/Receipt";
import { useNavigate } from "react-router-dom";

export default function BusinessManagement() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  const businessData = [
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
  ];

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
          {/* Left: Logo */}
          <Typography
            variant="h6"
            sx={{ fontWeight: "bold", cursor: "pointer" }}
            onClick={() => navigate("/")}
          >
            LOGO
          </Typography>

          {/* Middle: Navigation */}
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

          {/* Right: Profile */}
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
            Business Management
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
            Add Business
          </Button>
        </Box>

        {/* Search bar */}
        <TextField
          fullWidth
          placeholder="Search by ID, name, or email"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          sx={{ mb: 2 }}
          size="medium"
        />

        {/* Table */}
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
                  "Merchant ID",
                  "Business Name",
                  "Email",
                  "Phone",
                  "Plan",
                  "Created",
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
              {businessData
                .filter(
                  (biz) =>
                    biz.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    biz.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    biz.email.toLowerCase().includes(searchTerm.toLowerCase())
                )
                .map((biz) => (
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
                        <IconButton sx={{ color: "#1976d2" }}>
                          <VisibilityIcon />
                        </IconButton>
                        <IconButton sx={{ color: "#424242" }}>
                          <EditIcon />
                        </IconButton>
                        <IconButton sx={{ color: "#6a1b9a" }}>
                          <ReceiptIcon />
                        </IconButton>
                      </Stack>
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
