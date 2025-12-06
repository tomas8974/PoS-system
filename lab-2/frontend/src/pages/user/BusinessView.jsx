import React, { useState } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  TextField,
  IconButton,
  Avatar,
  Divider,
  Box,
  Container,
  Grid,
  Button,
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SearchIcon from "@mui/icons-material/Search";
import StarIcon from "@mui/icons-material/Star";
import { useLocation, useNavigate } from "react-router-dom";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu";

export default function BusinessView() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  const business = location.state?.business || {
    id: "unknown",
    name: "Unknown Business",
    slogan: "Your trusted service provider.",
    hours: "Mon-Fri: 8:00 - 20:00, Sat-Sun: 10:00-16:00",
    rating: 4.5,
  };

  const [orderedServices, setOrderedServices] = useState([]);

  const services = [
    {
      id: "srv1",
      name: "Basic Service",
      description: "Quick and affordable option for standard needs.",
    },
    {
      id: "srv2",
      name: "Premium Package",
      description:
        "Includes additional benefits for advanced users and more flexibility for complex requests.",
    },
    {
      id: "srv3",
      name: "Express Option",
      description:
        "Faster turnaround for time-sensitive work. This has a longer description to test text wrapping properly without resizing the cards.",
    },
    {
      id: "srv4",
      name: "VIP Service",
      description:
        "Top-tier personalized experience with direct specialist access and priority scheduling.",
    },
    {
      id: "srv5",
      name: "Custom Job",
      description:
        "Tailored service depending on customer needs, with flexible options available.",
    },
    {
      id: "srv6",
      name: "Maintenance Plan",
      description: "Scheduled routine checkups for long-term reliability.",
    },
  ];

  const handleOrder = (service) => {
    setOrderedServices((prev) => [...prev, service]);
    navigate(`/user/booking/${service.id}`, { state: { service, business } });
  };


  const handleCartClick = () => {
    navigate("/user/payment", { state: { orderedServices } });
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      navigate("/user/search", { state: { query: searchTerm } });
    }
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Navbar */}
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

      {/* Business Header */}
      <Container sx={{ mt: 4, px: 10 }}>
        <Box sx={{ display: "flex", gap: 4, alignItems: "flex-start", mb: 4 }}>
          <Box
            sx={{
              width: 180,
              height: 180,
              backgroundColor: "#e0e0e0",
              borderRadius: 3,
              flexShrink: 0,
            }}
          />

          <Box sx={{ width: "100%" }}>
            <Typography variant="h4" sx={{ fontWeight: "bold", mb: 1 }}>
              {business.name}
            </Typography>

            <Box sx={{ mb: 1, width: "100%", maxWidth: "80ch" }}>
              <Typography
                variant="body1"
                sx={{ mb: 0.5, display: "block", lineHeight: 1.3 }}
              >
                {business.slogan || "We provide quality service you can trust."}
              </Typography>

              {/* Pronounced black underline */}
              <Box
                sx={{
                  height: 3,
                  bgcolor: "black",
                  width: "100%",
                  borderRadius: 1,
                }}
              />
            </Box>

            <Typography variant="body2" sx={{ mt: 2 }}>
              <strong>Location:</strong> Str 14, 12345, Metro City, Country
            </Typography>
            <Typography variant="body2" sx={{ mb: 2 }}>
              <strong>Rating:</strong> {business.rating}/5{" "}
              <StarIcon sx={{ color: "#FFD700", fontSize: 18, verticalAlign: "middle" }} />
            </Typography>
          </Box>
        </Box>

        {/* Working hours */}
        <Typography sx={{ mb: 4 }}>
          <strong>Working hours:</strong> {business.hours}
        </Typography>

        {/* Services header */}
        <Typography variant="h5" sx={{ fontWeight: "bold", mb: 3 }}>
          Services
        </Typography>

        {/* Services grid */}
        <Grid container spacing={3}>
          {services.map((srv) => (
            <Grid item xs={12} sm={6}>
              <Box
                sx={{
                  width: "100%",          // full width of its grid cell
                  maxWidth: 480,          // upper bound
                  minWidth: 480,          // ✅ ensures consistent width
                  height: 220,
                  display: "flex",
                  flexDirection: "row",
                  gap: 2,
                  p: 2,
                  borderRadius: 3,
                  backgroundColor: "#fff",
                  border: "1px solid #ccc",
                  position: "relative",
                  boxSizing: "border-box",
                  mx: "auto",
                }}
              >
                {/* Placeholder image */}
                <Box
                  sx={{
                    width: 100,
                    height: 100,
                    backgroundColor: "#e0e0e0",
                    borderRadius: 2,
                    flexShrink: 0,
                    alignSelf: "flex-start",
                  }}
                />

                {/* Service info container */}
                <Box
                  sx={{
                    flexGrow: 1,
                    minWidth: 0,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <Box>
                    <Typography
                      variant="subtitle1"
                      sx={{
                        fontWeight: "bold",
                        mb: 0.5,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                      title={srv.name}
                    >
                      {srv.name}
                    </Typography>

                    <Typography
                      variant="body2"
                      sx={{
                        color: "text.secondary",
                        lineHeight: 1.4,
                        overflowWrap: "break-word",
                        whiteSpace: "normal",
                        minHeight: 60,
                      }}
                    >
                      {srv.description}
                    </Typography>
                  </Box>

                  <Button
                    variant="contained"
                    size="small"
                    onClick={() => handleOrder(srv)}
                    sx={{
                      backgroundColor: "#e0e0e0",
                      color: "black",
                      borderRadius: 2,
                      textTransform: "none",
                      "&:hover": { backgroundColor: "#d0d0d0" },
                      alignSelf: "flex-end",
                      mt: 1,
                    }}
                  >
                    Order
                  </Button>
                </Box>
              </Box>
            </Grid>

          ))}
        </Grid>
      </Container>
    </Box>
  );
}
