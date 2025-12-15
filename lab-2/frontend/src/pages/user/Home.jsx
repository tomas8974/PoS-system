import {
  AppBar,
  Toolbar,
  Typography,
  TextField,
  IconButton,
  Divider,
  Box,
  Grid,
  Button,
  Container,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  CardActionArea,
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SearchIcon from "@mui/icons-material/Search";
import StorefrontIcon from "@mui/icons-material/Storefront";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu";
import { fetchMerchants } from "../../api/merchantApi";

export default function Home() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [orderedServices, setOrderedServices] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [orderAgainBusinesses, setOrderAgainBusinesses] = useState([]);
  const [trendingBusinesses, setTrendingBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Predefined categories for the Discover section
  const categories = [
    { name: "Beauty Salon", icon: "💅" },
    { name: "Hairdresser", icon: "💇" },
    { name: "Restaurant", icon: "🍽️" },
    { name: "Spa", icon: "🧖" },
    { name: "Barbershop", icon: "✂️" },
    { name: "Nail Salon", icon: "💅" },
    { name: "Massage", icon: "💆" },
  ];

  // Fetch businesses on mount
  useEffect(() => {
    const loadBusinesses = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchMerchants();
        setBusinesses(data);

        // Get 5 random businesses for "Order Again" section
        // In the future, this should be replaced with actual user order history
        const shuffled = [...data].sort(() => 0.5 - Math.random());
        setOrderAgainBusinesses(shuffled.slice(0, 5));

        // Get 5 different random businesses for "Trending" section
        const trendingBusinesses = shuffled;
        const trendingShuffled = trendingBusinesses.sort(() => 0.5 - Math.random());
        setTrendingBusinesses(trendingShuffled.slice(0, 5));
      } catch (err) {
        console.error("Failed to fetch businesses:", err);
        setError(err.response?.data?.message || err.message || "Failed to load businesses");
      } finally {
        setLoading(false);
      }
    };

    loadBusinesses();
  }, []);

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      navigate("/user/search", { state: { query: searchTerm } });
    }
  };

  const handleCartClick = () => {
    navigate("/user/payment", { state: { orderedServices } });
  };

  const handleCategoryClick = (categoryName) => {
    navigate("/user/search", { state: { query: categoryName } });
  };

  const handleBusinessClick = (business) => {
    navigate(`/user/business/${business.id}`, { state: { business } });
  };

  return (
    <Box sx={{ flexGrow: 1, minHeight: "100vh", bgcolor: "#fafafa" }}>
      {/* Header / Navbar */}
      <AppBar position="static" color="default" elevation={0} sx={{ borderBottom: 1, borderColor: "divider", px: 10 }}>
        <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
          <Typography variant="h6" sx={{ fontWeight: "bold", cursor: "pointer" }} onClick={() => navigate("/user/home")}>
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
      <Container sx={{ mt: 4, px: 10, pb: 6 }}>
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        ) : (
          <>
            {/* Discover Section */}
            <Typography variant="h5" sx={{ fontWeight: "bold", mb: 2 }}>
              Discover
            </Typography>
            <Grid container spacing={2} sx={{ mb: 4, flexWrap: "wrap" }}>
              {categories.map((category, index) => (
                <Grid item key={index}>
                  <Card
                    sx={{
                      width: 140,
                      height: 140,
                      cursor: "pointer",
                      transition: "all 0.2s",
                      "&:hover": {
                        transform: "translateY(-4px)",
                        boxShadow: 3,
                      },
                    }}
                  >
                    <CardActionArea
                      onClick={() => handleCategoryClick(category.name)}
                      sx={{
                        height: "100%",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center",
                        alignItems: "center",
                        p: 2,
                      }}
                    >
                      <Typography variant="h2" sx={{ mb: 1 }}>
                        {category.icon}
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500, textAlign: "center" }}>
                        {category.name}
                      </Typography>
                    </CardActionArea>
                  </Card>
                </Grid>
              ))}
            </Grid>

            {/* Order Again Section */}
            <Typography variant="h5" sx={{ fontWeight: "bold", mb: 2 }}>
              Order Again!
            </Typography>
            {orderAgainBusinesses.length > 0 ? (
              <Grid container spacing={2} sx={{ mb: 4, flexWrap: "wrap" }}>
                {orderAgainBusinesses.map((business) => (
                  <Grid item key={business.id}>
                    <Card
                      sx={{
                        width: 180,
                        cursor: "pointer",
                        transition: "all 0.2s",
                        "&:hover": {
                          transform: "translateY(-4px)",
                          boxShadow: 3,
                        },
                      }}
                    >
                      <CardActionArea onClick={() => handleBusinessClick(business)}>
                        <Box
                          sx={{
                            width: "100%",
                            height: 120,
                            backgroundColor: "#e0e0e0",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <StorefrontIcon sx={{ fontSize: 48, color: "#999" }} />
                        </Box>
                        <CardContent>
                          <Typography
                            variant="body1"
                            sx={{
                              fontWeight: 600,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                            title={business.name}
                          >
                            {business.name}
                          </Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ fontSize: "0.75rem" }}>
                            {business.subscriptionPlan || "Business"}
                          </Typography>
                        </CardContent>
                      </CardActionArea>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Typography color="text.secondary" sx={{ mb: 4 }}>
                No businesses to show. Start exploring!
              </Typography>
            )}

            {/* Trending Section */}
            <Typography variant="h5" sx={{ fontWeight: "bold", mb: 2 }}>
              Trending
            </Typography>
            {trendingBusinesses.length > 0 ? (
              <Grid container spacing={2} sx={{ flexWrap: "wrap" }}>
                {trendingBusinesses.map((business) => (
                  <Grid item key={business.id}>
                    <Card
                      sx={{
                        width: 180,
                        cursor: "pointer",
                        transition: "all 0.2s",
                        "&:hover": {
                          transform: "translateY(-4px)",
                          boxShadow: 3,
                        },
                      }}
                    >
                      <CardActionArea onClick={() => handleBusinessClick(business)}>
                        <Box
                          sx={{
                            width: "100%",
                            height: 120,
                            backgroundColor: "#e0e0e0",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <StorefrontIcon sx={{ fontSize: 48, color: "#999" }} />
                        </Box>
                        <CardContent>
                          <Typography
                            variant="body1"
                            sx={{
                              fontWeight: 600,
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                            title={business.name}
                          >
                            {business.name}
                          </Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ fontSize: "0.75rem" }}>
                            {business.subscriptionPlan || "Business"}
                          </Typography>
                        </CardContent>
                      </CardActionArea>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Typography color="text.secondary">
                No trending businesses available.
              </Typography>
            )}
          </>
        )}
      </Container>
    </Box>
  );
}