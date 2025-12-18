import { useState, useEffect, useCallback } from "react";
import {
  Typography,
  Box,
  Button,
  Stack,
  Paper,
  Checkbox,
  IconButton,
  Chip,
  Alert,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import PersonIcon from "@mui/icons-material/Person";

/**
 * SplitByItems - Item assignment UI
 * Allows assigning each item to one or more people
 * Handles shared items and proportional fee/tax distribution
 */
export default function SplitByItems({ order, items, totalCents, onSplitsCalculated, onStartCollecting }) {
  const [numberOfPeople, setNumberOfPeople] = useState(2);
  // itemAssignments: { [itemIndex]: [personIndex, ...] }
  const [itemAssignments, setItemAssignments] = useState({});
  const [splits, setSplits] = useState([]);
  const [warning, setWarning] = useState(null);

  // Initialize assignments - each item assigned to no one
  useEffect(() => {
    const initial = {};
    items.forEach((_, index) => {
      initial[index] = [];
    });
    setItemAssignments(initial);
  }, [items]);

  // Calculate splits based on assignments
  const calculateSplits = useCallback(() => {
    const subtotalByPerson = Array(numberOfPeople).fill(0);
    let unassignedItems = [];

    // Calculate subtotal per person from items
    items.forEach((item, index) => {
      const assignedTo = itemAssignments[index] || [];
      const itemTotal = item.lineTotalCents || (item.unitPriceCents || item.price * 100) * (item.quantity || 1);

      if (assignedTo.length === 0) {
        unassignedItems.push(item.itemName || item.name);
      } else {
        // Split item cost among assigned people
        const splitAmount = Math.floor(itemTotal / assignedTo.length);
        const remainder = itemTotal % assignedTo.length;

        assignedTo.forEach((personIdx, i) => {
          // Give remainder to last person
          subtotalByPerson[personIdx] += splitAmount + (i === assignedTo.length - 1 ? remainder : 0);
        });
      }
    });

    // Show warning if items unassigned
    if (unassignedItems.length > 0) {
      setWarning(`Unassigned items: ${unassignedItems.join(", ")}`);
    } else {
      setWarning(null);
    }

    // Calculate extras (tax, tip, fee, minus discount) - proportional distribution
    const itemsSubtotal = subtotalByPerson.reduce((sum, val) => sum + val, 0);
    const taxCents = order.taxCents || 0;
    const tipCents = order.tipCents || 0;
    const feeCents = order.feeCents || 0;
    const discountCents = order.discountCents || 0;
    const extras = taxCents + tipCents + feeCents - discountCents;

    // Build splits with proportional extras
    const calculatedSplits = subtotalByPerson.map((subtotal, personIdx) => {
      const proportion = itemsSubtotal > 0 ? subtotal / itemsSubtotal : 0;
      const extraShare = Math.round(extras * proportion);
      const total = subtotal + extraShare;

      return {
        partIndex: personIdx + 1,
        label: `Person ${personIdx + 1}`,
        subtotalCents: subtotal,
        extrasCents: extraShare,
        amountCents: total,
      };
    });

    setSplits(calculatedSplits);
    onSplitsCalculated(calculatedSplits);
  }, [items, itemAssignments, numberOfPeople, order, onSplitsCalculated]);

  // Recalculate when assignments or people count changes
  useEffect(() => {
    calculateSplits();
  }, [calculateSplits]);

  // Toggle item assignment for a person
  const handleToggleAssignment = (itemIndex, personIndex) => {
    setItemAssignments((prev) => {
      const current = prev[itemIndex] || [];
      const isAssigned = current.includes(personIndex);

      return {
        ...prev,
        [itemIndex]: isAssigned
          ? current.filter((p) => p !== personIndex)
          : [...current, personIndex],
      };
    });
  };

  // Add a person
  const handleAddPerson = () => {
    if (numberOfPeople < 10) {
      setNumberOfPeople((prev) => prev + 1);
    }
  };

  // Remove a person (and their assignments)
  const handleRemovePerson = () => {
    if (numberOfPeople > 2) {
      const removedIndex = numberOfPeople - 1;
      setNumberOfPeople((prev) => prev - 1);
      // Remove assignments for removed person
      setItemAssignments((prev) => {
        const updated = { ...prev };
        Object.keys(updated).forEach((key) => {
          updated[key] = updated[key].filter((p) => p !== removedIndex);
        });
        return updated;
      });
    }
  };

  const allItemsAssigned = Object.values(itemAssignments).every((arr) => arr.length > 0);
  const totalSplitCents = splits.reduce((sum, s) => sum + s.amountCents, 0);
  const hasNonZeroSplits = splits.some((s) => s.amountCents > 0);

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Assign items to people
      </Typography>

      {/* People count controls */}
      <Box sx={{ display: "flex", alignItems: "center", mb: 3 }}>
        <Typography sx={{ mr: 2 }}>Number of people:</Typography>
        <IconButton onClick={handleRemovePerson} disabled={numberOfPeople <= 2}>
          <RemoveIcon />
        </IconButton>
        <Chip label={numberOfPeople} color="primary" sx={{ mx: 1 }} />
        <IconButton onClick={handleAddPerson} disabled={numberOfPeople >= 10}>
          <AddIcon />
        </IconButton>
      </Box>

      {warning && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {warning}
        </Alert>
      )}

      {/* Item assignment grid */}
      <Paper sx={{ p: 2, mb: 3, overflow: "auto" }}>
        {/* Header row */}
        <Box sx={{ display: "flex", borderBottom: "2px solid #ddd", pb: 1, mb: 1, minWidth: 400 }}>
          <Box sx={{ width: 200, flexShrink: 0 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: "bold" }}>
              Item
            </Typography>
          </Box>
          {Array(numberOfPeople)
            .fill(0)
            .map((_, personIdx) => (
              <Box key={personIdx} sx={{ width: 100, textAlign: "center", flexShrink: 0 }}>
                <Stack alignItems="center">
                  <PersonIcon fontSize="small" color="primary" />
                  <Typography variant="caption">Person {personIdx + 1}</Typography>
                </Stack>
              </Box>
            ))}
        </Box>

        {/* Item rows */}
        {items.map((item, itemIndex) => {
          const itemTotal = item.lineTotalCents || (item.unitPriceCents || item.price * 100) * (item.quantity || 1);
          const assignedTo = itemAssignments[itemIndex] || [];
          const isShared = assignedTo.length > 1;

          return (
            <Box
              key={itemIndex}
              sx={{
                display: "flex",
                alignItems: "center",
                py: 1,
                borderBottom: "1px solid #eee",
                minWidth: 400,
                bgcolor: assignedTo.length === 0 ? "#fff3e0" : "transparent",
              }}
            >
              <Box sx={{ width: 200, flexShrink: 0 }}>
                <Typography variant="body2">
                  {item.quantity || 1}x {item.itemName || item.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {(itemTotal / 100).toFixed(2)} EUR
                  {isShared && ` (${(itemTotal / assignedTo.length / 100).toFixed(2)} each)`}
                </Typography>
              </Box>
              {Array(numberOfPeople)
                .fill(0)
                .map((_, personIdx) => (
                  <Box key={personIdx} sx={{ width: 100, textAlign: "center", flexShrink: 0 }}>
                    <Checkbox
                      checked={assignedTo.includes(personIdx)}
                      onChange={() => handleToggleAssignment(itemIndex, personIdx)}
                      color="primary"
                    />
                  </Box>
                ))}
            </Box>
          );
        })}
      </Paper>

      {/* Totals per person */}
      <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: "bold" }}>
        Payment Summary
      </Typography>

      <Paper sx={{ p: 2, bgcolor: "#f9f9f9", mb: 3 }}>
        <Stack spacing={1}>
          {splits.map((split) => (
            <Box
              key={split.partIndex}
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                py: 1,
                px: 2,
                bgcolor: "#fff",
                borderRadius: 1,
              }}
            >
              <Box>
                <Typography>{split.label}</Typography>
                <Typography variant="caption" color="text.secondary">
                  Items: {(split.subtotalCents / 100).toFixed(2)} EUR
                  {split.extrasCents !== 0 && (
                    <> + Extras: {(split.extrasCents / 100).toFixed(2)} EUR</>
                  )}
                </Typography>
              </Box>
              <Typography sx={{ fontWeight: "bold" }}>
                {(split.amountCents / 100).toFixed(2)} EUR
              </Typography>
            </Box>
          ))}
        </Stack>

        <Box sx={{ display: "flex", justifyContent: "space-between", mt: 2, pt: 2, borderTop: "1px solid #ddd" }}>
          <Typography sx={{ fontWeight: "bold" }}>Total:</Typography>
          <Typography
            sx={{
              fontWeight: "bold",
              color: Math.abs(totalSplitCents - totalCents) < 2 ? "success.main" : "warning.main",
            }}
          >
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
        disabled={!allItemsAssigned || !hasNonZeroSplits}
      >
        {!allItemsAssigned
          ? "Assign all items first"
          : `Start Collecting Payments (${splits.filter((s) => s.amountCents > 0).length} payments)`}
      </Button>
    </Box>
  );
}
