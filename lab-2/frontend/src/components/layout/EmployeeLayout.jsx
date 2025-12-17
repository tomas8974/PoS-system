import { useState } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Box,
  Button,
  Paper,
  Collapse,
  Stack,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import AddShoppingCartIcon from "@mui/icons-material/AddShoppingCart";
import EventIcon from "@mui/icons-material/Event";
import HomeIcon from "@mui/icons-material/Home";
import HistoryIcon from "@mui/icons-material/History";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import EmployeeTypeChip from "../common/EmployeeTypeChip";
import { AvatarWithMenu } from "../common/AvatarWithMenu";

const TYPE_CONFIG = {
  FOOD_SERVICE: {
    color: "#ff9800",
    bgColor: "#fff3e0",
    newItemLabel: "New Order",
    newItemIcon: <AddShoppingCartIcon />,
    newItemPath: "/employee/new-order",
    itemsLabel: "Orders",
  },
  BEAUTY_SPA: {
    color: "#e91e63",
    bgColor: "#fce4ec",
    newItemLabel: "New Booking",
    newItemIcon: <EventIcon />,
    newItemPath: "/employee/new-reservation",
    itemsLabel: "Appointments",
  },
};

const DEFAULT_CONFIG = {
  color: "#757575",
  bgColor: "#f5f5f5",
  newItemLabel: "New Order",
  newItemIcon: <AddShoppingCartIcon />,
  newItemPath: "/employee/new-order",
  itemsLabel: "Orders",
};

export default function EmployeeLayout({ children }) {
  const [menuOpen, setMenuOpen] = useState(true);
  const navigate = useNavigate();
  const { user } = useAuth();

  const employeeType = user?.employeeType;
  const config = TYPE_CONFIG[employeeType] || DEFAULT_CONFIG;

  return (
    <Box
      sx={{
        display: "flex",
        flexGrow: 1,
        position: "relative",
        bgcolor: "#ffffff",
        minHeight: "100vh",
      }}
    >
      {/* Floating left vertical menu */}
      <Box
        sx={{
          position: "fixed",
          left: 16,
          top: "50%",
          transform: "translateY(-50%)",
          zIndex: 10,
        }}
      >
        <Paper
          elevation={4}
          sx={{
            bgcolor: config.bgColor,
            borderRadius: 8,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            p: 1,
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            border: `2px solid ${config.color}20`,
          }}
        >
          <IconButton
            onClick={() => setMenuOpen(!menuOpen)}
            sx={{ mb: 1, color: config.color }}
          >
            <MenuIcon />
          </IconButton>

          <Collapse in={menuOpen} timeout="auto">
            <Stack spacing={1} sx={{ width: "100%", alignItems: "center" }}>
              <Button
                fullWidth
                variant="text"
                startIcon={<HomeIcon />}
                sx={{ color: config.color, textTransform: "none" }}
                onClick={() => navigate("/employee/dashboard")}
              >
                Dashboard
              </Button>
              <Button
                fullWidth
                variant="text"
                startIcon={config.newItemIcon}
                sx={{ color: config.color, textTransform: "none" }}
                onClick={() => navigate(config.newItemPath)}
              >
                {config.newItemLabel}
              </Button>
              {employeeType === "BEAUTY_SPA" && (
                <Button
                  fullWidth
                  variant="text"
                  startIcon={<CalendarMonthIcon />}
                  sx={{ color: config.color, textTransform: "none" }}
                  onClick={() => navigate("/employee/reservations")}
                >
                  Reservations
                </Button>
              )}
              <Button
                fullWidth
                variant="text"
                startIcon={<HistoryIcon />}
                sx={{ color: config.color, textTransform: "none" }}
                onClick={() => navigate("/employee/history")}
              >
                Order History
              </Button>
            </Stack>
          </Collapse>
        </Paper>
      </Box>

      {/* Main content */}
      <Box sx={{ flexGrow: 1, mx: 0, py: 0 }}>
        {/* Top bar */}
        <AppBar
          position="static"
          color="default"
          elevation={0}
          sx={{ borderBottom: 1, borderColor: "divider", mb: 3, px: 0 }}
        >
          <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <Typography
                variant="h6"
                sx={{ fontWeight: "bold", cursor: "pointer" }}
                onClick={() => navigate("/employee/dashboard")}
              >
                LOGO
              </Typography>
              {employeeType && <EmployeeTypeChip type={employeeType} />}
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <Typography variant="body2" color="text.secondary">
                {user?.name || "Employee"}
              </Typography>
              <AvatarWithMenu
                name={user?.name}
                alt={user?.name}
                sx={{ bgcolor: config.color }}
              >
                {user?.name?.charAt(0) || "E"}
              </AvatarWithMenu>
            </Box>
          </Toolbar>
        </AppBar>

        {/* Page content */}
        {children}
      </Box>
    </Box>
  );
}
