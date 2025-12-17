import { useMemo, useState } from "react";
import {
  Box,
  Typography,
  Radio,
  Chip,
  IconButton,
  Collapse,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import AccessTimeIcon from "@mui/icons-material/AccessTime";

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
function ServiceRow({ service, selectedService, onSelectService, isVariant = false }) {
  const isSelected = selectedService?.id === service.id;

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        py: 1.5,
        px: 2,
        pl: isVariant ? 5 : 2,
        bgcolor: isSelected ? "action.selected" : isVariant ? "grey.50" : "transparent",
        borderBottom: "1px solid",
        borderColor: "divider",
        cursor: "pointer",
        "&:hover": { bgcolor: isSelected ? "action.selected" : "action.hover" },
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelectService(service);
      }}
    >
      {/* Radio button */}
      <Radio
        checked={isSelected}
        onChange={() => onSelectService(service)}
        size="small"
        sx={{ p: 0.5 }}
      />

      {/* Service name */}
      <Box sx={{ flex: 1, ml: 1, minWidth: 0 }}>
        <Typography fontWeight={isVariant ? "normal" : "bold"} noWrap>
          {isVariant && "└─ "}{service.name}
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
          sx={{ minWidth: 80 }}
        />
      )}
    </Box>
  );
}

/**
 * ServiceMenu - Service list with expandable variants
 *
 * Parents are selectable (default option), can expand to see variants.
 */
export default function ServiceMenu({
  services = [],
  selectedService = null,
  onSelectService,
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
                  selectedService={selectedService}
                  onSelectService={onSelectService}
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
                    selectedService={selectedService}
                    onSelectService={onSelectService}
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
