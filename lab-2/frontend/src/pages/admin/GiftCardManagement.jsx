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
import DeleteIcon from "@mui/icons-material/Delete";
import SearchIcon from "@mui/icons-material/Search";
import AdminLayout from "../../components/layout/AdminLayout";
import { useAuth } from "../../context/AuthContext";
import giftCardApi from "../../api/giftCardApi";
import { formatApiError } from "../../utils/errorUtils";

export default function GiftCardManagement() {
  const { user } = useAuth();

  // Data state
  const [giftCards, setGiftCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [balanceDialogOpen, setBalanceDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState(null);
  const [saving, setSaving] = useState(false);

  // Snackbar state
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Form state
  const [formData, setFormData] = useState({
    code: "",
    balanceCents: "",
    expiresAt: "",
  });

  // Balance check state
  const [balanceCheckCode, setBalanceCheckCode] = useState("");
  const [balanceResult, setBalanceResult] = useState(null);
  const [checkingBalance, setCheckingBalance] = useState(false);

  // Fetch gift cards on mount
  useEffect(() => {
    const loadGiftCards = async () => {
      if (!user?.merchantId) return;

      try {
        setLoading(true);
        setError(null);
        const data = await giftCardApi.getGiftCards(user.merchantId);
        setGiftCards(data);
      } catch (err) {
        console.error("Failed to fetch gift cards:", err);
        setError(formatApiError(err, "Unable to load gift cards."));
      } finally {
        setLoading(false);
      }
    };

    loadGiftCards();
  }, [user?.merchantId]);

  // Handlers
  const handleCreate = () => {
    setFormData({ code: "", balanceCents: "", expiresAt: "" });
    setCreateDialogOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveCreate = async () => {
    if (!user?.merchantId) return;

    setSaving(true);
    try {
      const data = {
        merchantId: user.merchantId,
        code: formData.code.toUpperCase(),
        balanceCents: Math.round(parseFloat(formData.balanceCents) * 100),
        expiresAt: formData.expiresAt || null,
      };
      const newCard = await giftCardApi.createGiftCard(data);
      setGiftCards((prev) => [newCard, ...prev]);
      setCreateDialogOpen(false);
      setSnackbar({ open: true, message: "Gift card created successfully!", severity: "success" });
    } catch (err) {
      console.error("Failed to create gift card:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to create gift card."),
        severity: "error"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (card) => {
    setSelectedCard(card);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!selectedCard) return;

    setSaving(true);
    try {
      await giftCardApi.deactivateGiftCard(selectedCard.id);
      setGiftCards((prev) => prev.filter((c) => c.id !== selectedCard.id));
      setDeleteDialogOpen(false);
      setSnackbar({ open: true, message: "Gift card deactivated!", severity: "success" });
    } catch (err) {
      console.error("Failed to deactivate gift card:", err);
      setSnackbar({
        open: true,
        message: formatApiError(err, "Unable to deactivate gift card."),
        severity: "error"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCheckBalance = async () => {
    if (!balanceCheckCode || !user?.merchantId) return;

    setCheckingBalance(true);
    setBalanceResult(null);
    try {
      const result = await giftCardApi.getGiftCardBalance(balanceCheckCode, user.merchantId);
      setBalanceResult(result);
    } catch (err) {
      console.error("Failed to check balance:", err);
      setBalanceResult({ error: formatApiError(err, "Gift card not found.") });
    } finally {
      setCheckingBalance(false);
    }
  };

  const formatCurrency = (cents) => {
    return `EUR ${(cents / 100).toFixed(2)}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Never";
    return new Date(dateString).toLocaleDateString();
  };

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

  return (
    <AdminLayout>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: "bold" }}>
          Gift Card Management
        </Typography>
        <Box sx={{ display: "flex", gap: 2 }}>
          <Button
            variant="outlined"
            onClick={() => setBalanceDialogOpen(true)}
            startIcon={<SearchIcon />}
          >
            Check Balance
          </Button>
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
            Create Gift Card
          </Button>
        </Box>
      </Box>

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
              {["Code", "Original Balance", "Current Balance", "Status", "Expires", "Created", "Actions"].map((head) => (
                <TableCell key={head} sx={{ fontWeight: "bold", color: "text.primary" }}>
                  {head}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {giftCards.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">No gift cards found</Typography>
                </TableCell>
              </TableRow>
            ) : giftCards.map((card) => (
              <TableRow key={card.id} hover>
                <TableCell sx={{ fontFamily: "monospace", fontWeight: "bold" }}>
                  {card.code}
                </TableCell>
                <TableCell>{formatCurrency(card.originalBalanceCents)}</TableCell>
                <TableCell sx={{ fontWeight: "bold", color: card.currentBalanceCents > 0 ? "success.main" : "text.secondary" }}>
                  {formatCurrency(card.currentBalanceCents)}
                </TableCell>
                <TableCell>
                  <Chip
                    label={card.isActive ? "Active" : "Inactive"}
                    color={card.isActive ? "success" : "default"}
                    size="small"
                  />
                </TableCell>
                <TableCell>{formatDate(card.expiresAt)}</TableCell>
                <TableCell>{formatDate(card.createdAt)}</TableCell>
                <TableCell>
                  <IconButton
                    sx={{ color: "#d32f2f" }}
                    onClick={() => handleDelete(card)}
                    title="Deactivate"
                    disabled={!card.isActive}
                  >
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Create Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Gift Card</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField
              label="Gift Card Code"
              name="code"
              value={formData.code}
              onChange={handleFormChange}
              fullWidth
              required
              placeholder="e.g., GIFT50"
              helperText="Unique code for the gift card"
            />
            <TextField
              label="Balance (EUR)"
              name="balanceCents"
              type="number"
              value={formData.balanceCents}
              onChange={handleFormChange}
              fullWidth
              required
              placeholder="e.g., 50.00"
              inputProps={{ min: 0, step: 0.01 }}
            />
            <TextField
              label="Expires At (optional)"
              name="expiresAt"
              type="datetime-local"
              value={formData.expiresAt}
              onChange={handleFormChange}
              fullWidth
              InputLabelProps={{ shrink: true }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)} disabled={saving}>Cancel</Button>
          <Button
            onClick={handleSaveCreate}
            variant="contained"
            disabled={!formData.code || !formData.balanceCents || saving}
          >
            {saving ? "Creating..." : "Create"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Balance Check Dialog */}
      <Dialog open={balanceDialogOpen} onClose={() => { setBalanceDialogOpen(false); setBalanceResult(null); setBalanceCheckCode(""); }} maxWidth="sm" fullWidth>
        <DialogTitle>Check Gift Card Balance</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <Box sx={{ display: "flex", gap: 2 }}>
              <TextField
                label="Gift Card Code"
                value={balanceCheckCode}
                onChange={(e) => setBalanceCheckCode(e.target.value)}
                fullWidth
                placeholder="Enter gift card code"
              />
              <Button
                variant="contained"
                onClick={handleCheckBalance}
                disabled={!balanceCheckCode || checkingBalance}
                sx={{ minWidth: 100 }}
              >
                {checkingBalance ? "..." : "Check"}
              </Button>
            </Box>
            {balanceResult && (
              <Paper sx={{ p: 2, bgcolor: balanceResult.error ? "#ffebee" : "#e8f5e9" }}>
                {balanceResult.error ? (
                  <Typography color="error">{balanceResult.error}</Typography>
                ) : (
                  <Box>
                    <Typography variant="body2" color="text.secondary">Code: {balanceResult.code}</Typography>
                    <Typography variant="h5" sx={{ fontWeight: "bold", color: "success.main", mt: 1 }}>
                      {formatCurrency(balanceResult.balanceCents)}
                    </Typography>
                    <Chip
                      label={balanceResult.isValid ? "Valid" : "Invalid"}
                      color={balanceResult.isValid ? "success" : "error"}
                      size="small"
                      sx={{ mt: 1 }}
                    />
                  </Box>
                )}
              </Paper>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setBalanceDialogOpen(false); setBalanceResult(null); setBalanceCheckCode(""); }}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Deactivate Gift Card</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to deactivate gift card "{selectedCard?.code}"?
            This will prevent it from being used for payments.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={saving}>Cancel</Button>
          <Button onClick={handleConfirmDelete} color="error" variant="contained" disabled={saving}>
            {saving ? "Deactivating..." : "Deactivate"}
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
