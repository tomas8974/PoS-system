import { useState, useEffect } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  TextField,
  IconButton,
  Divider,
  Box,
  Container,
  Grid,
  CircularProgress,
  Alert,
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SearchIcon from "@mui/icons-material/Search";
import StarIcon from "@mui/icons-material/Star";
import { useLocation, useNavigate } from "react-router-dom";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu";
import { fetchMerchants } from "../../api/merchantApi";

export default function SearchResults() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState(location.state?.query || "");
  const [businesses, setBusinesses] = useState([]);
  const [filteredResults, setFilteredResults] = useState([]);
  const [orderedServices, setOrderedServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch all merchants on mount
  useEffect(() => {
    const loadMerchants = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchMerchants();
        // Map backend data to display format
        const mapped = data.map(m => ({
          id: m.id,
          name: m.name,
          distance: "Nearby", // No location data in backend
          services: m.description || "Various services available",
          hours: "Contact for hours",
          rating: 4.5, // No rating in backend, use default
          email: m.email,
          phone: m.phone,
          plan: m.subscriptionPlan,
        }));
        setBusinesses(mapped);
        setFilteredResults(mapped);
      } catch (err) {
        console.error("Failed to fetch merchants:", err);
        setError(err.response?.data?.message || err.message || "Failed to load businesses");
      } finally {
        setLoading(false);
      }
    };

    loadMerchants();
  }, []);

  // Filter results when search term changes
  useEffect(() => {
    const lowerSearch = searchTerm.toLowerCase();
    const filtered = businesses.filter((b) =>
      b.name.toLowerCase().includes(lowerSearch) ||
      (b.services && b.services.toLowerCase().includes(lowerSearch))
    );
    setFilteredResults(filtered);
  }, [searchTerm, businesses]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      const lowerSearch = searchTerm.toLowerCase();
      const filtered = businesses.filter((b) =>
        b.name.toLowerCase().includes(lowerSearch)
      );
      setFilteredResults(filtered);
    }
  };

  const handleCartClick = () => {
    navigate("/user/payment", { state: { orderedServices } });
  };

  const handleBusinessClick = (id) => {
    const business = businesses.find((b) => b.id === id);
    navigate(`/user/business/${id}`, { state: { business } });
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
          {searchTerm ? `Results for "${searchTerm}"` : "All Businesses"}
        </Typography>

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        ) : (
          <Grid container direction="column" spacing={3}>
            {filteredResults.length > 0 ? (
              filteredResults.map((biz, index) => (
                <Grid item key={biz.id || index}>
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
                        <strong>Description:</strong> {biz.services}
                      </Typography>
                      {biz.email && (
                        <Typography>
                          <strong>Contact:</strong> {biz.email}
                        </Typography>
                      )}
                      <Typography>
                        <strong>Rating:</strong> {biz.rating}/5{" "}
                        <StarIcon sx={{ color: "#FFD700", fontSize: 20, verticalAlign: "middle" }} />
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
              ))
            ) : (
              <Typography color="text.secondary">No businesses found.</Typography>
            )}
          </Grid>
        )}
      </Container>
    </Box>
  );
}
