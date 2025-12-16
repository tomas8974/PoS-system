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
import SupervisorAccountIcon from "@mui/icons-material/SupervisorAccount";
import Chip from "@mui/material/Chip";
import EmployeeTypeChip from "../../components/common/EmployeeTypeChip";
import AdminLayout from "../../components/layout/AdminLayout";
import { useAuth } from "../../context/AuthContext";
import { fetchUsersByMerchant, createUser, updateUser, deleteUser, getManagers, assignManager, removeManager } from "../../api/userApi";
import { formatApiError } from "../../utils/errorUtils";

export default function EmployeeManagement() {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");

  // Data state
  const [employeeData, setEmployeeData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal states
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [managerDialogOpen, setManagerDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [selectedEmployeeManagers, setSelectedEmployeeManagers] = useState([]);
  const [availableManagers, setAvailableManagers] = useState([]);
  const [selectedManagerToAdd, setSelectedManagerToAdd] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingManagers, setLoadingManagers] = useState(false);

  // Snackbar state
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "EMPLOYEE",
    employeeType: "",
    status: "Active",
  });

  // Map backend user data to frontend format
  const mapUserToEmployee = (user) => ({
    id: user.id,
    name: user.fullName,
    email: user.email,
    role: user.role === "MANAGER" ? "Manager" : "Employee",
    backendRole: user.role,
    employeeType: user.employeeType || "",
    hireDate: user.createdAt ? new Date(user.createdAt).toISOString().split("T")[0] : "N/A",
    status: user.status === "ACTIVE" ? "Active" : "Inactive",
    backendStatus: user.status,
  });

  // Fetch employees on mount
  useEffect(() => {
    const loadEmployees = async () => {
      if (!user?.merchantId) return;

      try {
        setLoading(true);
        setError(null);
        const data = await fetchUsersByMerchant(user.merchantId);
        setEmployeeData(data.map(mapUserToEmployee));
      } catch (err) {
        console.error("Failed to fetch employees:", err);
        setError(formatApiError(err, "Unable to load employees. Please refresh the page."));
      } finally {
        setLoading(false);
      }
    };

    loadEmployees();
  }, [user?.merchantId]);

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
      status: employee.status,
    });
    setEditDialogOpen(true);
  };

  const handleAdd = () => {
    setFormData({ name: "", email: "", password: "", role: "EMPLOYEE", employeeType: "", status: "Active" });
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
    if (!user?.merchantId) return;

    setSaving(true);
    try {
      const userData = {
        merchantId: user.merchantId,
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
    } catch (err) {
      console.error("Failed to create employee:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to add employee. Please try again."),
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
      const updatedUser = await updateUser(selectedEmployee.id, userData);
      setEmployeeData((prev) =>
        prev.map((e) =>
          e.id === selectedEmployee.id ? mapUserToEmployee(updatedUser) : e
        )
      );
      setEditDialogOpen(false);
      setSnackbar({ open: true, message: "Employee updated successfully!", severity: "success" });
    } catch (err) {
      console.error("Failed to update employee:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to update employee. Please try again."),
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
        message: formatApiError(err, "Unable to remove employee. Please try again."),
        severity: "error"
      });
    } finally {
      setSaving(false);
    }
  };

  // Manager handlers
  const handleManageManagers = async (employee) => {
    setSelectedEmployee(employee);
    setLoadingManagers(true);
    setManagerDialogOpen(true);
    setSelectedManagerToAdd("");

    try {
      // Fetch current managers for this employee
      const managers = await getManagers(employee.id);
      setSelectedEmployeeManagers(managers);

      // Available managers are users with MANAGER or ADMIN role (excluding current user's managers)
      const managerIds = managers.map(m => m.id);
      const available = employeeData.filter(
        e => (e.backendRole === "MANAGER" || e.backendRole === "ADMIN") &&
             e.id !== employee.id &&
             !managerIds.includes(e.id)
      );
      setAvailableManagers(available);
    } catch (err) {
      console.error("Failed to fetch managers:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to load managers."),
        severity: "error"
      });
    } finally {
      setLoadingManagers(false);
    }
  };

  const handleAssignManager = async () => {
    if (!selectedEmployee || !selectedManagerToAdd) return;

    setSaving(true);
    try {
      await assignManager(selectedEmployee.id, selectedManagerToAdd);

      // Refresh managers list
      const managers = await getManagers(selectedEmployee.id);
      setSelectedEmployeeManagers(managers);

      // Update available managers
      const managerIds = managers.map(m => m.id);
      const available = employeeData.filter(
        e => (e.backendRole === "MANAGER" || e.backendRole === "ADMIN") &&
             e.id !== selectedEmployee.id &&
             !managerIds.includes(e.id)
      );
      setAvailableManagers(available);
      setSelectedManagerToAdd("");

      setSnackbar({ open: true, message: "Manager assigned successfully!", severity: "success" });
    } catch (err) {
      console.error("Failed to assign manager:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to assign manager."),
        severity: "error"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveManager = async (managerId) => {
    if (!selectedEmployee) return;

    setSaving(true);
    try {
      await removeManager(selectedEmployee.id, managerId);

      // Refresh managers list
      const managers = await getManagers(selectedEmployee.id);
      setSelectedEmployeeManagers(managers);

      // Update available managers
      const managerIds = managers.map(m => m.id);
      const available = employeeData.filter(
        e => (e.backendRole === "MANAGER" || e.backendRole === "ADMIN") &&
             e.id !== selectedEmployee.id &&
             !managerIds.includes(e.id)
      );
      setAvailableManagers(available);

      setSnackbar({ open: true, message: "Manager removed successfully!", severity: "success" });
    } catch (err) {
      console.error("Failed to remove manager:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to remove manager."),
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
                {["Employee-ID", "Full Name", "Email", "Role", "Type", "Hire Date", "Status", "Managers", "Actions"].map((head) => (
                  <TableCell key={head} sx={{ fontWeight: "bold", color: "text.primary" }}>
                    {head}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredEmployees.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">No employees found</Typography>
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
                    <IconButton
                      sx={{ color: "#7b1fa2" }}
                      onClick={() => handleManageManagers(emp)}
                      title="Manage Managers"
                      size="small"
                    >
                      <SupervisorAccountIcon />
                    </IconButton>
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

      {/* Manager Assignment Dialog */}
      <Dialog open={managerDialogOpen} onClose={() => setManagerDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Manage Managers for {selectedEmployee?.name}</DialogTitle>
        <DialogContent>
          {loadingManagers ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Box sx={{ mt: 2 }}>
              {/* Current Managers */}
              <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: "bold" }}>
                Current Managers
              </Typography>
              {selectedEmployeeManagers.length === 0 ? (
                <Typography color="text.secondary" sx={{ mb: 2 }}>
                  No managers assigned
                </Typography>
              ) : (
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2 }}>
                  {selectedEmployeeManagers.map((manager) => (
                    <Chip
                      key={manager.id}
                      label={manager.fullName || manager.email}
                      onDelete={() => handleRemoveManager(manager.id)}
                      color="primary"
                      variant="outlined"
                      disabled={saving}
                    />
                  ))}
                </Box>
              )}

              {/* Add Manager */}
              <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: "bold", mt: 3 }}>
                Add Manager
              </Typography>
              {availableManagers.length === 0 ? (
                <Typography color="text.secondary">
                  No available managers to assign
                </Typography>
              ) : (
                <Box sx={{ display: "flex", gap: 2, alignItems: "flex-start" }}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Select Manager</InputLabel>
                    <Select
                      value={selectedManagerToAdd}
                      label="Select Manager"
                      onChange={(e) => setSelectedManagerToAdd(e.target.value)}
                    >
                      {availableManagers.map((mgr) => (
                        <MenuItem key={mgr.id} value={mgr.id}>
                          {mgr.name} ({mgr.backendRole})
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <Button
                    variant="contained"
                    onClick={handleAssignManager}
                    disabled={!selectedManagerToAdd || saving}
                    sx={{ minWidth: 100 }}
                  >
                    {saving ? "Adding..." : "Add"}
                  </Button>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setManagerDialogOpen(false)}>Close</Button>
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
