import React from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  IconButton,
  Avatar,
  Button,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Paper,
  Stack,
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";

export default function EmployeeManagement() {
  // Generate test employee entries for scrolling
  const employees = Array.from({ length: 25 }).map((_, i) => ({
    id: `EMP-${String(i + 1).padStart(3, "0")}`,
    name: `Test Employee ${i + 1}`,
    email: `employee${i + 1}@example.com`,
    role: i % 3 === 0 ? "Manager" : "Employee",
    hireDate: `202${i % 4}-0${(i % 9) + 1}-15`,
    status: i % 2 === 0 ? "Active" : "Inactive",
  }));

  return (
    <Box sx={{ bgcolor: "#f5f5f5", minHeight: "100vh", p: 6 }}> {/* increased margins */}
      {/* Topbar */}
      <AppBar
        position="static"
        color="default"
        elevation={0}
        sx={{ mb: 4, borderBottom: 1, borderColor: "divider", px: 4 }}
      >
        <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
          <Avatar alt="Admin" />
          <Box sx={{ display: "flex", gap: 4 }}>
            <Button variant="text">Employee</Button>
            <Button variant="text">Business</Button>
            <Button variant="text">Order</Button>
            <Button variant="text">Catalogue</Button>
          </Box>
          <Typography variant="h6" sx={{ fontWeight: "bold" }}>
            LOGO
          </Typography>
        </Toolbar>
      </AppBar>

      {/* Title + Add Button */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 4 }}>
        <Typography variant="h5" sx={{ fontWeight: "bold" }}>
          Employee Management
        </Typography>
        <Button variant="contained" sx={{ bgcolor: "#333", color: "#fff" }}>
          Add Employee
        </Button>
      </Box>

      {/* Table container */}
      <Paper sx={{ maxHeight: "70vh", overflowY: "auto" }}>
        <Table stickyHeader>
          <TableHead sx={{ bgcolor: "#e0e0e0" }}>
            <TableRow>
              <TableCell>Employee-ID</TableCell>
              <TableCell>Full Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Hire Date</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {employees.map((emp) => (
              <TableRow key={emp.id}>
                <TableCell>{emp.id}</TableCell>
                <TableCell>{emp.name}</TableCell>
                <TableCell>{emp.email}</TableCell>
                <TableCell>
                  <Box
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
                    <IconButton color="primary">
                      <VisibilityIcon />
                    </IconButton>
                    <IconButton color="inherit">
                      <EditIcon />
                    </IconButton>
                    <IconButton color="secondary">
                      <AccountCircleIcon />
                    </IconButton>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </Box>
  );
}
