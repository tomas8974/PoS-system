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
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import { useNavigate } from "react-router-dom";

export default function EmployeeManagement() {
  const navigate = useNavigate();
  const navItems = [
    { label: "Employee", path: "/admin/employee-management" },
    { label: "Business", path: "/admin/business-management" },
    { label: "Order", path: "/admin/order-management" },
    { label: "Catalogue", path: "/admin/catalogue-management" },
  ];

  // Generate test employee entries
  const allEmployees = Array.from({ length: 25 }).map((_, i) => ({
    id: `EMP-${String(i + 1).padStart(3, "0")}`,
    name: `Test Employee ${i + 1}`,
    email: `employee${i + 1}@example.com`,
    role: i % 3 === 0 ? "Manager" : "Employee",
    hireDate: `202${i % 4}-0${(i % 9) + 1}-15`,
    status: i % 2 === 0 ? "Active" : "Inactive",
  }));

  // State for search
  const [searchTerm, setSearchTerm] = useState("");

  // Filtered list based on search term
  const employees = allEmployees.filter(
    (emp) =>
      emp.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchTerm.toLowerCase())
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
                  window.location.pathname === item.path ? "underline" : "none",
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
          Employee Management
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
          Add Employee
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
                "Employee-ID",
                "Full Name",
                "Email",
                "Role",
                "Hire Date",
                "Status",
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
            {employees
              .filter(
                (emp) =>
                  emp.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  emp.email.toLowerCase().includes(searchTerm.toLowerCase())
              )
              .map((emp) => (
                <TableRow key={emp.id} hover>
                  <TableCell>{emp.id}</TableCell>
                  <TableCell>{emp.name}</TableCell>
                  <TableCell>{emp.email}</TableCell>
                  <TableCell>
                    <Box
                      component="span"
                      sx={{
                        display: "inline-block",
                        px: 1.5,
                        py: 0.5,
                        borderRadius: 2,
                        bgcolor: "#e0f0ff",
                        color: "#0066cc",
                        fontWeight: 500,
                        fontSize: "0.875rem",
                      }}
                    >
                      {emp.role}
                    </Box>
                  </TableCell>
                  <TableCell>{emp.hireDate}</TableCell>
                  <TableCell>
                    <Box
                      component="span"
                      sx={{
                        display: "inline-block",
                        px: 1.5,
                        py: 0.5,
                        borderRadius: 2,
                        bgcolor: "#e0ffe0",
                        color: "#006600",
                        fontWeight: 500,
                        fontSize: "0.875rem",
                      }}
                    >
                      {emp.status}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1}>
                      <IconButton sx={{ color: "#1976d2" }}>
                        <VisibilityIcon />
                      </IconButton>
                      <IconButton sx={{ color: "#424242" }}>
                        <EditIcon />
                      </IconButton>
                      <IconButton sx={{ color: "#6a1b9a" }}>
                        <AccountCircleIcon />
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
