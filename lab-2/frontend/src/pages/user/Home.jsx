import {
  AppBar,
  Toolbar,
  Typography,
  TextField,
  IconButton,
  Avatar,
  Divider,
  Box,
  Grid,
  Button,
  Container,
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SearchIcon from "@mui/icons-material/Search";
import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu";

export default function Home() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  const placeholderCategories = ["Category 1", "Category 2", "Category 3", "Category 4", "Category 5"];
  const placeholderPlaces = ["Place 1", "Place 2", "Place 3", "Place 4", "Place 5"];
  const placeholderTrending = ["Trending 1", "Trending 2", "Trending 3", "Trending 4", "Trending 5"];
  const [orderedServices, setOrderedServices] = useState([]);
  

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      navigate("/user/search", { state: { query: searchTerm } });
    }
  };

  const handleCartClick = () => {
    navigate("/user/payment", { state: { orderedServices } });
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Header / Navbar */}
      <AppBar position="static" color="default" elevation={0} sx={{ borderBottom: 1, borderColor: "divider", px: 10 }}>
        <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
          <Typography variant="h6" sx={{ fontWeight: "bold" }}>
            LOGO
          </Typography>

          {/* Search Bar */}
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

          {/* Profile + Cart */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <AvatarWithMenu />
            <IconButton onClick={handleCartClick}>
              <ShoppingCartIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <Divider />

      {/* Main Content */}
      <Container sx={{ mt: 4, px: 10 }}>
        {/* Discover Section */}
        <Typography variant="h5" sx={{ fontWeight: "bold", mb: 2 }}>
          Discover
        </Typography>
        <Grid container spacing={2} sx={{ mb: 4, flexWrap: "nowrap", overflowX: "auto" }}>
          {placeholderCategories.map((cat, index) => (
            <Grid item key={index}>
              <Button
                variant="outlined"
                sx={{
                  width: 120,
                  height: 120,
                  borderRadius: 3,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "flex-end",
                  alignItems: "center",
                }}
              >
                <Typography variant="body2">{cat}</Typography>
              </Button>
            </Grid>
          ))}
        </Grid>

        {/* Order Again Section */}
        <Typography variant="h5" sx={{ fontWeight: "bold", mb: 2 }}>
          Order Again!
        </Typography>
        <Grid container spacing={2} sx={{ mb: 4, flexWrap: "nowrap", overflowX: "auto" }}>
          {placeholderPlaces.map((place, index) => (
            <Grid item key={index}>
              <Button
                variant="outlined"
                sx={{
                  width: 120,
                  height: 120,
                  borderRadius: 3,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "flex-end",
                  alignItems: "center",
                }}
              >
                <Typography variant="body2">{place}</Typography>
              </Button>
            </Grid>
          ))}
        </Grid>

        {/* Trending Section */}
        <Typography variant="h5" sx={{ fontWeight: "bold", mb: 2 }}>
          Trending
        </Typography>
        <Grid container spacing={2} sx={{ flexWrap: "nowrap", overflowX: "auto" }}>
          {placeholderTrending.map((trend, index) => (
            <Grid item key={index}>
              <Button
                variant="outlined"
                sx={{
                  width: 120,
                  height: 120,
                  borderRadius: 3,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "flex-end",
                  alignItems: "center",
                }}
              >
                <Typography variant="body2" noWrap sx={{ textAlign: "center" }}>
                  {trend}
                </Typography>
              </Button>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}
