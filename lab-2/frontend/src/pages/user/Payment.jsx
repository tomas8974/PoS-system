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
  Alert,
  CircularProgress,
  Grid,
  Card,
  CardContent,
  CardActions,
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SearchIcon from "@mui/icons-material/Search";
import ArrowLeftIcon from "@mui/icons-material/ArrowLeft";
import ArrowRightIcon from "@mui/icons-material/ArrowRight";
import AddShoppingCartIcon from "@mui/icons-material/AddShoppingCart";
import { useLocation, useNavigate } from "react-router-dom";
import { useState, useMemo, useEffect } from "react";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu";
import { fetchProducts } from "../../api/catalogApi";

export default function Payment() {
  const navigate = useNavigate();
  const location = useLocation();
  const [orderedServices, setOrderedServices] = useState(location.state?.orderedServices || []);
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [showProductSelector, setShowProductSelector] = useState(orderedServices.length === 0);

  // Load all products from database on mount
  useEffect(() => {
    const loadProducts = async () => {
      try {
        setLoading(true);
        const products = await fetchProducts();
        setAllProducts(products || []);
        
        // If no services provided and products exist, add first one to cart
        if (!location.state?.orderedServices && products && products.length > 0) {
          setOrderedServices([products[0]]);
          setShowProductSelector(true);
        }
        setError(null);
      } catch (err) {
        console.error("Failed to load products:", err);
        setError("Failed to load products. Please try again.");
        setLoading(false);
      }
      setLoading(false);
    };

    loadProducts();
  }, []);

  const [qtyMap, setQtyMap] = useState(
    Object.fromEntries(orderedServices.map((s) => [s.id, 1]))
  );
  const [selectedPayment, setSelectedPayment] = useState("Card");

  const handleQtyChange = (id, delta) => {
    setQtyMap((prev) => ({
      ...prev,
      [id]: Math.max(1, prev[id] + delta),
    }));
  };

  const addProductToCart = (product) => {
    // Check if product already in cart
    const exists = orderedServices.find((p) => p.id === product.id);
    if (!exists) {
      setOrderedServices((prev) => [...prev, product]);
      setQtyMap((prev) => ({
        ...prev,
        [product.id]: 1,
      }));
    } else {
      // Increase quantity if already exists
      handleQtyChange(product.id, 1);
    }
  };

  const removeFromCart = (id) => {
    setOrderedServices((prev) => prev.filter((p) => p.id !== id));
    setQtyMap((prev) => {
      const updated = { ...prev };
      delete updated[id];
      return updated;
    });
  };

  const totalCost = useMemo(() => {
    return orderedServices.reduce((sum, service) => {
      const price = service.price || service.basePrice || 0;
      return sum + parseFloat(price) * qtyMap[service.id];
    }, 0);
  }, [orderedServices, qtyMap]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      navigate("/user/search", { state: { query: searchTerm } });
    }
  };

  const handlePay = () => {
    if (orderedServices.length === 0) {
      setError("Please add at least one product to your cart");
      return;
    }
    alert(`Payment submitted! Total: €${totalCost.toFixed(2)}`);
    navigate("/user/home");
  };

  const filteredProducts = allProducts.filter((p) =>
    (p.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.description || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box sx={{ flexGrow: 1 }}>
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
              placeholder="Search products..."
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
            <IconButton onClick={() => setShowProductSelector(!showProductSelector)}>
              <ShoppingCartIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <Divider />

      {error && <Alert severity="error" sx={{ mx: 2, mt: 2 }}>{error}</Alert>}
      {loading && <CircularProgress sx={{ display: "block", mx: "auto", my: 4 }} />}

      {!loading && (
        <Box sx={{ display: "flex", gap: 6, px: 12, py: 6 }}>
          {/* Left Pane - Shopping Cart */}
          <Box sx={{ flex: 7, display: "flex", flexDirection: "column" }}>
            <Typography variant="h5" sx={{ fontWeight: "bold", mb: 3 }}>
              Shopping Cart
            </Typography>

            {orderedServices.length === 0 ? (
              <Alert severity="info">
                Your cart is empty. Click the shopping cart icon above or select products to add items.
              </Alert>
            ) : (
              <>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "3fr 1fr 1fr 0.5fr",
                    fontWeight: "bold",
                    mb: 1,
                  }}
                >
                  <Typography>Product</Typography>
                  <Typography>QTY</Typography>
                  <Typography>Price</Typography>
                  <Typography>Action</Typography>
                </Box>
                <Divider sx={{ mb: 3 }} />

                {/* Scrollable Cart Section */}
                <Box
                  sx={{
                    flex: 1,
                    overflowY: "auto",
                    maxHeight: "50vh",
                    pr: 1,
                  }}
                >
                  {orderedServices.map((service) => (
                    <Box
                      key={service.id}
                      sx={{
                        display: "grid",
                        gridTemplateColumns: "3fr 1fr 1fr 0.5fr",
                        alignItems: "center",
                        gap: 2,
                        mb: 2,
                      }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <Box
                          sx={{
                            width: 60,
                            height: 60,
                            backgroundColor: "#e0e0e0",
                            borderRadius: 1,
                          }}
                        />
                        <Box>
                          <Typography sx={{ fontWeight: "bold", fontSize: "0.9rem" }}>
                            {service.name}
                          </Typography>
                          <Typography variant="body2" sx={{ color: "text.secondary" }}>
                            {service.description?.substring(0, 40)}...
                          </Typography>
                        </Box>
                      </Box>

                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "center",
                          alignItems: "center",
                          gap: 1,
                        }}
                      >
                        <IconButton size="small" onClick={() => handleQtyChange(service.id, -1)}>
                          <ArrowLeftIcon fontSize="small" />
                        </IconButton>
                        <Typography>{qtyMap[service.id]}</Typography>
                        <IconButton size="small" onClick={() => handleQtyChange(service.id, 1)}>
                          <ArrowRightIcon fontSize="small" />
                        </IconButton>
                      </Box>

                      <Typography sx={{ fontWeight: "bold", textAlign: "right" }}>
                        €{((service.basePrice || service.price || 0) * qtyMap[service.id]).toFixed(2)}
                      </Typography>

                      <Button
                        size="small"
                        color="error"
                        onClick={() => removeFromCart(service.id)}
                      >
                        Remove
                      </Button>
                    </Box>
                  ))}
                </Box>

                {/* Total Price */}
                <Divider sx={{ my: 2 }} />
                <Typography
                  variant="h6"
                  sx={{ fontWeight: "bold", textAlign: "right", pr: 4 }}
                >
                  Total: €{totalCost.toFixed(2)}
                </Typography>
              </>
            )}
          </Box>

          {/* Separator */}
          <Box
            sx={{
              width: 2,
              backgroundColor: "black",
              borderRadius: 1,
              mx: 1,
              my: 2,
            }}
          />

          {/* Right Pane - Payment Info & Product Selector */}
          <Box sx={{ flex: 3 }}>
            {showProductSelector && (
              <Box sx={{ backgroundColor: "#f5f5f5", borderRadius: 2, p: 2, mb: 3, maxHeight: "40vh", overflowY: "auto" }}>
                <Typography variant="subtitle1" sx={{ fontWeight: "bold", mb: 2 }}>
                  Available Products
                </Typography>
                {filteredProducts.length === 0 ? (
                  <Typography color="textSecondary">No products found</Typography>
                ) : (
                  <Grid container spacing={1}>
                    {filteredProducts.map((product) => (
                      <Grid item xs={12} key={product.id}>
                        <Card sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <CardContent sx={{ flex: 1, py: 1, "&:last-child": { pb: 1 } }}>
                            <Typography variant="body2" sx={{ fontWeight: "bold" }}>
                              {product.name}
                            </Typography>
                            <Typography variant="caption" color="textSecondary">
                              €{product.basePrice || product.price || "0.00"}
                            </Typography>
                          </CardContent>
                          <CardActions sx={{ p: 1 }}>
                            <Button
                              size="small"
                              variant="contained"
                              startIcon={<AddShoppingCartIcon />}
                              onClick={() => addProductToCart(product)}
                            >
                              Add
                            </Button>
                          </CardActions>
                        </Card>
                      </Grid>
                    ))}
                  </Grid>
                )}
              </Box>
            )}

            <Box sx={{ backgroundColor: "#e9e8e8ff", borderRadius: 3, p: 3 }}>
              <Typography
                variant="h6"
                sx={{ fontWeight: "bold", mb: 2, textAlign: "center" }}
              >
                Payment Info
              </Typography>

              {/* Payment Type Buttons */}
              <Box sx={{ display: "flex", justifyContent: "center", mb: 2, gap: 1 }}>
                {["Card", "Gift Card"].map((type) => (
                  <Button
                    key={type}
                    variant={selectedPayment === type ? "contained" : "outlined"}
                    sx={{
                      textTransform: "none",
                      width: 100,
                      backgroundColor:
                        selectedPayment === type ? "#1976d2" : "#e0e0e0",
                      color: selectedPayment === type ? "white" : "black",
                      "&:hover": {
                        backgroundColor:
                          selectedPayment === type ? "#1565c0" : "#d5d5d5",
                      },
                    }}
                    onClick={() => setSelectedPayment(type)}
                  >
                    {type}
                  </Button>
                ))}
              </Box>

              <Divider sx={{ mb: 2, borderColor: "black" }} />

              {/* Payment Fields */}
              {selectedPayment === "Card" && (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <Typography>Name on card</Typography>
                  <TextField fullWidth size="small" />
                  <Typography>Card number</Typography>
                  <TextField fullWidth size="small" placeholder="4242 4242 4242 4242" />
                  <Typography>Expiration date</Typography>
                  <Box sx={{ display: "flex", gap: 1 }}>
                    <TextField size="small" placeholder="MM" />
                    <TextField size="small" placeholder="YY" />
                    <TextField size="small" placeholder="CVV" />
                  </Box>
                  <Typography>Discount code</Typography>
                  <TextField fullWidth size="small" />
                </Box>
              )}

              {selectedPayment === "Gift Card" && (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <Typography>Gift Card Code</Typography>
                  <TextField fullWidth size="small" />
                </Box>
              )}

              <Button
                variant="contained"
                sx={{
                  width: "100%",
                  borderRadius: 2,
                  backgroundColor: "#1976d2",
                  color: "white",
                  mt: 3,
                  "&:hover": { backgroundColor: "#1565c0" },
                }}
                onClick={handlePay}
              >
                Pay €{totalCost.toFixed(2)}
              </Button>
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  );
}
