import { useState, useEffect } from "react";
import {
  Typography,
  Box,
  Button,
  Stack,
  Paper,
  TextField,
  Chip,
} from "@mui/material";

/**
 * SplitByParts - Equal division selector
 * Divides the total equally among N people with remainder handling
 */
export default function SplitByParts({ totalCents, onSplitsCalculated, onStartCollecting }) {
  const [numberOfParts, setNumberOfParts] = useState(2);
  const [customParts, setCustomParts] = useState("");
  const [splits, setSplits] = useState([]);

  // Quick select options
  const quickOptions = [2, 3, 4, 5];

  // Calculate splits when number of parts changes
  useEffect(() => {
    const calculated = calculateEqualSplit(totalCents, numberOfParts);
    setSplits(calculated);
    onSplitsCalculated(calculated);
  }, [totalCents, numberOfParts, onSplitsCalculated]);

  /**
   * Calculate equal split with remainder going to last person
   */
  function calculateEqualSplit(total, parts) {
    if (parts <= 0 || total <= 0) return [];

    const baseAmount = Math.floor(total / parts);
    const remainder = total % parts;

    return Array(parts)
      .fill(0)
      .map((_, i) => ({
        partIndex: i + 1,
        amountCents: baseAmount + (i === parts - 1 ? remainder : 0),
        label: `Person ${i + 1}`,
      }));
  }

  const handleQuickSelect = (num) => {
    setNumberOfParts(num);
    setCustomParts("");
  };

  const handleCustomChange = (e) => {
    const value = e.target.value;
    setCustomParts(value);
    const num = parseInt(value, 10);
    if (num > 0 && num <= 20) {
      setNumberOfParts(num);
    }
  };

  const totalSplitCents = splits.reduce((sum, s) => sum + s.amountCents, 0);
  const isValid = splits.length > 0 && totalSplitCents === totalCents;

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 3 }}>
        Split into how many parts?
      </Typography>

      {/* Quick select buttons */}
      <Stack direction="row" spacing={2} sx={{ mb: 3 }} flexWrap="wrap">
        {quickOptions.map((num) => (
          <Chip
            key={num}
            label={num}
            onClick={() => handleQuickSelect(num)}
            color={numberOfParts === num ? "primary" : "default"}
            variant={numberOfParts === num ? "filled" : "outlined"}
            sx={{ fontSize: "1.1rem", py: 2.5, px: 1 }}
          />
        ))}
        <TextField
          label="Custom"
          type="number"
          size="small"
          value={customParts}
          onChange={handleCustomChange}
          inputProps={{ min: 2, max: 20 }}
          sx={{ width: 100 }}
        />
      </Stack>

      {/* Preview */}
      <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: "bold" }}>
        Preview
      </Typography>

      <Paper sx={{ p: 2, bgcolor: "#f9f9f9", mb: 3 }}>
        <Stack spacing={1}>
          {splits.map((split, index) => (
            <Box
              key={split.partIndex}
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                py: 1,
                px: 2,
                bgcolor: index === splits.length - 1 && totalCents % numberOfParts !== 0
                  ? "#fff3e0"
                  : "#fff",
                borderRadius: 1,
              }}
            >
              <Typography>
                {split.label}
                {index === splits.length - 1 && totalCents % numberOfParts !== 0 && (
                  <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                    (includes remainder)
                  </Typography>
                )}
              </Typography>
              <Typography sx={{ fontWeight: "bold" }}>
                {(split.amountCents / 100).toFixed(2)} EUR
              </Typography>
            </Box>
          ))}
        </Stack>

        {/* Verification total */}
        <Box sx={{ display: "flex", justifyContent: "space-between", mt: 2, pt: 2, borderTop: "1px solid #ddd" }}>
          <Typography sx={{ fontWeight: "bold" }}>Total:</Typography>
          <Typography sx={{ fontWeight: "bold", color: isValid ? "success.main" : "error.main" }}>
            {(totalSplitCents / 100).toFixed(2)} EUR
          </Typography>
        </Box>
      </Paper>

      {/* Start button */}
      <Button
        variant="contained"
        fullWidth
        size="large"
        onClick={onStartCollecting}
        disabled={!isValid}
      >
        Start Collecting Payments ({splits.length} payments)
      </Button>
    </Box>
  );
}
