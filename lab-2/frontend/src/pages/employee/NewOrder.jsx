import { useState, useEffect, useMemo } from "react";
import {
  Box,
  Typography,
  Paper,
  Button,
  IconButton,
  Divider,
  Alert,
  CircularProgress,
  Stack,
  Tabs,
  Tab,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import DeleteIcon from "@mui/icons-material/Delete";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import RestaurantIcon from "@mui/icons-material/Restaurant";
import SpaIcon from "@mui/icons-material/Spa";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import EmployeeLayout from "../../components/layout/EmployeeLayout";
import ProductMenu from "../../components/employee/ProductMenu";
import ServiceMenu from "../../components/employee/ServiceMenu";
import { fetchProducts, fetchServices } from "../../api/catalogApi";
import { fetchStockByMerchant } from "../../api/inventoryApi";
import { createOrder } from "../../api/orderApi";
import { formatApiError } from "../../utils/errorUtils";

/**
 * Format duration in minutes to readable string
 */
function formatDuration(minutes) {
  if (!minutes) return "";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}min`;
}

export default function NewOrder() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const merchantId = user?.merchantId;

  // Data state
  const [products, setProducts] = useState([]);
  const [services, setServices] = useState([]);
  const [stockData, setStockData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Tab state: 0 = Products, 1 = Services
  const [activeTab, setActiveTab] = useState(0);

  // Cart state: [{ type: 'product' | 'service', item, quantity }]
  const [cartItems, setCartItems] = useState([]);

  // Submission state
  const [submitting, setSubmitting] = useState(false);

  // Load products, services, and stock data
  useEffect(() => {
    if (!merchantId) return;

    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [productsRes, servicesRes, stockRes] = await Promise.all([
          fetchProducts(merchantId),
          fetchServices(merchantId),
          fetchStockByMerchant(merchantId),
        ]);

        setProducts(productsRes || []);
        setServices(servicesRes || []);

        // Convert stock array to map by productId
        const stockMap = {};
        (stockRes || []).forEach((item) => {
          stockMap[item.productId] = item;
        });
        setStockData(stockMap);
      } catch (err) {
        setError(formatApiError(err, "Failed to load menu items"));
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [merchantId]);

  // Get available stock for a product
  const getAvailableStock = (productId) => {
    const stock = stockData[productId];
    if (!stock) return 0;
    return (stock.quantityOnHand || 0) - (stock.reservedQuantity || 0);
  };

  // Add product to cart
  const handleAddProduct = (product) => {
    setCartItems((prev) => {
      const existing = prev.find(
        (item) => item.type === "product" && item.item.id === product.id
      );
      if (existing) {
        // Check if we can add more
        const available = getAvailableStock(product.id);
        if (existing.quantity >= available) {
          return prev; // Can't add more
        }
        return prev.map((item) =>
          item.type === "product" && item.item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { type: "product", item: product, quantity: 1 }];
    });
  };

  // Add service to cart
  const handleAddService = (service) => {
    setCartItems((prev) => {
      const existing = prev.find(
        (item) => item.type === "service" && item.item.id === service.id
      );
      if (existing) {
        // Services are non-depleting, cap at 99
        if (existing.quantity >= 99) {
          return prev;
        }
        return prev.map((item) =>
          item.type === "service" && item.item.id === service.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { type: "service", item: service, quantity: 1 }];
    });
  };

  // Update item quantity
  const handleUpdateQuantity = (itemType, itemId, delta) => {
    setCartItems((prev) => {
      return prev
        .map((cartItem) => {
          if (cartItem.type !== itemType || cartItem.item.id !== itemId)
            return cartItem;

          const newQty = cartItem.quantity + delta;

          if (newQty <= 0) return null; // Mark for removal

          // Products: can't exceed stock
          if (itemType === "product") {
            const available = getAvailableStock(itemId);
            if (newQty > available) return cartItem;
          }

          // Services: cap at 99
          if (itemType === "service" && newQty > 99) return cartItem;

          return { ...cartItem, quantity: newQty };
        })
        .filter(Boolean); // Remove nulls
    });
  };

  // Remove item from cart
  const handleRemoveItem = (itemType, itemId) => {
    setCartItems((prev) =>
      prev.filter(
        (item) => !(item.type === itemType && item.item.id === itemId)
      )
    );
  };

  // Calculate totals
  const totals = useMemo(() => {
    const subtotal = cartItems.reduce(
      (sum, cartItem) => sum + (cartItem.item.basePrice || 0) * cartItem.quantity,
      0
    );
    return { subtotal, itemCount: cartItems.length };
  }, [cartItems]);

  // Create order and navigate to payment
  const handleCreateOrder = async () => {
    if (cartItems.length === 0) return;

    try {
      setSubmitting(true);
      setError(null);

      const orderData = {
        items: cartItems.map((cartItem) => ({
          productId: cartItem.type === "product" ? cartItem.item.id : null,
          serviceId: cartItem.type === "service" ? cartItem.item.id : null,
          // For services, assign current employee for record-keeping
          employeeId: cartItem.type === "service" ? user.id : null,
          quantity: cartItem.quantity,
        })),
      };

      const order = await createOrder(merchantId, user.id, orderData);
      navigate("/employee/processing", { state: { order } });
    } catch (err) {
      setError(formatApiError(err, "Failed to create order"));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <EmployeeLayout>
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            minHeight: 400,
          }}
        >
          <CircularProgress />
        </Box>
      </EmployeeLayout>
    );
  }

  return (
    <EmployeeLayout>
      <Box sx={{ px: { xs: 2, md: 4 }, py: 2, ml: { xs: 0, md: 10 } }}>
        {/* Header */}
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          New Order
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* Two-column layout */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1fr 380px" },
            gap: 3,
          }}
        >
          {/* Left: Menu with Tabs */}
          <Paper elevation={2} sx={{ p: 0, overflow: "hidden" }}>
            {/* Tabs */}
            <Tabs
              value={activeTab}
              onChange={(e, newValue) => setActiveTab(newValue)}
              variant="fullWidth"
              sx={{ borderBottom: 1, borderColor: "divider" }}
            >
              <Tab
                icon={<RestaurantIcon />}
                label={`Products (${products.length})`}
                iconPosition="start"
              />
              <Tab
                icon={<SpaIcon />}
                label={`Services (${services.length})`}
                iconPosition="start"
              />
            </Tabs>

            {/* Tab Content */}
            <Box sx={{ p: 2 }}>
              {activeTab === 0 && (
                <ProductMenu
                  products={products}
                  stockData={stockData}
                  onAddItem={handleAddProduct}
                  cartItems={cartItems
                    .filter((item) => item.type === "product")
                    .map((item) => ({ product: item.item, quantity: item.quantity }))}
                />
              )}
              {activeTab === 1 && (
                <ServiceMenu
                  services={services}
                  onAddItem={handleAddService}
                  cartItems={cartItems}
                />
              )}
            </Box>
          </Paper>

          {/* Right: Cart */}
          <Paper
            elevation={3}
            sx={{
              p: 2,
              position: { md: "sticky" },
              top: { md: 16 },
              alignSelf: "start",
              maxHeight: { md: "calc(100vh - 120px)" },
              overflow: "auto",
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1} mb={2}>
              <ShoppingCartIcon color="primary" />
              <Typography variant="h6" fontWeight="bold">
                Order Summary
              </Typography>
            </Stack>

            {cartItems.length === 0 ? (
              <Typography color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
                Your cart is empty
              </Typography>
            ) : (
              <>
                {/* Cart items */}
                {cartItems.map((cartItem) => (
                  <Box
                    key={`${cartItem.type}-${cartItem.item.id}`}
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      py: 1.5,
                      borderBottom: "1px solid",
                      borderColor: "divider",
                    }}
                  >
                    {/* Item info */}
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Stack direction="row" alignItems="center" spacing={0.5}>
                        {cartItem.type === "product" ? (
                          <RestaurantIcon sx={{ fontSize: 16, color: "text.secondary" }} />
                        ) : (
                          <SpaIcon sx={{ fontSize: 16, color: "secondary.main" }} />
                        )}
                        <Typography fontWeight="medium" noWrap>
                          {cartItem.item.name}
                          {cartItem.item.isFee && " (Fee)"}
                        </Typography>
                      </Stack>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Typography variant="body2" color="text.secondary">
                          EUR {cartItem.item.basePrice?.toFixed(2)} each
                        </Typography>
                        {/* Show duration for services */}
                        {cartItem.type === "service" && cartItem.item.durationMinutes > 0 && (
                          <Stack direction="row" alignItems="center" spacing={0.25}>
                            <AccessTimeIcon sx={{ fontSize: 12, color: "text.secondary" }} />
                            <Typography variant="body2" color="text.secondary">
                              {formatDuration(cartItem.item.durationMinutes)}
                            </Typography>
                          </Stack>
                        )}
                      </Stack>
                    </Box>

                    {/* Quantity controls */}
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      <IconButton
                        size="small"
                        onClick={() =>
                          handleUpdateQuantity(cartItem.type, cartItem.item.id, -1)
                        }
                      >
                        <RemoveIcon fontSize="small" />
                      </IconButton>
                      <Typography
                        sx={{
                          minWidth: 28,
                          textAlign: "center",
                          fontWeight: "bold",
                        }}
                      >
                        {cartItem.quantity}
                      </Typography>
                      <IconButton
                        size="small"
                        onClick={() =>
                          handleUpdateQuantity(cartItem.type, cartItem.item.id, 1)
                        }
                        disabled={
                          cartItem.type === "product" &&
                          cartItem.quantity >= getAvailableStock(cartItem.item.id)
                        }
                      >
                        <AddIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() =>
                          handleRemoveItem(cartItem.type, cartItem.item.id)
                        }
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Stack>

                    {/* Line total */}
                    <Typography
                      fontWeight="bold"
                      sx={{ ml: 1, minWidth: 60, textAlign: "right" }}
                    >
                      EUR {(cartItem.item.basePrice * cartItem.quantity).toFixed(2)}
                    </Typography>
                  </Box>
                ))}

                {/* Totals */}
                <Divider sx={{ my: 2 }} />
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    mb: 2,
                  }}
                >
                  <Typography variant="h6" fontWeight="bold">
                    Subtotal
                  </Typography>
                  <Typography variant="h6" fontWeight="bold">
                    EUR {totals.subtotal.toFixed(2)}
                  </Typography>
                </Box>

                {/* Create Order button */}
                <Button
                  variant="contained"
                  fullWidth
                  size="large"
                  onClick={handleCreateOrder}
                  disabled={submitting || cartItems.length === 0}
                >
                  {submitting ? (
                    <CircularProgress size={24} color="inherit" />
                  ) : (
                    "Create Order & Pay"
                  )}
                </Button>
              </>
            )}
          </Paper>
        </Box>
      </Box>
    </EmployeeLayout>
  );
}
