import { useLocation, useNavigate } from "react-router-dom";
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
import NotificationsIcon from "@mui/icons-material/Notifications";
import MenuIcon from "@mui/icons-material/Menu";
import { useState } from "react";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu";

export default function OrderManagement() {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Example order data
  const defaultOrder = {
  id: 123,
  client: "Jane Doe",
  stylist: "David D.",
  items: [
    {
      name: "Full Balayage Color",
      qty: 1,
      price: 185.0,
      note: "Used 1/2 tube extra color.",
    },
    {
      name: "Olaplex Treatment",
      qty: 1,
      price: 40.0,
      note: "",
    },
    {
      name: "Haircut + Blowdry",
      qty: 1,
      price: 75.0,
      note: "Added deep-conditioning treatment.",
    },
    {
      name: "Toner Refresh",
      qty: 1,
      price: 53.2,
      note: "Applied to roots only.",
    },
  ],
};

const order = {
  ...defaultOrder,
  ...(location.state?.order || {}),
  items: location.state?.order?.items || defaultOrder.items,
};


  // Compute totals
  const subtotal = (order.items || []).reduce(
  (sum, item) => sum + (item.price || 0) * (item.qty || 0),
     0
  );

  const discount = 0;
  const taxRate = 0.08;
  const tax = subtotal * taxRate;
  const total = subtotal - discount + tax;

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

        {/* Digital Receipt Section */}
        <Box sx={{ px: 12, pl: 20 }}>
          <Typography variant="h5" sx={{ fontWeight: "bold", mb: 2 }}>
            Digital receipt
          </Typography>

          <Paper
            elevation={3}
            sx={{
              borderRadius: 4,
              p: 4,
              width: "60%",
              bgcolor: "#fafafa",
            }}
          >
            {/* Header */}
            <Typography variant="h6" sx={{ fontWeight: "bold", mb: 1 }}>
              Order #{order.id} - {order.client}
            </Typography>

            {/* Line Items */}
            <Box sx={{ mt: 2, mb: 2 }}>
              {order.items.map((item, i) => (
                <Box key={i} sx={{ mb: 2 }}>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "1rem",
                      color: "black",
                    }}
                  >
                    <Typography
                      sx={{ fontSize: "1rem", color: "text.primary" }}
                    >
                      {item.qty}x {item.name}
                    </Typography>
                    <Typography
                      sx={{ fontSize: "1rem", color: "text.primary" }}
                    >
                      ${item.price.toFixed(2)}
                    </Typography>
                  </Box>

                  <Typography variant="body2" color="text.secondary" sx={{ ml: 2 }}>
                    - Stylist: {order.stylist}
                  </Typography>

                  {item.note && (
                    <Typography variant="body2" color="text.secondary" sx={{ ml: 2 }}>
                      - Note: {item.note}
                    </Typography>
                  )}
                </Box>
              ))}
            </Box>

            {/* Totals */}
            <Box sx={{ mt: 3 }}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "gray",
                  mb: 0.5,
                }}
              >
                <Typography>Subtotal:</Typography>
                <Typography>${subtotal.toFixed(2)}</Typography>
              </Box>

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "gray",
                  mb: 0.5,
                }}
              >
                <Typography>Discount:</Typography>
                <Typography>-${discount.toFixed(2)}</Typography>
              </Box>

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "gray",
                  mb: 1,
                }}
              >
                <Typography>Tax (8%):</Typography>
                <Typography>${tax.toFixed(2)}</Typography>
              </Box>

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontWeight: "bold",
                  fontSize: "1.1rem",
                  mt: 1,
                }}
              >
                <Typography>Total:</Typography>
                <Typography>${total.toFixed(2)}</Typography>
              </Box>
            </Box>

            {/* Go to Payment button */}
            <Box sx={{ mt: 4 }}>
              <Button
                variant="contained"
                sx={{ 
                  bgcolor: "#b0b0b0",
                  color: "black",
                  "&:hover": { bgcolor: "#9e9e9e" },
                }}
                onClick={() => navigate("/employee/payment", { state: { order } })}
              >
                Go to Payment
              </Button>
            </Box>
          </Paper>
        </Box>
      </Box>
    </Box>
  );
}
