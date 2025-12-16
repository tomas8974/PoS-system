import React, { useState, useEffect } from "react";
import {
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
  Box,
} from "@mui/material";
import { fetchAccessibleMerchants } from "../../api/merchantApi";

/**
 * Reusable merchant selector dropdown for admin pages
 * Uses /merchants/accessible to show only merchants the user can access
 * @param {string} value - Selected merchant ID
 * @param {function} onChange - Callback when selection changes
 * @param {boolean} disabled - Whether the selector is disabled
 * @param {string} label - Label text for the dropdown
 */
export default function MerchantSelector({ value, onChange, disabled = false, label = "Select Business" }) {
  const [merchants, setMerchants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadMerchants = async () => {
      try {
        setLoading(true);
        setError(null);
        // Use accessible merchants endpoint - returns only merchants user can access
        const data = await fetchAccessibleMerchants();
        setMerchants(data);
        console.log(data);

        // Auto-select first merchant if none selected
        if (data.length > 0 && !value) {
          onChange(data[0].id);
        }
      } catch (err) {
        console.error("Failed to fetch accessible merchants:", err);
        setError(err.response?.data?.message || "Failed to load businesses");
      } finally {
        setLoading(false);
      }
    };

    loadMerchants();
  }, []);

  if (error) {
    return <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>;
  }

  return (
    <FormControl fullWidth sx={{ mb: 3, maxWidth: 400 }}>
      <InputLabel>{label}</InputLabel>
      <Select
        value={value || ""}
        label={label}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled || loading}
        endAdornment={loading ? <CircularProgress size={20} sx={{ mr: 2 }} /> : null}
      >
        {merchants.length === 0 && !loading ? (
          <MenuItem disabled>No businesses available</MenuItem>
        ) : (
          merchants.map((merchant) => (
            <MenuItem key={merchant.id} value={merchant.id}>
              <Box>
                <Box sx={{ fontWeight: 600 }}>{merchant.name}</Box>
                <Box sx={{ fontSize: "0.75rem", color: "text.secondary" }}>
                  {merchant.email} • {merchant.subscriptionPlan}
                </Box>
              </Box>
            </MenuItem>
          ))
        )}
      </Select>
    </FormControl>
  );
}