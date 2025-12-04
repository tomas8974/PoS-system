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
import DeleteIcon from "@mui/icons-material/Delete";
import { useNavigate } from "react-router-dom";
import EmployeeTypeChip from "../../components/common/EmployeeTypeChip";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu";

export default function EmployeeManagement() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  // Modal states
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  // Snackbar state
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "Employee",
    employeeType: "",
    status: "Active",
  });

  const [employeeData, setEmployeeData] = useState(
    Array.from({ length: 25 }).map((_, i) => ({
      id: `EMP-${String(i + 1).padStart(3, "0")}`,
      name: `Test Employee ${i + 1}`,
      email: `employee${i + 1}@example.com`,
      role: i % 3 === 0 ? "Manager" : "Employee",
      employeeType: i % 2 === 0 ? "FOOD_SERVICE" : "BEAUTY_SPA",
      hireDate: `202${i % 4}-0${(i % 9) + 1}-15`,
      status: i % 2 === 0 ? "Active" : "Inactive",
    }))
  );

  const navItems = [
    { label: "Employee", path: "/admin/employee-management" },
    { label: "Business", path: "/admin/business-management" },
    { label: "Order", path: "/admin/order-management" },
    { label: "Catalogue", path: "/admin/catalogue-management" },
  ];

  // Handlers
  const handleView = (employee) => {
    setSelectedEmployee(employee);
    setViewDialogOpen(true);
  };

  const handleEdit = (employee) => {
    setSelectedEmployee(employee);
    setFormData({
      name: employee.name,
      email: employee.email,
      role: employee.role,
      employeeType: employee.employeeType || "",
      status: employee.status,
    });
    setEditDialogOpen(true);
  };

  const handleAdd = () => {
    setFormData({ name: "", email: "", role: "Employee", employeeType: "", status: "Active" });
    setAddDialogOpen(true);
  };

  const handleDelete = (employee) => {
    setSelectedEmployee(employee);
    setDeleteDialogOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveAdd = () => {
    const newId = employeeData.length + 1;
    const newEmployee = {
      id: `EMP-${String(newId).padStart(3, "0")}`,
      ...formData,
      hireDate: new Date().toISOString().split("T")[0],
    };
    setEmployeeData((prev) => [newEmployee, ...prev]);
    setAddDialogOpen(false);
    setSnackbar({ open: true, message: "Employee added successfully!", severity: "success" });
  };

  const handleSaveEdit = () => {
    setEmployeeData((prev) =>
      prev.map((e) =>
        e.id === selectedEmployee.id ? { ...e, ...formData } : e
      )
    );
    setEditDialogOpen(false);
    setSnackbar({ open: true, message: "Employee updated successfully!", severity: "success" });
  };

  const handleConfirmDelete = () => {
    setEmployeeData((prev) => prev.filter((e) => e.id !== selectedEmployee.id));
    setDeleteDialogOpen(false);
    setSnackbar({ open: true, message: "Employee deleted successfully!", severity: "success" });
  };

  const filteredEmployees = employeeData.filter(
    (emp) =>
      emp.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getRoleStyle = () => ({
    display: "inline-block",
    px: 1.5,
    py: 0.5,
    borderRadius: 2,
    bgcolor: "#e0f0ff",
    color: "#0066cc",
    fontWeight: 500,
    fontSize: "0.875rem",
  });

  const getStatusStyle = (status) => ({
    display: "inline-block",
    px: 1.5,
    py: 0.5,
    borderRadius: 2,
    bgcolor: status === "Active" ? "#e0ffe0" : "#ffe0e0",
    color: status === "Active" ? "#006600" : "#cc0000",
    fontWeight: 500,
    fontSize: "0.875rem",
  });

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
            Employee Management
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
            Add Employee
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
                {["Employee-ID", "Full Name", "Email", "Role", "Type", "Hire Date", "Status", "Actions"].map((head) => (
                  <TableCell key={head} sx={{ fontWeight: "bold", color: "text.primary" }}>
                    {head}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredEmployees.map((emp) => (
                <TableRow key={emp.id} hover>
                  <TableCell>{emp.id}</TableCell>
                  <TableCell>{emp.name}</TableCell>
                  <TableCell>{emp.email}</TableCell>
                  <TableCell>
                    <Box component="span" sx={getRoleStyle()}>
                      {emp.role}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <EmployeeTypeChip type={emp.employeeType} size="small" />
                  </TableCell>
                  <TableCell>{emp.hireDate}</TableCell>
                  <TableCell>
                    <Box component="span" sx={getStatusStyle(emp.status)}>
                      {emp.status}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1}>
                      <IconButton sx={{ color: "#1976d2" }} onClick={() => handleView(emp)} title="View Details">
                        <VisibilityIcon />
                      </IconButton>
                      <IconButton sx={{ color: "#424242" }} onClick={() => handleEdit(emp)} title="Edit">
                        <EditIcon />
                      </IconButton>
                      <IconButton sx={{ color: "#d32f2f" }} onClick={() => handleDelete(emp)} title="Delete">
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
        <DialogTitle>Employee Details</DialogTitle>
        <DialogContent>
          {selectedEmployee && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>ID:</strong> {selectedEmployee.id}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Name:</strong> {selectedEmployee.name}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Email:</strong> {selectedEmployee.email}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Role:</strong> {selectedEmployee.role}</Typography>
              <Box sx={{ mb: 1, display: "flex", alignItems: "center", gap: 1 }}>
                <strong>Employee Type:</strong>
                <EmployeeTypeChip type={selectedEmployee.employeeType} />
              </Box>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Hire Date:</strong> {selectedEmployee.hireDate}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Status:</strong> {selectedEmployee.status}</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Add Dialog */}
      <Dialog open={addDialogOpen} onClose={() => setAddDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Employee</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              label="Full Name"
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
            <FormControl fullWidth>
              <InputLabel>Role</InputLabel>
              <Select
                name="role"
                value={formData.role}
                label="Role"
                onChange={handleFormChange}
              >
                <MenuItem value="Employee">Employee</MenuItem>
                <MenuItem value="Manager">Manager</MenuItem>
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>Employee Type</InputLabel>
              <Select
                name="employeeType"
                value={formData.employeeType}
                label="Employee Type"
                onChange={handleFormChange}
              >
                <MenuItem value="">
                  <em>Not specified</em>
                </MenuItem>
                <MenuItem value="FOOD_SERVICE">
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <EmployeeTypeChip type="FOOD_SERVICE" showTooltip={false} />
                  </Box>
                </MenuItem>
                <MenuItem value="BEAUTY_SPA">
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <EmployeeTypeChip type="BEAUTY_SPA" showTooltip={false} />
                  </Box>
                </MenuItem>
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                name="status"
                value={formData.status}
                label="Status"
                onChange={handleFormChange}
              >
                <MenuItem value="Active">Active</MenuItem>
                <MenuItem value="Inactive">Inactive</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveAdd} variant="contained" disabled={!formData.name || !formData.email}>
            Add Employee
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Employee</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              label="Full Name"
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
            <FormControl fullWidth>
              <InputLabel>Role</InputLabel>
              <Select
                name="role"
                value={formData.role}
                label="Role"
                onChange={handleFormChange}
              >
                <MenuItem value="Employee">Employee</MenuItem>
                <MenuItem value="Manager">Manager</MenuItem>
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>Employee Type</InputLabel>
              <Select
                name="employeeType"
                value={formData.employeeType}
                label="Employee Type"
                onChange={handleFormChange}
              >
                <MenuItem value="">
                  <em>Not specified</em>
                </MenuItem>
                <MenuItem value="FOOD_SERVICE">
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <EmployeeTypeChip type="FOOD_SERVICE" showTooltip={false} />
                  </Box>
                </MenuItem>
                <MenuItem value="BEAUTY_SPA">
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <EmployeeTypeChip type="BEAUTY_SPA" showTooltip={false} />
                  </Box>
                </MenuItem>
              </Select>
            </FormControl>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                name="status"
                value={formData.status}
                label="Status"
                onChange={handleFormChange}
              >
                <MenuItem value="Active">Active</MenuItem>
                <MenuItem value="Inactive">Inactive</MenuItem>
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
            Are you sure you want to delete "{selectedEmployee?.name}"? This action cannot be undone.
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
