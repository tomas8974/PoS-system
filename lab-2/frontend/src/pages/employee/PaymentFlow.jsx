import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Avatar,
  Box,
  Button,
  Paper,
  Collapse,
  Stack,
} from "@mui/material";
import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import NotificationsIcon from "@mui/icons-material/Notifications";
import MenuIcon from "@mui/icons-material/Menu";
import CreditCardIcon from "@mui/icons-material/CreditCard";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import CardGiftcardIcon from "@mui/icons-material/CardGiftcard";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu";

export default function PaymentFlow() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  const order = location.state?.order;
  const totalDue = order
    ? (
        order.items.reduce((sum, item) => sum + item.price * item.qty, 0) * 1.08
      ).toFixed(2)
    : "381.46";

  const handleSelect = (method) => {
    setSelectedMethod(method);
  };

  const paymentButtons = [
    {
      label: "Pay by Card",
      icon: <CreditCardIcon />,
      method: "card",
    },
    {
      label: "Pay with Cash",
      icon: <AttachMoneyIcon />,
      method: "cash",
    },
    {
      label: "Pay with Gift Card",
      icon: <CardGiftcardIcon />,
      method: "gift",
    },
  ];

  return (
    <Box
      sx={{
        display: "flex",
        flexGrow: 1,
        position: "relative",
        bgcolor: "#fff",
        minHeight: "100vh",
      }}
    >
                  {/* Floating left vertical menu */}
      <Box
        sx={{
          position: "fixed",      // fixed to viewport
          left: 16,
          top: "50%",
          transform: "translateY(-50%)",
          zIndex: 10,
        }}
      >
        <Paper
          elevation={4}
          sx={{
            bgcolor: "#e0e0e0",
            borderRadius: 8,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            p: 1,
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          }}
        >
          <IconButton onClick={() => setMenuOpen(!menuOpen)} sx={{ mb: 1 }}>
            <MenuIcon />
          </IconButton>

          <Collapse in={menuOpen} timeout="auto">
            <Stack spacing={1} sx={{ width: "100%", alignItems: "center" }}>
              <Button
                fullWidth
                variant="text"
                sx={{ color: "black", textTransform: "none" }}
              >
                New Order
              </Button>
              <Button
                fullWidth
                variant="text"
                sx={{ color: "black", textTransform: "none" }}
                onClick={() => navigate("/employee/history")}
              >
                Orders
              </Button>
              <Button
                fullWidth
                variant="text"
                sx={{ color: "black", textTransform: "none" }}
              >
                Clock-in/out
              </Button>
            </Stack>
          </Collapse>
        </Paper>
      </Box>

      {/* Main content */}
      <Box sx={{ flexGrow: 1 }}>
        {/* Top Bar */}
        <AppBar
          position="static"
          color="default"
          elevation={0}
          sx={{ borderBottom: 1, borderColor: "divider", mb: 3 }}
        >
          <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
            <Typography
              variant="h6"
              sx={{ fontWeight: "bold", cursor: "pointer" }}
              onClick={() => navigate("/employee/dashboard")}
            >
              LOGO
            </Typography>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <AvatarWithMenu alt="User" />
              <IconButton>
                <NotificationsIcon />
              </IconButton>
            </Box>
          </Toolbar>
        </AppBar>

        {/* Payment Container */}
        <Box sx={{ px: 12, pl: 20, mt: 4 }}>
          <Paper
            elevation={3}
            sx={{
              borderRadius: 4,
              p: 4,
              width: "60%",
              bgcolor: "#fafafa",
            }}
          >
            {/* Total Due */}
            <Typography
              variant="h5"
              sx={{ fontWeight: "bold", mb: 3, color: "black" }}
            >
              Total Due: ${totalDue}
            </Typography>

            {/* Payment Options */}
            <Stack spacing={2} sx={{ mb: 3 }}>
              {paymentButtons.map((btn) => (
                <Button
                  key={btn.method}
                  startIcon={btn.icon}
                  onClick={() => handleSelect(btn.method)}
                  variant="contained"
                  sx={{
                    justifyContent: "flex-start",
                    fontSize: "1rem",
                    height: 60,
                    bgcolor:
                      selectedMethod === btn.method ? "#2196f3" : "#efefefff",
                    color: selectedMethod === btn.method ? "white" : "black",
                    boxShadow:
                      selectedMethod === btn.method
                        ? "0 0 10px rgba(33,150,243,0.5)"
                        : "none",
                    "&:hover": {
                      bgcolor:
                        selectedMethod === btn.method ? "#1976d2" : "#efefefff",
                    },
                  }}
                >
                  {btn.label}
                </Button>
              ))}
            </Stack>

            {/* Split payments */}
            <Button
              variant="outlined"
              sx={{
                color: "black",
                borderColor: "gray",
                "&:hover": { borderColor: "black" },
              }}
            >
              Split payments
            </Button>

            {/* Finalize Payment */}
            <Box sx={{ display: "flex", justifyContent: "center", mt: 6 }}>
              <Button
                variant="contained"
                sx={{
                  bgcolor: "#b0b0b0",
                  color: "black",
                  fontSize: "1rem",
                  px: 6,
                  py: 1.5,
                  "&:hover": { bgcolor: "#9e9e9e" },
                }}
                onClick={() =>
                  alert(`Payment finalized via ${selectedMethod || "?"}`)
                }
              >
                Finalize Payment
              </Button>
            </Box>
          </Paper>
        </Box>
      </Box>
    </Box>
  );
}
