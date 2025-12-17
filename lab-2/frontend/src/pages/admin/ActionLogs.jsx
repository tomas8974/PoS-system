import React, { useState, useEffect } from "react";
import {
  Typography,
  Box,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper,
  IconButton,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Pagination,
  Stack,
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import AdminLayout from "../../components/layout/AdminLayout";
import MerchantSelector from "../../components/common/MerchantSelector";
import { useAuth } from "../../context/AuthContext";
import { fetchLogs, fetchActionTypes } from "../../api/auditApi";
import { formatApiError } from "../../utils/errorUtils";

export default function ActionLogs() {
  const { user: authUser } = useAuth();
  const isManager = authUser?.role === "MANAGER";
  const [selectedMerchantId, setSelectedMerchantId] = useState(
    isManager ? authUser?.merchantId : ""
  );

  // If manager, auto-set their merchant ID
  useEffect(() => {
    if (isManager && authUser?.merchantId) {
      setSelectedMerchantId(authUser.merchantId);
    }
  }, [isManager, authUser?.merchantId]);

  // Data state
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Pagination state
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const pageSize = 15;

  // Filter state
  const [actionTypes, setActionTypes] = useState([]);
  const [selectedActionType, setSelectedActionType] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // Detail dialog state
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);

  // Fetch action types on mount
  useEffect(() => {
    const loadActionTypes = async () => {
      try {
        const types = await fetchActionTypes();
        setActionTypes(types || []);
      } catch (err) {
        console.error("Failed to load action types:", err);
      }
    };
    loadActionTypes();
  }, []);

  // Fetch logs when merchant or filters change
  useEffect(() => {
    if (!selectedMerchantId) {
      setLogs([]);
      return;
    }

    const loadLogs = async () => {
      try {
        setLoading(true);
        setError(null);

        const data = await fetchLogs(selectedMerchantId, {
          page,
          size: pageSize,
          actionType: selectedActionType || undefined,
        });

        setLogs(data.content || []);
        setTotalPages(data.totalPages || 0);
      } catch (err) {
        console.error("Failed to load logs:", err);
        setError(formatApiError(err, "Unable to load action logs"));
        setLogs([]);
      } finally {
        setLoading(false);
      }
    };

    loadLogs();
  }, [selectedMerchantId, page, selectedActionType]);

  // Handle page change
  const handlePageChange = (event, value) => {
    setPage(value - 1);
  };

  // Handle action type filter change
  const handleActionTypeChange = (event) => {
    setSelectedActionType(event.target.value);
    setPage(0);
  };

  // Handle view details
  const handleViewDetails = (log) => {
    setSelectedLog(log);
    setDetailDialogOpen(true);
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  // Format action type for display
  const formatActionType = (actionType) => {
    if (!actionType) return "Unknown";
    const parts = actionType.split(".");
    if (parts.length === 2) {
      return `${parts[0].charAt(0).toUpperCase() + parts[0].slice(1)} - ${parts[1].replace(/_/g, " ")}`;
    }
    return actionType;
  };

  // Get chip color based on action type
  const getActionTypeColor = (actionType) => {
    if (!actionType) return "default";
    if (actionType.includes("created")) return "success";
    if (actionType.includes("updated") || actionType.includes("status")) return "info";
    if (actionType.includes("deleted") || actionType.includes("cancelled")) return "error";
    if (actionType.includes("assigned") || actionType.includes("removed")) return "warning";
    if (actionType.includes("payment") || actionType.includes("captured")) return "secondary";
    if (actionType.includes("refund")) return "error";
    return "default";
  };

  // Filter logs by search term
  const filteredLogs = logs.filter((log) => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      log.actorName?.toLowerCase().includes(search) ||
      log.actionType?.toLowerCase().includes(search) ||
      log.targetType?.toLowerCase().includes(search) ||
      log.targetId?.toLowerCase().includes(search)
    );
  });

  // Render JSON data in a readable format
  const renderJsonData = (data, label) => {
    if (!data || Object.keys(data).length === 0) {
      return (
        <Box sx={{ mb: 2 }}>
          <Typography variant="subtitle2" color="text.secondary">{label}:</Typography>
          <Typography variant="body2" color="text.disabled">None</Typography>
        </Box>
      );
    }
    return (
      <Box sx={{ mb: 2 }}>
        <Typography variant="subtitle2" color="text.secondary">{label}:</Typography>
        <Paper variant="outlined" sx={{ p: 1.5, mt: 0.5, bgcolor: "#f5f5f5", maxHeight: 200, overflow: "auto" }}>
          <pre style={{ margin: 0, fontSize: "0.75rem", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
            {JSON.stringify(data, null, 2)}
          </pre>
        </Paper>
      </Box>
    );
  };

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
          Action Logs
        </Typography>
      </Box>

      {/* Merchant Selector - Only for ADMIN/SUPER_ADMIN, not MANAGER */}
      {!isManager && (
        <MerchantSelector
          value={selectedMerchantId}
          onChange={(id) => {
            setSelectedMerchantId(id);
            setPage(0);
          }}
          label="Select Business"
        />
      )}

      {selectedMerchantId && (
        <>
          {/* Filters */}
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 2 }}>
            <TextField
              placeholder="Search by actor, action, or target..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              size="small"
              sx={{ flex: 1 }}
            />
            <FormControl size="small" sx={{ minWidth: 200 }}>
              <InputLabel>Action Type</InputLabel>
              <Select
                value={selectedActionType}
                onChange={handleActionTypeChange}
                label="Action Type"
              >
                <MenuItem value="">All Actions</MenuItem>
                {actionTypes.map((type) => (
                  <MenuItem key={type} value={type}>
                    {formatActionType(type)}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>

          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
              <CircularProgress />
            </Box>
          ) : error ? (
            <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
          ) : (
            <>
              <TableContainer
                component={Paper}
                sx={{
                  borderRadius: 2,
                  boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
                  maxHeight: 500,
                  overflowY: "auto",
                }}
              >
                <Table stickyHeader size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: "#f5f5f5" }}>
                      {["Time", "Actor", "Action", "Target", "Details"].map((head) => (
                        <TableCell key={head} sx={{ fontWeight: "bold", color: "text.primary" }}>
                          {head}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredLogs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                          <Typography color="text.secondary">
                            No action logs found
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ) : filteredLogs.map((log) => (
                      <TableRow key={log.id} hover>
                        <TableCell sx={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}>
                          {formatDate(log.createdAt)}
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{log.actorName || "System"}</Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={formatActionType(log.actionType)}
                            color={getActionTypeColor(log.actionType)}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {log.targetType}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: "monospace" }}>
                            {log.targetId?.substring(0, 8)}...
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <IconButton
                            sx={{ color: "#1976d2" }}
                            onClick={() => handleViewDetails(log)}
                            title="View Details"
                            size="small"
                          >
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              {/* Pagination */}
              {totalPages > 1 && (
                <Box sx={{ display: "flex", justifyContent: "center", mt: 2 }}>
                  <Pagination
                    count={totalPages}
                    page={page + 1}
                    onChange={handlePageChange}
                    color="primary"
                    showFirstButton
                    showLastButton
                  />
                </Box>
              )}
            </>
          )}
        </>
      )}

      {/* Detail Dialog */}
      <Dialog open={detailDialogOpen} onClose={() => setDetailDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          Action Log Details
        </DialogTitle>
        <DialogContent>
          {selectedLog && (
            <Box sx={{ mt: 2 }}>
              <Stack direction="row" spacing={4} sx={{ mb: 3 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary">Log ID</Typography>
                  <Typography variant="body2" sx={{ fontFamily: "monospace" }}>{selectedLog.id}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Time</Typography>
                  <Typography variant="body2">{formatDate(selectedLog.createdAt)}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Actor</Typography>
                  <Typography variant="body2">{selectedLog.actorName || "System"}</Typography>
                </Box>
              </Stack>

              <Stack direction="row" spacing={4} sx={{ mb: 3 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary">Action Type</Typography>
                  <Box sx={{ mt: 0.5 }}>
                    <Chip
                      label={formatActionType(selectedLog.actionType)}
                      color={getActionTypeColor(selectedLog.actionType)}
                      size="small"
                    />
                  </Box>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Target Type</Typography>
                  <Typography variant="body2">{selectedLog.targetType}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Target ID</Typography>
                  <Typography variant="body2" sx={{ fontFamily: "monospace", fontSize: "0.8rem" }}>
                    {selectedLog.targetId || "N/A"}
                  </Typography>
                </Box>
              </Stack>

              {renderJsonData(selectedLog.dataBefore, "Data Before")}
              {renderJsonData(selectedLog.dataAfter, "Data After")}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </AdminLayout>
  );
}
