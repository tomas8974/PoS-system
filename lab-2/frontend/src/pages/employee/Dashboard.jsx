import {
  Typography,
  Box,
  Button,
  Card,
  Container,
  Paper,
  Chip,
  Stack,
} from "@mui/material";
import RestaurantIcon from "@mui/icons-material/Restaurant";
import SpaIcon from "@mui/icons-material/Spa";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import EmployeeLayout from "../../components/layout/EmployeeLayout";

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const employeeType = user?.employeeType;
  const isFoodService = employeeType === "FOOD_SERVICE";
  const isBeautySpa = employeeType === "BEAUTY_SPA";

  // Type-specific configuration
  const typeConfig = {
    FOOD_SERVICE: {
      itemLabel: "Orders",
      itemLabelSingular: "Order",
      actionLabel: "Take Order",
      icon: <RestaurantIcon />,
      color: "#ff9800",
      bgColor: "#fff3e0",
      sampleItems: Array.from({ length: 8 }).map((_, i) => ({
        id: `ORD-${String(i + 1).padStart(3, "0")}`,
        name: `Table ${i + 1}`,
        time: `${9 + i}:${(i * 15) % 60 || "00"} ${i < 3 ? "AM" : "PM"}`,
        service: `${2 + (i % 4)} items`,
        note: i % 2 === 0 ? "Dine-in" : "Takeaway",
        status: i % 3 === 0 ? "Pending" : i % 3 === 1 ? "Preparing" : "Ready",
      })),
    },
    BEAUTY_SPA: {
      itemLabel: "Appointments",
      itemLabelSingular: "Appointment",
      actionLabel: "Start Service",
      icon: <SpaIcon />,
      color: "#e91e63",
      bgColor: "#fce4ec",
      sampleItems: Array.from({ length: 10 }).map((_, i) => ({
        id: `APT-${String(i + 1).padStart(3, "0")}`,
        name: `Client ${i + 1}`,
        time: `${9 + i}:00 ${i < 3 ? "AM" : "PM"}`,
        service: ["Haircut", "Massage", "Manicure", "Facial", "Hair Color"][i % 5],
        note: ["Regular client", "First visit", "VIP member", "Has allergies", "Prefers silence"][i % 5],
        status: i % 3 === 0 ? "Checked In" : i % 3 === 1 ? "Waiting" : "Scheduled",
      })),
    },
  };

  // Default to FOOD_SERVICE if no type is set
  const config = typeConfig[employeeType] || typeConfig.FOOD_SERVICE;
  const items = config.sampleItems;

  const today = new Date();
  const options = { month: "long", day: "numeric", year: "numeric" };
  const formattedDate = today.toLocaleDateString(undefined, options);

  const getStatusColor = (status) => {
    const statusColors = {
      // Food service statuses
      "Pending": { bg: "#fff3e0", color: "#e65100" },
      "Preparing": { bg: "#e3f2fd", color: "#1565c0" },
      "Ready": { bg: "#e8f5e9", color: "#2e7d32" },
      // Beauty spa statuses
      "Scheduled": { bg: "#f3e5f5", color: "#7b1fa2" },
      "Waiting": { bg: "#fff3e0", color: "#e65100" },
      "Checked In": { bg: "#e8f5e9", color: "#2e7d32" },
    };
    return statusColors[status] || { bg: "#f5f5f5", color: "#616161" };
  };

  return (
    <EmployeeLayout>
      {/* Date and section header */}
      <Container sx={{ mb: 2, ml: 12 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: "bold" }}>
              My Day - {formattedDate}
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary">
            {isBeautySpa ? "Upcoming appointments" : "Active orders"}
          </Typography>
        </Container>

        {/* Scrollable list */}
        <Container sx={{ ml: 12 }}>
          <Paper
            elevation={0}
            sx={{
              p: 3,
              borderRadius: 0,
              bgcolor: "#ffffff",
              maxHeight: "70vh",
              overflowY: "auto",
            }}
          >
            <Stack spacing={3}>
              {items.map((item, index) => (
                <Card
                  key={index}
                  sx={{
                    display: "flex",
                    p: 2,
                    borderLeft: `4px solid ${config.color}`,
                    "&:hover": {
                      boxShadow: 3,
                    },
                  }}
                >
                  {/* Left: Icon/Image placeholder */}
                  <Box
                    sx={{
                      width: 100,
                      height: 100,
                      bgcolor: config.bgColor,
                      borderRadius: 2,
                      mr: 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Box sx={{ color: config.color, fontSize: 40 }}>
                      {isFoodService ? <RestaurantIcon fontSize="inherit" /> : <SpaIcon fontSize="inherit" />}
                    </Box>
                  </Box>
                  {/* Right: Details and buttons */}
                  <Box
                    sx={{
                      flexGrow: 1,
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <Typography variant="h6">
                        {item.name} | {item.time}
                      </Typography>
                      <Chip
                        label={item.status}
                        size="small"
                        sx={{
                          bgcolor: getStatusColor(item.status).bg,
                          color: getStatusColor(item.status).color,
                          fontWeight: 500,
                        }}
                      />
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {isBeautySpa ? "Service" : "Items"}: {item.service}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Note: {item.note}
                    </Typography>
                    <Box sx={{ mt: 2, display: "flex", gap: 2 }}>
                      <Button
                        variant="outlined"
                        size="small"
                        sx={{ borderColor: config.color, color: config.color }}
                        onClick={() => navigate("/employee/orders", { state: { order: item } })}
                      >
                        View Details
                      </Button>
                      <Button
                        variant="contained"
                        size="small"
                        sx={{ bgcolor: config.color, "&:hover": { bgcolor: config.color, filter: "brightness(0.9)" } }}
                      >
                        {config.actionLabel}
                      </Button>
                    </Box>
                  </Box>
                </Card>
              ))}
            </Stack>
          </Paper>
        </Container>
    </EmployeeLayout>
  );
}
