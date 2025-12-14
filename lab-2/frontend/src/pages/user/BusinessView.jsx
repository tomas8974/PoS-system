import React, { useState, useEffect } from "react";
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
  Button,
  CircularProgress,
  Alert,
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SearchIcon from "@mui/icons-material/Search";
import StarIcon from "@mui/icons-material/Star";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu";
import { fetchServices } from "../../api/catalogApi";
import { fetchMerchantById } from "../../api/merchantApi";

export default function BusinessView() {
  const location = useLocation();
  const navigate = useNavigate();
  const { id: merchantId } = useParams();
  const [searchTerm, setSearchTerm] = useState("");

  // Get business from state or fetch it
  const [business, setBusiness] = useState(location.state?.business || null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [orderedServices, setOrderedServices] = useState([]);

  // Fetch business and services on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        // If we don't have business info, fetch it
        let businessData = business;
        if (!businessData && merchantId) {
          const merchantData = await fetchMerchantById(merchantId);
          businessData = {
            id: merchantData.id,
            name: merchantData.name,
            slogan: merchantData.description || "Your trusted service provider.",
            hours: "Contact for hours",
            rating: 4.5,
            email: merchantData.email,
            phone: merchantData.phone,
          };
          setBusiness(businessData);
        }

        // Fetch services for this merchant
        if (businessData?.id || merchantId) {
          const servicesData = await fetchServices(businessData?.id || merchantId);
          const mappedServices = servicesData.map(s => ({
            id: s.id,
            name: s.name,
            description: s.description || "Professional service",
            price: s.basePrice ? (s.basePrice / 100).toFixed(2) : null,
            duration: s.durationMinutes,
          }));
          setServices(mappedServices);
        }
      } catch (err) {
        console.error("Failed to fetch data:", err);
        setError(err.response?.data?.message || err.message || "Failed to load business data");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [merchantId, business]);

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

  // Default business info if not loaded
  const displayBusiness = business || {
    id: merchantId,
    name: "Loading...",
    slogan: "",
    hours: "",
    rating: 0,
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

      {/* Content */}
      <Container sx={{ mt: 4, px: 10 }}>
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        ) : (
          <>
            {/* Business Header */}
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
                  {displayBusiness.name}
                </Typography>

                <Box sx={{ mb: 1, width: "100%", maxWidth: "80ch" }}>
                  <Typography
                    variant="body1"
                    sx={{ mb: 0.5, display: "block", lineHeight: 1.3 }}
                  >
                    {displayBusiness.slogan || "We provide quality service you can trust."}
                  </Typography>

                  <Box
                    sx={{
                      height: 3,
                      bgcolor: "black",
                      width: "100%",
                      borderRadius: 1,
                    }}
                  />
                </Box>

                {displayBusiness.email && (
                  <Typography variant="body2" sx={{ mt: 2 }}>
                    <strong>Contact:</strong> {displayBusiness.email}
                  </Typography>
                )}
                <Typography variant="body2" sx={{ mb: 2 }}>
                  <strong>Rating:</strong> {displayBusiness.rating}/5{" "}
                  <StarIcon sx={{ color: "#FFD700", fontSize: 18, verticalAlign: "middle" }} />
                </Typography>
              </Box>
            </Box>

            {/* Working hours */}
            {displayBusiness.hours && (
              <Typography sx={{ mb: 4 }}>
                <strong>Working hours:</strong> {displayBusiness.hours}
              </Typography>
            )}

            {/* Services header */}
            <Typography variant="h5" sx={{ fontWeight: "bold", mb: 3 }}>
              Services
            </Typography>

            {/* Services grid */}
            {services.length === 0 ? (
              <Typography color="text.secondary">No services available for this business.</Typography>
            ) : (
              <Grid container spacing={3}>
                {services.map((srv) => (
                  <Grid item xs={12} sm={6} key={srv.id}>
                    <Box
                      sx={{
                        width: "100%",
                        maxWidth: 480,
                        minWidth: 300,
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
                              minHeight: 40,
                            }}
                          >
                            {srv.description}
                          </Typography>

                          {srv.price && (
                            <Typography variant="body2" sx={{ mt: 1, fontWeight: "bold" }}>
                              ${srv.price} {srv.duration && `• ${srv.duration} min`}
                            </Typography>
                          )}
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
                          Book
                        </Button>
                      </Box>
                    </Box>
                  </Grid>
                ))}
              </Grid>
            )}
          </>
        )}
      </Container>
    </Box>
  );
}
