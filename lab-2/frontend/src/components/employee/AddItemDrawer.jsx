import { useState, useEffect } from "react";
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  Tabs,
  Tab,
  CircularProgress,
  Alert,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import RestaurantIcon from "@mui/icons-material/Restaurant";
import SpaIcon from "@mui/icons-material/Spa";
import ProductMenu from "./ProductMenu";
import ServiceMenu from "./ServiceMenu";
import { fetchProducts, fetchServices } from "../../api/catalogApi";
import { fetchStockByMerchant } from "../../api/inventoryApi";
import { formatApiError } from "../../utils/errorUtils";
import { useAuth } from "../../context/AuthContext";

/**
 * AddItemDrawer - Drawer component for adding products/services to an existing order
 *
 * Props:
 * - open: boolean - whether drawer is open
 * - onClose: () => void - callback when drawer should close
 * - onAddItem: (itemData) => Promise<void> - callback when item is added
 *   itemData: { productId?, serviceId?, quantity, employeeId? }
 * - existingItems: array - current order items to show in-cart indicators
 */
export default function AddItemDrawer({
  open,
  onClose,
  onAddItem,
  existingItems = [],
}) {
  const { user } = useAuth();
  const merchantId = user?.merchantId;

  // Data state
  const [products, setProducts] = useState([]);
  const [services, setServices] = useState([]);
  const [stockData, setStockData] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Tab state: 0 = Products, 1 = Services
  const [activeTab, setActiveTab] = useState(0);

  // Adding state
  const [adding, setAdding] = useState(false);

  // Load products, services, and stock data when drawer opens
  useEffect(() => {
    if (!open || !merchantId) return;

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
  }, [open, merchantId]);

  // Convert existing items to cart format for ProductMenu/ServiceMenu
  const cartItems = existingItems.map((item) => {
    if (item.productId) {
      return {
        type: "product",
        product: { id: item.productId },
        item: { id: item.productId },
        quantity: item.quantity || 1,
      };
    } else if (item.serviceId) {
      return {
        type: "service",
        item: { id: item.serviceId },
        quantity: item.quantity || 1,
      };
    }
    return null;
  }).filter(Boolean);

  // Handle adding a product
  const handleAddProduct = async (product) => {
    if (adding) return;
    try {
      setAdding(true);
      setError(null);
      await onAddItem({
        productId: product.id,
        quantity: 1,
      });
    } catch (err) {
      setError(formatApiError(err, "Failed to add item"));
    } finally {
      setAdding(false);
    }
  };

  // Handle adding a service
  const handleAddService = async (service) => {
    if (adding) return;
    try {
      setAdding(true);
      setError(null);
      await onAddItem({
        serviceId: service.id,
        employeeId: user?.id, // Assign to current employee
        quantity: 1,
      });
    } catch (err) {
      setError(formatApiError(err, "Failed to add item"));
    } finally {
      setAdding(false);
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: { width: { xs: "100%", sm: 500 } },
      }}
    >
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          p: 2,
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        <Typography variant="h6" fontWeight="bold">
          Add Item to Order
        </Typography>
        <IconButton onClick={onClose} disabled={adding}>
          <CloseIcon />
        </IconButton>
      </Box>

      {/* Error */}
      {error && (
        <Alert severity="error" sx={{ m: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
        <Tabs
          value={activeTab}
          onChange={(e, newValue) => setActiveTab(newValue)}
          variant="fullWidth"
        >
          <Tab
            icon={<RestaurantIcon />}
            iconPosition="start"
            label="Products"
          />
          <Tab
            icon={<SpaIcon />}
            iconPosition="start"
            label="Services"
          />
        </Tabs>
      </Box>

      {/* Content */}
      <Box sx={{ flex: 1, overflow: "auto", position: "relative" }}>
        {loading ? (
          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              height: 200,
            }}
          >
            <CircularProgress />
          </Box>
        ) : (
          <>
            {/* Products Tab */}
            {activeTab === 0 && (
              <ProductMenu
                products={products}
                stockData={stockData}
                onAddItem={handleAddProduct}
                cartItems={cartItems}
              />
            )}

            {/* Services Tab */}
            {activeTab === 1 && (
              <ServiceMenu
                services={services}
                onAddItem={handleAddService}
                cartItems={cartItems}
              />
            )}
          </>
        )}

        {/* Adding overlay */}
        {adding && (
          <Box
            sx={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              bgcolor: "rgba(255,255,255,0.7)",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              zIndex: 10,
            }}
          >
            <CircularProgress />
          </Box>
        )}
      </Box>
    </Drawer>
  );
}
