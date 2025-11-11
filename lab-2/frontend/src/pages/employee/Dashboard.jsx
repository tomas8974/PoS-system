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

export default function Dashboard() {
  const [menuOpen, setMenuOpen] = useState(false);

  // Sample appointments — more items added for scrolling demonstration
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
    <Box sx={{ display: "flex", flexGrow: 1, position: "relative", bgcolor: "#f0f0f0", minHeight: "100vh" }}>
      {/* Floating left vertical menu */}
      <Box
        sx={{
          position: "absolute",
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
              <Button fullWidth variant="text">New order</Button>
              <Button fullWidth variant="text">Orders</Button>
              <Button fullWidth variant="text">Clock-in/out</Button>
            </Stack>
          </Collapse>
        </Paper>
      </Box>

      {/* Main content */}
      <Box sx={{ flexGrow: 1, mx: 12, py: 4 }}>
        {/* Top bar */}
        <AppBar
          position="static"
          color="default"
          elevation={0}
          sx={{ borderBottom: 1, borderColor: "divider", mb: 3, px: 4 }}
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
        <Container sx={{ mb: 2 }}>
          <Typography variant="h5" sx={{ fontWeight: "bold" }}>
            My Day - {formattedDate}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Upcoming appointments
          </Typography>
        </Container>

        {/* Scrollable appointment container */}
        <Container>
          <Paper
            elevation={2}
            sx={{
              p: 3,
              borderRadius: 4,
              bgcolor: "#ffffff",
              maxHeight: "70vh", // container height
              overflowY: "auto", // scroll when overflow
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
                  <Box sx={{ flexGrow: 1, display: "flex", flexDirection: "column" }}>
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
                      <Button variant="outlined">View Details</Button>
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
