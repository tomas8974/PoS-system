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
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import DeleteIcon from "@mui/icons-material/Delete";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import EmployeeLayout from "../../components/layout/EmployeeLayout";
import ProductMenu from "../../components/employee/ProductMenu";
import { fetchProducts } from "../../api/catalogApi";
import { fetchStockByMerchant } from "../../api/inventoryApi";
import { createOrder } from "../../api/orderApi";
import { formatApiError } from "../../utils/errorUtils";

export default function NewOrder() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const merchantId = user?.merchantId;

  // Data state
  const [products, setProducts] = useState([]);
  const [stockData, setStockData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Cart state: [{ product, quantity }]
  const [cartItems, setCartItems] = useState([]);

  // Submission state
  const [submitting, setSubmitting] = useState(false);

  // Load products and stock data
  useEffect(() => {
    if (!merchantId) return;

    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [productsRes, stockRes] = await Promise.all([
          fetchProducts(merchantId),
          fetchStockByMerchant(merchantId),
        ]);

        setProducts(productsRes || []);

        // Convert stock array to map by productId
        const stockMap = {};
        (stockRes || []).forEach((item) => {
          stockMap[item.productId] = item;
        });
        setStockData(stockMap);
      } catch (err) {
        setError(formatApiError(err, "Failed to load products"));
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

  // Add item to cart
  const handleAddItem = (product) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        // Check if we can add more
        const available = getAvailableStock(product.id);
        if (existing.quantity >= available) {
          return prev; // Can't add more
        }
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  // Update item quantity
  const handleUpdateQuantity = (productId, delta) => {
    setCartItems((prev) => {
      return prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const newQty = item.quantity + delta;
          const available = getAvailableStock(productId);
          if (newQty <= 0) return null; // Mark for removal
          if (newQty > available) return item; // Can't exceed stock
          return { ...item, quantity: newQty };
        })
        .filter(Boolean); // Remove nulls
    });
  };

  // Remove item from cart
  const handleRemoveItem = (productId) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  // Calculate totals
  const totals = useMemo(() => {
    const subtotal = cartItems.reduce(
      (sum, item) => sum + (item.product.basePrice || 0) * item.quantity,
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
        items: cartItems.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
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
          {/* Left: Menu */}
          <Paper elevation={2} sx={{ p: 2 }}>
            <Typography variant="h6" fontWeight="bold" gutterBottom>
              Menu
            </Typography>
            <ProductMenu
              products={products}
              stockData={stockData}
              onAddItem={handleAddItem}
              cartItems={cartItems}
            />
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
                {cartItems.map((item) => (
                  <Box
                    key={item.product.id}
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
                      <Typography fontWeight="medium" noWrap>
                        {item.product.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        EUR {item.product.basePrice?.toFixed(2)} each
                      </Typography>
                    </Box>

                    {/* Quantity controls */}
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      <IconButton
                        size="small"
                        onClick={() => handleUpdateQuantity(item.product.id, -1)}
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
                        {item.quantity}
                      </Typography>
                      <IconButton
                        size="small"
                        onClick={() => handleUpdateQuantity(item.product.id, 1)}
                        disabled={
                          item.quantity >= getAvailableStock(item.product.id)
                        }
                      >
                        <AddIcon fontSize="small" />
                      </IconButton>
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleRemoveItem(item.product.id)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Stack>

                    {/* Line total */}
                    <Typography fontWeight="bold" sx={{ ml: 1, minWidth: 60, textAlign: "right" }}>
                      EUR {(item.product.basePrice * item.quantity).toFixed(2)}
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
