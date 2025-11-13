import { useState } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Avatar,
  Box,
  Button,
  Card,
  Stack,
  Container,
  Collapse,
  Paper,
} from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";
import MenuIcon from "@mui/icons-material/Menu";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  // Sample appointments — more items for scroll testing
  const appointments = Array.from({ length: 15 }).map((_, i) => ({
    name: `Client ${i + 1}`,
    time: `${9 + i}:00 AM`,
    service: "Sample service",
    note: "Sample note for this appointment",
  }));

  const today = new Date();
  const options = { month: "long", day: "numeric", year: "numeric" };
  const formattedDate = today.toLocaleDateString(undefined, options);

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
      <Box sx={{ flexGrow: 1, mx: 0, py: 0 }}>
        {/* Top bar */}
        <AppBar
          position="static"
          color="default"
          elevation={0}
          sx={{ borderBottom: 1, borderColor: "divider", mb: 3, px: 0 }}
        >
          <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
            <Typography variant="h6" sx={{ fontWeight: "bold" }}>
              LOGO
            </Typography>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <Avatar alt="User" />
              <IconButton>
                <NotificationsIcon />
              </IconButton>
            </Box>
          </Toolbar>
        </AppBar>

        {/* Date and section header */}
        <Container sx={{ mb: 2, ml:12 }}>
          <Typography variant="h5" sx={{ fontWeight: "bold" }}>
            My Day - {formattedDate}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Upcoming appointments
          </Typography>
        </Container>

        {/* Scrollable appointment list */}
        <Container sx={{ ml:12 }}>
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
              {appointments.map((appt, index) => (
                <Card key={index} sx={{ display: "flex", p: 2 }}>
                  {/* Left: Image placeholder */}
                  <Box
                    sx={{
                      width: 100,
                      height: 100,
                      bgcolor: "#e0e0e0",
                      borderRadius: 2,
                      mr: 2,
                    }}
                  />
                  {/* Right: Details and buttons */}
                  <Box
                    sx={{
                      flexGrow: 1,
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <Typography variant="h6">
                      {appt.name} | {appt.time}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Service: {appt.service}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Note: {appt.note}
                    </Typography>
                    <Box sx={{ mt: 2, display: "flex", gap: 2 }}>
                      <Button
                        variant="outlined"
                        onClick={() => navigate("/employee/orders", { state: { order: appt } })}
                      >
                        View Details
                      </Button>
                      <Button variant="contained">Start Service</Button>
                    </Box>
                  </Box>
                </Card>
              ))}
            </Stack>
          </Paper>
        </Container>
      </Box>
    </Box>
  );
}
