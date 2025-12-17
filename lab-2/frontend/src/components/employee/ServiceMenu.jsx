import { useMemo } from "react";
import {
  Box,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Radio,
  FormControlLabel,
  Stack,
  Chip,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import AccessTimeIcon from "@mui/icons-material/AccessTime";

/**
 * Groups services by their parent category.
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
 * ServiceMenu - Accordion-style service menu with radio selection
 *
 * @param {Object[]} services - All services from API (includes hierarchy info)
 * @param {Object|null} selectedService - Currently selected service
 * @param {Function} onSelectService - Callback when service selected
 */
export default function ServiceMenu({
  services = [],
  selectedService = null,
  onSelectService,
}) {
  // Group services by parent category
  const groupedServices = useMemo(
    () => groupServicesByParent(services),
    [services]
  );

  return (
    <Box>
      {groupedServices.length === 0 ? (
        <Typography color="text.secondary" sx={{ p: 2 }}>
          No services available
        </Typography>
      ) : (
        groupedServices.map(({ parent, children }) => (
          <Accordion key={parent.id} defaultExpanded={false}>
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              sx={{ bgcolor: "grey.50" }}
            >
              <Typography fontWeight="bold">{parent.name}</Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ ml: 2 }}
              >
                ({children.length} services)
              </Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ p: 0 }}>
              {children.length === 0 ? (
                <Typography color="text.secondary" sx={{ p: 2 }}>
                  No services in this category
                </Typography>
              ) : (
                children.map((service) => {
                  const isSelected = selectedService?.id === service.id;

                  return (
                    <Box
                      key={service.id}
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        p: 2,
                        borderBottom: "1px solid",
                        borderColor: "divider",
                        bgcolor: isSelected ? "action.selected" : "transparent",
                        cursor: "pointer",
                        "&:hover": { bgcolor: "action.hover" },
                        "&:last-child": { borderBottom: "none" },
                      }}
                      onClick={() => onSelectService(service)}
                    >
                      {/* Radio button */}
                      <FormControlLabel
                        control={
                          <Radio
                            checked={isSelected}
                            onChange={() => onSelectService(service)}
                            size="small"
                          />
                        }
                        label=""
                        sx={{ mr: 0, ml: -1 }}
                      />

                      {/* Service info */}
                      <Box sx={{ flex: 1, ml: 1 }}>
                        <Typography fontWeight="medium">
                          {service.name}
                        </Typography>
                        <Stack direction="row" spacing={1} alignItems="center" mt={0.5}>
                          <Typography
                            variant="body2"
                            fontWeight="bold"
                            color="primary"
                          >
                            ${service.basePrice?.toFixed(2) || "0.00"}
                          </Typography>
                          {service.durationMinutes > 0 && (
                            <Chip
                              icon={<AccessTimeIcon sx={{ fontSize: 14 }} />}
                              label={formatDuration(service.durationMinutes)}
                              size="small"
                              variant="outlined"
                            />
                          )}
                        </Stack>
                      </Box>
                    </Box>
                  );
                })
              )}
            </AccordionDetails>
          </Accordion>
        ))
      )}
    </Box>
  );
}
