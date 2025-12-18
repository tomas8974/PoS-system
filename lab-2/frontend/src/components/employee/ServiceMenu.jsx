import { useMemo, useState } from "react";
import {
  Box,
  Typography,
  Button,
  Chip,
  IconButton,
  Collapse,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import AddIcon from "@mui/icons-material/Add";

/**
 * Groups services by their parent.
 * Returns array of { parent, children } objects.
 */
function groupServicesByParent(services) {
  // Find parent services (those with no parentId)
  const parents = services.filter((s) => !s.parentId);

  // For each parent, find its children
  return parents.map((parent) => ({
    parent,
    children: services.filter((s) => s.parentId === parent.id),
  }));
}

/**
 * Format duration in minutes to readable string
 */
function formatDuration(minutes) {
  if (!minutes) return "";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}min`;
}

/**
 * Single service row (used for both parents and variants)
 */
function ServiceRow({ service, onAddItem, cartItems, isVariant = false }) {
  // Get quantity of this service in cart
  const getCartQuantity = (serviceId) => {
    const item = cartItems.find(
      (item) => item.type === "service" && item.item.id === serviceId
    );
    return item ? item.quantity : 0;
  };

  const cartQty = getCartQuantity(service.id);
  // Services are non-depleting, cap at 99
  const canAdd = cartQty < 99;

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        py: 1.5,
        px: 2,
        pl: isVariant ? 5 : 2,
        bgcolor: isVariant ? "grey.50" : "transparent",
        borderBottom: "1px solid",
        borderColor: "divider",
      }}
    >
      {/* Service info */}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography fontWeight={isVariant ? "normal" : "bold"} noWrap>
          {isVariant && "└─ "}
          {service.name}
          {service.isFee && (
            <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 0.5 }}>
              (Fee)
            </Typography>
          )}
        </Typography>
      </Box>

      {/* Price */}
      <Typography
        variant="body2"
        fontWeight="bold"
        color="primary"
        sx={{ minWidth: 65, textAlign: "right", mr: 1 }}
      >
        EUR {service.basePrice?.toFixed(2) || "0.00"}
      </Typography>

      {/* Duration chip */}
      {service.durationMinutes > 0 && (
        <Chip
          icon={<AccessTimeIcon sx={{ fontSize: 14 }} />}
          label={formatDuration(service.durationMinutes)}
          size="small"
          variant="outlined"
          sx={{ minWidth: 80, mr: 1 }}
        />
      )}

      {/* Cart quantity indicator */}
      {cartQty > 0 && (
        <Chip
          label={`x${cartQty}`}
          size="small"
          color="primary"
          sx={{ minWidth: 40, mr: 1 }}
        />
      )}

      {/* Add button */}
      <Button
        variant={isVariant ? "outlined" : "contained"}
        size="small"
        startIcon={<AddIcon />}
        disabled={!canAdd}
        onClick={(e) => {
          e.stopPropagation();
          onAddItem(service);
        }}
        sx={{ minWidth: 80 }}
      >
        Add
      </Button>
    </Box>
  );
}

/**
 * ServiceMenu - Service list with expandable variants and Add buttons
 *
 * Parents are orderable (default option), can expand to see variants.
 * Services are non-depleting (no stock tracking), qty capped at 99.
 */
export default function ServiceMenu({
  services = [],
  onAddItem,
  cartItems = [],
}) {
  // Track which items are expanded
  const [expanded, setExpanded] = useState({});

  // Group services by parent
  const groupedServices = useMemo(
    () => groupServicesByParent(services),
    [services]
  );

  const toggleExpand = (parentId) => {
    setExpanded((prev) => ({
      ...prev,
      [parentId]: !prev[parentId],
    }));
  };

  if (groupedServices.length === 0) {
    return (
      <Typography color="text.secondary" sx={{ p: 2 }}>
        No services available
      </Typography>
    );
  }

  return (
    <Box>
      {groupedServices.map(({ parent, children }) => {
        const hasVariants = children.length > 0;
        const isExpanded = expanded[parent.id] || false;

        return (
          <Box key={parent.id} sx={{ borderBottom: "2px solid", borderColor: "divider" }}>
            {/* Parent row */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                cursor: hasVariants ? "pointer" : "default",
              }}
              onClick={() => hasVariants && toggleExpand(parent.id)}
            >
              {/* Expand icon */}
              {hasVariants ? (
                <IconButton size="small" sx={{ ml: 1 }}>
                  {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                </IconButton>
              ) : (
                <Box sx={{ width: 40 }} /> // Spacer when no variants
              )}

              {/* Parent service row */}
              <Box sx={{ flex: 1 }}>
                <ServiceRow
                  service={parent}
                  onAddItem={onAddItem}
                  cartItems={cartItems}
                  isVariant={false}
                />
              </Box>
            </Box>

            {/* Variants (collapsible) */}
            {hasVariants && (
              <Collapse in={isExpanded}>
                {children.map((variant) => (
                  <ServiceRow
                    key={variant.id}
                    service={variant}
                    onAddItem={onAddItem}
                    cartItems={cartItems}
                    isVariant={true}
                  />
                ))}
              </Collapse>
            )}
          </Box>
        );
      })}
    </Box>
  );
}
