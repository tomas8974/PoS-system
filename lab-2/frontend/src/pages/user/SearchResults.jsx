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
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SearchIcon from "@mui/icons-material/Search";
import StarIcon from "@mui/icons-material/Star";
import { useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu";

export default function SearchResults() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState(location.state?.query || "");
  const [filteredResults, setFilteredResults] = useState([]);
  const [orderedServices, setOrderedServices] = useState([]);
  
  const businessData = [
    {
      id: "autoshop",
      name: "Autoshop",
      distance: "2 km away",
      services: "Oil change, Tire rotation, Engine check",
      hours: "Mon-Fri: 8:00 - 20:00, Sat-Sun: 10:00-16:00",
      rating: 4.65,
    },
    {
      id: "mechanic",
      name: "Mechanic",
      distance: "3 km away",
      services: "Diagnostics, Repair, Maintenance",
      hours: "Mon-Fri: 9:00 - 18:00, Sat: 9:00 - 14:00",
      rating: 4.8,
    },
    {
      id: "beauty-salon",
      name: "Beauty Salon",
      distance: "1 km away",
      services: "Haircut, Coloring, Manicure",
      hours: "Mon-Sun: 10:00 - 20:00",
      rating: 4.55,
    },
    {
      id: "spa",
      name: "Spa",
      distance: "5 km away",
      services: "Massage, Sauna, Facial treatment",
      hours: "Mon-Fri: 8:00 - 22:00, Sat-Sun: 10:00-20:00",
      rating: 4.9,
    },
    {
      id: "carwash",
      name: "Car Wash Deluxe",
      distance: "4 km away",
      services: "Exterior wash, Wax, Vacuum, Detailing",
      hours: "Mon-Sun: 7:00 - 21:00",
      rating: 4.3,
    },
    {
      id: "barber",
      name: "Urban Barber",
      distance: "2.5 km away",
      services: "Haircut, Beard trim, Shave",
      hours: "Mon-Fri: 9:00 - 19:00, Sat: 10:00-16:00",
      rating: 4.75,
    },
    {
      id: "nails",
      name: "Nail Studio",
      distance: "1.8 km away",
      services: "Manicure, Pedicure, Nail Art",
      hours: "Mon-Sun: 9:00 - 19:00",
      rating: 4.6,
    },
    {
      id: "gym",
      name: "Power Gym",
      distance: "3.2 km away",
      services: "Fitness, Yoga, CrossFit",
      hours: "Mon-Sun: 6:00 - 23:00",
      rating: 4.85,
    },
    {
      id: "bakery",
      name: "Sweet Crust Bakery",
      distance: "0.8 km away",
      services: "Pastries, Bread, Custom cakes",
      hours: "Mon-Sat: 7:00 - 18:00",
      rating: 4.7,
    },
    {
      id: "florist",
      name: "Bloom & Co.",
      distance: "2.7 km away",
      services: "Bouquets, Arrangements, Delivery",
      hours: "Mon-Sun: 9:00 - 20:00",
      rating: 4.55,
    },
    {
      id: "pet-groomer",
      name: "Happy Paws Grooming",
      distance: "3.6 km away",
      services: "Dog grooming, Cat care, Pet spa",
      hours: "Mon-Fri: 9:00 - 18:00",
      rating: 4.8,
    },
    {
      id: "car-detailing",
      name: "Shine Auto Detailing",
      distance: "5.1 km away",
      services: "Interior, Exterior, Full Detail",
      hours: "Mon-Sun: 8:00 - 19:00",
      rating: 4.9,
    },
  ];

  useEffect(() => {
    const lowerSearch = searchTerm.toLowerCase();
    const filtered = businessData.filter((b) => b.name.toLowerCase().includes(lowerSearch));
    setFilteredResults(filtered);
  }, [searchTerm]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      const lowerSearch = searchTerm.toLowerCase();
      const filtered = businessData.filter((b) => b.name.toLowerCase().includes(lowerSearch));
      setFilteredResults(filtered);
    }
  };

  const handleCartClick = () => {
    navigate("/user/payment", { state: { orderedServices } });
  };

  const handleBusinessClick = (id) => {
    navigate(`/user/business/${id}`, { state: { business: businessData.find((b) => b.id === id) } });
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* Navbar */}
      <AppBar position="static" color="default" elevation={0} sx={{ borderBottom: 1, borderColor: "divider", px: 10 }}>
        <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
          <Typography
            variant="h6"
            sx={{ fontWeight: "bold", cursor: "pointer" }}
            onClick={() => navigate("/user/home")}
          >
            LOGO
          </Typography>

          {/* Search bar */}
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

      {/* Results Section */}
      <Container sx={{ mt: 4, px: 10, pb: 6, maxHeight: "80vh", overflowY: "auto" }}>
        <Typography variant="h5" sx={{ fontWeight: "bold", mb: 3 }}>
          Results for "{searchTerm}"
        </Typography>

        <Grid container direction="column" spacing={3}>
          {filteredResults.length > 0 ? (
            filteredResults.map((biz, index) => (
              <Grid item key={index}>
                <Box
                  onClick={() => handleBusinessClick(biz.id)}
                  sx={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 3,
                    p: 2,
                    borderRadius: 2,
                    backgroundColor: "#fff",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
                    cursor: "pointer",
                    "&:hover": { backgroundColor: "#f9f9f9" },
                  }}
                >
                  {/* Placeholder image */}
                  <Box
                    sx={{
                      width: 120,
                      height: 120,
                      backgroundColor: "#e0e0e0",
                      borderRadius: 2,
                      flexShrink: 0,
                    }}
                  />

                  {/* Info */}
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="h6" sx={{ fontWeight: "bold", display: "inline" }}>
                      {biz.name}
                    </Typography>
                    <Typography variant="h6" sx={{ display: "inline", color: "text.secondary", ml: 1 }}>
                      | {biz.distance}
                    </Typography>

                    <Typography sx={{ mt: 1 }}>
                      <strong>Available services:</strong> {biz.services}
                    </Typography>
                    <Typography>
                      <strong>Working hours:</strong> {biz.hours}
                    </Typography>
                    <Typography>
                      <strong>Rating:</strong> {biz.rating}/5{" "}
                      <StarIcon sx={{ color: "#FFD700", fontSize: 20, verticalAlign: "middle" }} />
                    </Typography>
                  </Box>
                </Box>
              </Grid>
            ))
          ) : (
            <Typography>No results found.</Typography>
          )}
        </Grid>
      </Container>
    </Box>
  );
}
