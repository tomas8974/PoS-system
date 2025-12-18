import { Box, Chip, Typography } from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import PercentIcon from "@mui/icons-material/Percent";
import EuroIcon from "@mui/icons-material/Euro";

/**
 * TaxChipSelector - Multi-select tax chips for order/line tax selection
 *
 * Props:
 * - availableTaxes: Array of tax objects { id, name, type, value, displayValue }
 * - selectedTaxIds: Array of selected tax UUIDs
 * - onToggle: Function(taxId) called when a chip is clicked
 * - disabled: Boolean to disable all interactions
 * - label: Optional label to show above chips
 * - size: "small" | "medium" (default: "small")
 */
export default function TaxChipSelector({
  availableTaxes = [],
  selectedTaxIds = [],
  onToggle,
  disabled = false,
  label = "Taxes",
  size = "small",
}) {
  if (!availableTaxes || availableTaxes.length === 0) {
    return (
      <Box>
        {label && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
            {label}
          </Typography>
        )}
        <Typography variant="body2" color="text.disabled" fontStyle="italic">
          No taxes available
        </Typography>
      </Box>
    );
  }

  const isSelected = (taxId) => selectedTaxIds.includes(taxId);

  const getDisplayLabel = (tax) => {
    // Always construct display with EUR (backend uses $ but we use EUR)
    if (tax.type === "FLAT") {
      // value is in cents, convert to euros
      const euros = (tax.value / 100).toFixed(2);
      return `${tax.name} €${euros}`;
    } else {
      // PERCENTAGE
      return `${tax.name} ${tax.value}%`;
    }
  };

  const getIcon = (tax, selected) => {
    if (selected) {
      return <CheckIcon fontSize="small" />;
    }
    return tax.type === "FLAT" ? (
      <EuroIcon fontSize="small" />
    ) : (
      <PercentIcon fontSize="small" />
    );
  };

  return (
    <Box>
      {label && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
          {label}
        </Typography>
      )}
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {availableTaxes.map((tax) => {
          const selected = isSelected(tax.id);
          return (
            <Chip
              key={tax.id}
              icon={getIcon(tax, selected)}
              label={getDisplayLabel(tax)}
              size={size}
              onClick={() => !disabled && onToggle && onToggle(tax.id)}
              disabled={disabled}
              variant={selected ? "filled" : "outlined"}
              color={selected ? "primary" : "default"}
              sx={{
                cursor: disabled ? "default" : "pointer",
                transition: "all 0.2s ease",
                fontWeight: selected ? 600 : 400,
                "&:hover": {
                  bgcolor: disabled
                    ? undefined
                    : selected
                    ? "primary.dark"
                    : "action.hover",
                },
              }}
            />
          );
        })}
      </Box>
    </Box>
  );
}

/**
 * Calculate total tax in cents from selected taxes and subtotal
 * Matches backend logic: FLAT taxes first, then PERCENTAGE on (subtotal + flat)
 *
 * @param {Array} selectedTaxes - Array of tax objects with { type, value }
 * @param {number} subtotalCents - Order subtotal in cents
 * @returns {Object} { totalTaxCents, breakdown: [{ tax, amountCents }] }
 */
export function calculateTaxes(selectedTaxes, subtotalCents) {
  if (!selectedTaxes || selectedTaxes.length === 0) {
    return { totalTaxCents: 0, breakdown: [] };
  }

  const breakdown = [];

  // Step 1: Calculate all FLAT taxes first
  const flatTaxes = selectedTaxes.filter((t) => t.type === "FLAT");
  const percentTaxes = selectedTaxes.filter((t) => t.type === "PERCENTAGE");

  let flatTotal = 0;
  flatTaxes.forEach((tax) => {
    // FLAT value is already in cents
    const amountCents = Math.round(tax.value);
    flatTotal += amountCents;
    breakdown.push({ tax, amountCents });
  });

  // Step 2: Calculate PERCENTAGE taxes on (subtotal + flatTotal)
  const percentageBase = subtotalCents + flatTotal;
  let percentTotal = 0;
  percentTaxes.forEach((tax) => {
    // value is percentage (e.g., 8.5 means 8.5%)
    const rate = tax.value / 100;
    const amountCents = Math.round(percentageBase * rate);
    percentTotal += amountCents;
    breakdown.push({ tax, amountCents });
  });

  return {
    totalTaxCents: flatTotal + percentTotal,
    breakdown,
  };
}
