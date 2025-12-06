import {
  AppBar,
  Toolbar,
  Typography,
  TextField,
  IconButton,
  Avatar,
  Box,
  Divider,
  Button,
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SearchIcon from "@mui/icons-material/Search";
import ArrowLeftIcon from "@mui/icons-material/ArrowLeft";
import ArrowRightIcon from "@mui/icons-material/ArrowRight";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import { useState } from "react";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu";

export default function Booking() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  const { serviceId } = useParams();
  const location = useLocation();
  const service = location.state?.service || {
    id: serviceId,
    name: "Unknown Service",
    description: "No description available.",
    price: 50,
    business: { id: "biz-001", name: "Default Business" },
  };
  const business = location.state?.business || service.business;

  const [qty, setQty] = useState(1);
  const [selectedTime, setSelectedTime] = useState(null);
  const [orderedServices, setOrderedServices] = useState([]);
  

  const handleQtyChange = (delta) => {
    setQty((prev) => Math.max(1, prev + delta));
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      navigate("/user/search", { state: { query: searchTerm } });
    }
  };

  const handleBook = () => {
    if (!selectedTime) return;
    // Return to the specific business page
    navigate(`/user/business/${business.id}`, { state: { business } });
  };

  const handleCartClick = () => {
    navigate("/user/payment", { state: { orderedServices } });
  };

  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  // Add more varying times
  const times = {
    Mon: ["08:00", "09:00", "10:30", "12:00", "14:00", "16:30"],
    Tue: ["08:30", "09:30", "11:00", "12:30", "15:00"],
    Wed: ["08:00", "09:00", "10:00", "11:30", "13:00", "16:00"],
    Thu: ["09:00", "10:00", "11:00", "14:00", "15:30"],
    Fri: ["08:30", "09:30", "10:30", "12:00", "13:30", "15:00"],
    Sat: ["10:00", "11:30", "13:00", "14:30"],
    Sun: ["10:00", "12:00", "14:00", "15:30"],
  };

  return (
    <Box sx={{ flexGrow: 1}}>
      {/* Top Bar */}
      <AppBar
        position="static"
        color="default"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: "divider", px: 10 }}
      >
        <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
          <Typography
            variant="h6"
            sx={{ fontWeight: "bold", cursor: "pointer" }}
            onClick={() => navigate("/user/home")}
          >
            LOGO
          </Typography>

          <Box sx={{ width: "40%", display: "flex", alignItems: "center" }}>
            <TextField
              fullWidth
              placeholder="Search..."
              size="small"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleKeyDown}
              InputProps={{
                startAdornment: <SearchIcon sx={{ mr: 1, color: "text.secondary" }} />,
              }}
            />
          </Box>


          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <AvatarWithMenu />
            <IconButton onClick={handleCartClick}>
              <ShoppingCartIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <Divider />

      {/* Split Pane */}
      <Box sx={{ display: "flex", gap: 6, px: 12, py: 6 }}>
        {/* Left Pane - 70% width */}
        <Box sx={{ flex: 7 }}>
          <Typography variant="h5" sx={{ fontWeight: "bold", mb: 3 }}>
            Booking Information
          </Typography>

          <Box sx={{ display: "grid", gridTemplateColumns: "3fr 1fr 1fr", fontWeight: "bold", mb: 1 }}>
            <Typography>Service</Typography>
            <Typography>QTY</Typography>
            <Typography>Price</Typography>
          </Box>
          <Divider sx={{ mb: 3 }} />

          <Box sx={{ display: "grid", gridTemplateColumns: "3fr 1fr 1fr", alignItems: "center", gap: 2 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <Box sx={{ width: 80, height: 80, backgroundColor: "#e0e0e0", borderRadius: 2 }} />
              <Box>
                <Typography sx={{ fontWeight: "bold" }}>{service.name}</Typography>
                <Typography variant="body2" sx={{ color: "text.secondary" }}>{service.description}</Typography>
              </Box>
            </Box>

            <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 1 }}>
              <IconButton onClick={() => handleQtyChange(-1)}><ArrowLeftIcon /></IconButton>
              <Typography>{qty}</Typography>
              <IconButton onClick={() => handleQtyChange(1)}><ArrowRightIcon /></IconButton>
            </Box>

            <Typography sx={{ fontWeight: "bold" }}>${(service.price * qty).toFixed(2)}</Typography>
          </Box>
        </Box>

        {/* Separator */}
        <Box sx={{ width: 2, backgroundColor: "black", borderRadius: 1, mx: 1, my: 2 }} />

        {/* Right Pane - 30% width */}
        <Box sx={{ flex: 3 }}>
          {/* Light gray rounded rectangle background */}
          <Box sx={{ backgroundColor: "#e9e8e8ff", borderRadius: 3, p: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: "bold", mb: 2 }}>
              Select a date
            </Typography>

            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", mb: 2, textAlign: "center" }}>
              {days.map((day) => <Typography key={day} sx={{ fontWeight: "bold" }}>{day}</Typography>)}
            </Box>

            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 1, mb: 4 }}>
              {days.map((day) => (
                <Box key={day} sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
                  {times[day].map((time) => (
                    <Button
                      key={time}
                      variant={selectedTime === `${day}-${time}` ? "contained" : "outlined"}
                      sx={{
                        textTransform: "none",
                        minWidth: 60,
                        backgroundColor: selectedTime === `${day}-${time}` ? "#1976d2" : "#e0e0e0",
                        color: selectedTime === `${day}-${time}` ? "white" : "black",
                      }}
                      onClick={() => setSelectedTime(`${day}-${time}`)}
                    >
                      {time}
                    </Button>
                  ))}
                </Box>
              ))}
            </Box>

            <Button
              variant="contained"
              sx={{
                width: "100%",
                borderRadius: 2,
                backgroundColor: selectedTime ? "#1976d2" : "#b0b0b0",
                "&:hover": { backgroundColor: selectedTime ? "#1565c0" : "#b0b0b0" },
              }}
              disabled={!selectedTime}
              onClick={handleBook}
            >
              Book
            </Button>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
