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
import EmployeeTypeChip from "../../components/common/EmployeeTypeChip";
import AdminLayout from "../../components/layout/AdminLayout";
import MerchantSelector from "../../components/common/MerchantSelector";
import { fetchUsersByMerchant, createUser, updateUser, deleteUser } from "../../api/userApi";

export default function EmployeeManagement() {
  const [selectedMerchantId, setSelectedMerchantId] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // Data state
  const [employeeData, setEmployeeData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Modal states
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [saving, setSaving] = useState(false);

  // Snackbar state
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "EMPLOYEE",
    employeeType: "",
  });

  // Map backend user data to frontend format - matching actual backend fields
  const mapUserToEmployee = (user) => ({
    id: user.id,
    name: user.fullName || user.full_name, // Handle both camelCase and snake_case
    email: user.email,
    role: user.role === "MANAGER" ? "Manager" : user.role === "OWNER" ? "Owner" : "Employee",
    backendRole: user.role,
    employeeType: user.employeeType || user.employee_type || "",
    hireDate: user.hireDate || user.hire_date || user.createdAt || user.created_at 
      ? new Date(user.hireDate || user.hire_date || user.createdAt || user.created_at).toISOString().split("T")[0] 
      : "N/A",
    status: (user.status || "ACTIVE") === "ACTIVE" ? "Active" : "Inactive",
    backendStatus: user.status || "ACTIVE",
    merchantId: user.merchantId || user.merchant_id,
  });

  // Fetch employees when merchant changes
  useEffect(() => {
    if (!selectedMerchantId) {
      setEmployeeData([]);
      return;
    }

    const loadEmployees = async () => {
      try {
        setLoading(true);
        setError(null);
        
        console.log("Fetching employees for merchant:", selectedMerchantId);
        
        // Try the merchant-specific endpoint first
        let data;
        try {
          data = await fetchUsersByMerchant(selectedMerchantId);
          console.log("Raw data from fetchUsersByMerchant:", data);
        } catch (merchantErr) {
          console.warn("fetchUsersByMerchant failed, falling back to fetchUsers:", merchantErr);
          
          // Fallback: Fetch all users and filter on frontend
          const { fetchUsers } = await import("../../api/userApi");
          const allUsers = await fetchUsers();
          console.log("Raw data from fetchUsers:", allUsers);
          
          // Filter on frontend
          data = allUsers.filter(user => {
            const userMerchantId = user.merchantId || user.merchant_id;
            return userMerchantId === selectedMerchantId;
          });
          console.log("Filtered data:", data);
        }
        
        // Handle if data is not an array
        if (!Array.isArray(data)) {
          console.error("Expected array but got:", typeof data, data);
          setError("Invalid data format received from server");
          setEmployeeData([]);
          return;
        }
        
        // Filter to only show EMPLOYEE role users with matching merchant_id
        const employees = data
          .filter(user => {
            const userMerchantId = user.merchantId || user.merchant_id;
            const userRole = user.role;
            console.log("Checking user:", { 
              email: user.email, 
              role: userRole, 
              merchantId: userMerchantId,
              selectedMerchantId 
            });
            return userRole === "EMPLOYEE" && userMerchantId === selectedMerchantId;
          })
          .map(mapUserToEmployee);
        
        console.log("Filtered employees:", employees);
        setEmployeeData(employees);
      } catch (err) {
        console.error("Failed to fetch employees - Full error:", err);
        console.error("Error response:", err.response);
        console.error("Error message:", err.message);
        setError(err.response?.data?.message || err.response?.data?.error || err.message || "Failed to load employees");
      } finally {
        setLoading(false);
      }
    };

    loadEmployees();
  }, [selectedMerchantId]);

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
      password: "",
      role: employee.backendRole || "EMPLOYEE",
      employeeType: employee.employeeType || "",
    });
    setEditDialogOpen(true);
  };

  const handleAdd = () => {
    if (!selectedMerchantId) {
      setSnackbar({ open: true, message: "Please select a business first", severity: "warning" });
      return;
    }
    setFormData({ name: "", email: "", password: "", role: "EMPLOYEE", employeeType: "" });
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

  const handleSaveAdd = async () => {
    if (!selectedMerchantId) return;

    setSaving(true);
    try {
      const userData = {
        merchantId: selectedMerchantId,
        fullName: formData.name,
        email: formData.email,
        password: formData.password,
        role: formData.role,
        employeeType: formData.employeeType || null,
      };
      const newUser = await createUser(userData);
      setEmployeeData((prev) => [mapUserToEmployee(newUser), ...prev]);
      setAddDialogOpen(false);
      setSnackbar({ open: true, message: "Employee added successfully!", severity: "success" });
      
      // Clear form
      setFormData({ name: "", email: "", password: "", role: "EMPLOYEE", employeeType: "" });
    } catch (err) {
      console.error("Failed to create employee:", err);
      setSnackbar({
        open: true,
        message: err.response?.data?.message || "Failed to add employee",
        severity: "error"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedEmployee) return;

    setSaving(true);
    try {
      const userData = {
        fullName: formData.name,
        email: formData.email,
        employeeType: formData.employeeType || null,
      };
      
      // Only include password if it's been changed
      if (formData.password) {
        userData.password = formData.password;
      }
      
      const updatedUser = await updateUser(selectedEmployee.id, userData);
      setEmployeeData((prev) =>
        prev.map((e) =>
          e.id === selectedEmployee.id ? mapUserToEmployee(updatedUser) : e
        )
      );
      setEditDialogOpen(false);
      setSnackbar({ open: true, message: "Employee updated successfully!", severity: "success" });
      
      // Clear form
      setFormData({ name: "", email: "", password: "", role: "EMPLOYEE", employeeType: "" });
    } catch (err) {
      console.error("Failed to update employee:", err);
      setSnackbar({
        open: true,
        message: err.response?.data?.message || "Failed to update employee",
        severity: "error"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedEmployee) return;

    setSaving(true);
    try {
      await deleteUser(selectedEmployee.id);
      setEmployeeData((prev) => prev.filter((e) => e.id !== selectedEmployee.id));
      setDeleteDialogOpen(false);
      setSnackbar({ open: true, message: "Employee deleted successfully!", severity: "success" });
    } catch (err) {
      console.error("Failed to delete employee:", err);
      setSnackbar({
        open: true,
        message: err.response?.data?.message || "Failed to delete employee",
        severity: "error"
      });
    } finally {
      setSaving(false);
    }
  };

  const filteredEmployees = employeeData.filter(
    (emp) =>
      (emp.id?.toString() || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (emp.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (emp.email || "").toLowerCase().includes(searchTerm.toLowerCase())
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
          Employee Management
        </Typography>
        <Button
          variant="contained"
          onClick={handleAdd}
          disabled={!selectedMerchantId}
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

      {/* Merchant Selector */}
      <MerchantSelector
        value={selectedMerchantId}
        onChange={setSelectedMerchantId}
        label="Select Business"
      />

      {selectedMerchantId && (
        <>
          <TextField
            fullWidth
            placeholder="Search by ID, name, or email"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{ mb: 2 }}
            size="medium"
          />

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
                  {filteredEmployees.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">
                          No employees found for this business
                        </Typography>
                        <Button
                          variant="outlined"
                          onClick={handleAdd}
                          sx={{ mt: 2 }}
                        >
                          Add First Employee
                        </Button>
                      </TableCell>
                    </TableRow>
                  ) : filteredEmployees.map((emp) => (
                    <TableRow key={emp.id} hover>
                      <TableCell sx={{ fontFamily: "monospace", fontSize: "0.8rem" }}>
                        {emp.id?.substring(0, 8)}...
                      </TableCell>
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
          )}
        </>
      )}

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
            <TextField
              label="Password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleFormChange}
              fullWidth
              required
              helperText="Minimum 6 characters"
            />
            <FormControl fullWidth>
              <InputLabel>Role</InputLabel>
              <Select
                name="role"
                value={formData.role}
                label="Role"
                onChange={handleFormChange}
              >
                <MenuItem value="EMPLOYEE">Employee</MenuItem>
                <MenuItem value="MANAGER">Manager</MenuItem>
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
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddDialogOpen(false)} disabled={saving}>Cancel</Button>
          <Button
            onClick={handleSaveAdd}
            variant="contained"
            disabled={!formData.name || !formData.email || !formData.password || saving}
          >
            {saving ? "Adding..." : "Add Employee"}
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
            <TextField
              label="New Password (optional)"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleFormChange}
              fullWidth
              helperText="Leave blank to keep current password"
            />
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
            Are you sure you want to delete "{selectedEmployee?.name}"? This action cannot be undone.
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