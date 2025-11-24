import { Chip, Tooltip } from "@mui/material";
import RestaurantIcon from "@mui/icons-material/Restaurant";
import SpaIcon from "@mui/icons-material/Spa";

const employeeTypeConfig = {
  FOOD_SERVICE: {
    label: "Food Service",
    icon: <RestaurantIcon fontSize="small" />,
    color: "#ff9800",
    bgColor: "#fff3e0",
    description: "Restaurant & Catering",
  },
  BEAUTY_SPA: {
    label: "Beauty & Spa",
    icon: <SpaIcon fontSize="small" />,
    color: "#e91e63",
    bgColor: "#fce4ec",
    description: "Salon & Wellness",
  },
};

export default function EmployeeTypeChip({ type, size = "small", showTooltip = true }) {
  if (!type || !employeeTypeConfig[type]) {
    return null;
  }

  const config = employeeTypeConfig[type];

  const chip = (
    <Chip
      icon={config.icon}
      label={config.label}
      size={size}
      sx={{
        bgcolor: config.bgColor,
        color: config.color,
        fontWeight: 500,
        "& .MuiChip-icon": {
          color: config.color,
        },
      }}
    />
  );

  if (showTooltip) {
    return (
      <Tooltip title={config.description} arrow>
        {chip}
      </Tooltip>
    );
  }

  return chip;
}

export function EmployeeTypeIcon({ type, size = "medium" }) {
  if (!type || !employeeTypeConfig[type]) {
    return null;
  }

  const config = employeeTypeConfig[type];
  const fontSize = size === "small" ? "small" : size === "large" ? "large" : "medium";

  return (
    <Tooltip title={config.description} arrow>
      <span style={{ color: config.color, display: "inline-flex", alignItems: "center" }}>
        {type === "FOOD_SERVICE" ? (
          <RestaurantIcon fontSize={fontSize} />
        ) : (
          <SpaIcon fontSize={fontSize} />
        )}
      </span>
    </Tooltip>
  );
}

export { employeeTypeConfig };
