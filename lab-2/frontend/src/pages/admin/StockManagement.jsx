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
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  Alert,
  CircularProgress,
  Chip,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import InventoryIcon from "@mui/icons-material/Inventory";
import LockIcon from "@mui/icons-material/Lock";
import AdminLayout from "../../components/layout/AdminLayout";
import MerchantSelector from "../../components/common/MerchantSelector";
import { useAuth } from "../../context/AuthContext";
import { fetchMerchantById } from "../../api/merchantApi";
import stockApi from "../../api/stockApi";
import { formatApiError } from "../../utils/errorUtils";

export default function StockManagement() {
  const { user } = useAuth();

  // MANAGER uses their own merchantId, ADMIN/SUPER_ADMIN can select
  const isManager = user?.role === "MANAGER";
  const [selectedMerchantId, setSelectedMerchantId] = useState(
    isManager ? user?.merchantId : ""
  );

  // Merchant info (for plan check)
  const [merchantInfo, setMerchantInfo] = useState(null);
  const [loadingMerchant, setLoadingMerchant] = useState(false);

  // Data state
  const [stockItems, setStockItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Modal states
  const [restockDialogOpen, setRestockDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [restockQuantity, setRestockQuantity] = useState("");
  const [saving, setSaving] = useState(false);

  // Snackbar state
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // If manager, auto-set their merchant ID
  useEffect(() => {
    if (isManager && user?.merchantId) {
      setSelectedMerchantId(user.merchantId);
    }
  }, [isManager, user?.merchantId]);

  // Fetch merchant info when merchant changes
  useEffect(() => {
    if (!selectedMerchantId) {
      setMerchantInfo(null);
      setStockItems([]);
      return;
    }

    const loadMerchantInfo = async () => {
      setLoadingMerchant(true);
      try {
        const info = await fetchMerchantById(selectedMerchantId);
        setMerchantInfo(info);
      } catch (err) {
        console.error("Failed to fetch merchant info:", err);
        setMerchantInfo(null);
      } finally {
        setLoadingMerchant(false);
      }
    };

    loadMerchantInfo();
  }, [selectedMerchantId]);

  // Check if inventory is enabled (PRO plan only)
  const isInventoryEnabled = merchantInfo?.plan === "PRO";

  // Fetch stock when merchant changes and is PRO
  useEffect(() => {
    if (!selectedMerchantId || !isInventoryEnabled) {
      setStockItems([]);
      return;
    }

    const loadStock = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await stockApi.getStockByMerchant(selectedMerchantId);
        setStockItems(data);
      } catch (err) {
        console.error("Failed to fetch stock:", err);
        setError(formatApiError(err, "Unable to load stock data."));
      } finally {
        setLoading(false);
      }
    };

    loadStock();
  }, [selectedMerchantId, isInventoryEnabled]);

  // Handlers
  const handleRestock = (item) => {
    setSelectedItem(item);
    setRestockQuantity("");
    setRestockDialogOpen(true);
  };

  const handleConfirmRestock = async () => {
    if (!selectedItem || !restockQuantity) return;

    const qty = parseInt(restockQuantity, 10);
    if (isNaN(qty) || qty <= 0) {
      setSnackbar({ open: true, message: "Please enter a valid quantity", severity: "warning" });
      return;
    }

    setSaving(true);
    try {
      await stockApi.restockItem(selectedItem.productId, qty);

      // Update local state
      setStockItems((prev) =>
        prev.map((item) =>
          item.productId === selectedItem.productId
            ? {
                ...item,
                quantityOnHand: item.quantityOnHand + qty,
                availableQuantity: item.availableQuantity + qty,
              }
            : item
        )
      );

      setRestockDialogOpen(false);
      setSnackbar({
        open: true,
        message: `Added ${qty} units to ${selectedItem.productName}`,
        severity: "success",
      });
    } catch (err) {
      console.error("Failed to restock:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to restock item."),
        severity: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const getStockStatus = (item) => {
    const available = item.availableQuantity;
    if (available <= 0) return { label: "Out of Stock", color: "error" };
    if (available <= 10) return { label: "Low Stock", color: "warning" };
    return { label: "In Stock", color: "success" };
  };

  return (
    <AdminLayout>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
          <InventoryIcon sx={{ fontSize: 32, color: "#424242" }} />
          <Typography variant="h5" sx={{ fontWeight: "bold" }}>
            Stock Management
          </Typography>
        </Box>
      </Box>

      {/* Merchant Selector - Only for ADMIN/SUPER_ADMIN, not MANAGER */}
      {!isManager && (
        <MerchantSelector
          value={selectedMerchantId}
          onChange={setSelectedMerchantId}
          label="Select Business"
        />
      )}

      {/* Loading merchant info */}
      {loadingMerchant && (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CircularProgress />
        </Box>
      )}

      {/* Not PRO plan - show upgrade message */}
      {selectedMerchantId && !loadingMerchant && !isInventoryEnabled && (
        <Paper
          sx={{
            p: 6,
            textAlign: "center",
            bgcolor: "#f5f5f5",
            borderRadius: 2,
            mt: 2,
          }}
        >
          <LockIcon sx={{ fontSize: 64, color: "#bdbdbd", mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            Inventory Management is a PRO Feature
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            This business is on the <strong>{merchantInfo?.plan || "FREE"}</strong> plan.
            Upgrade to PRO to enable stock tracking and inventory management.
          </Typography>
          <Chip
            label={`Current Plan: ${merchantInfo?.plan || "FREE"}`}
            color="default"
            sx={{ mt: 1 }}
          />
        </Paper>
      )}

      {/* PRO plan - show stock table */}
      {selectedMerchantId && !loadingMerchant && isInventoryEnabled && (
        <>
          {loading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
              <CircularProgress />
            </Box>
          ) : error ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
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
                    {["Product", "SKU", "On Hand", "Reserved", "Available", "Status", "Actions"].map(
                      (head) => (
                        <TableCell key={head} sx={{ fontWeight: "bold", color: "text.primary" }}>
                          {head}
                        </TableCell>
                      )
                    )}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {stockItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                        <Typography color="text.secondary">
                          No stock items found for this business
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    stockItems.map((item) => {
                      const status = getStockStatus(item);
                      return (
                        <TableRow key={item.id} hover>
                          <TableCell sx={{ fontWeight: 500 }}>{item.productName}</TableCell>
                          <TableCell sx={{ fontFamily: "monospace", fontSize: "0.85rem" }}>
                            {item.productSku || "-"}
                          </TableCell>
                          <TableCell>{item.quantityOnHand}</TableCell>
                          <TableCell sx={{ color: item.reservedQuantity > 0 ? "warning.main" : "text.secondary" }}>
                            {item.reservedQuantity}
                          </TableCell>
                          <TableCell sx={{ fontWeight: "bold" }}>{item.availableQuantity}</TableCell>
                          <TableCell>
                            <Chip label={status.label} color={status.color} size="small" />
                          </TableCell>
                          <TableCell>
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<AddIcon />}
                              onClick={() => handleRestock(item)}
                            >
                              Restock
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </>
      )}

      {/* Restock Dialog */}
      <Dialog open={restockDialogOpen} onClose={() => setRestockDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Restock {selectedItem?.productName}</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Current stock: <strong>{selectedItem?.quantityOnHand}</strong> (
              {selectedItem?.availableQuantity} available)
            </Typography>
            <TextField
              label="Quantity to Add"
              type="number"
              value={restockQuantity}
              onChange={(e) => setRestockQuantity(e.target.value)}
              fullWidth
              autoFocus
              inputProps={{ min: 1 }}
              helperText="Enter the number of units to add to stock"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRestockDialogOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirmRestock}
            variant="contained"
            disabled={!restockQuantity || saving}
          >
            {saving ? "Adding..." : "Add Stock"}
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
