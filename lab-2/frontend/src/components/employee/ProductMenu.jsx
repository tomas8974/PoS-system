import { useMemo, useState } from "react";
import {
  Box,
  Typography,
  Button,
  Chip,
  Stack,
  IconButton,
  Collapse,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import AddIcon from "@mui/icons-material/Add";

/**
 * Groups products by their parent.
 * Returns array of { parent, children } objects.
 */
function groupProductsByParent(products) {
  // Find parent products (those with no parentId)
  const parents = products.filter((p) => !p.parentId);

  // For each parent, find its children
  return parents.map((parent) => ({
    parent,
    children: products.filter((p) => p.parentId === parent.id),
  }));
}

/**
 * Returns stock color based on quantity.
 */
function getStockColor(quantity) {
  if (quantity <= 0) return "error";
  if (quantity < 5) return "error";
  if (quantity < 10) return "warning";
  return "success";
}

/**
 * Single product row (used for both parents and variants)
 */
function ProductRow({ product, stockData, onAddItem, cartItems, isVariant = false }) {
  const getCartQuantity = (productId) => {
    const item = cartItems.find((item) => item.product.id === productId);
    return item ? item.quantity : 0;
  };

  const getAvailableStock = (productId) => {
    const stock = stockData[productId];
    if (!stock) return 0;
    return (stock.quantityOnHand || 0) - (stock.reservedQuantity || 0);
  };

  const canAddProduct = (productId) => {
    const stock = stockData[productId];
    if (!stock) return false;
    const inCart = getCartQuantity(productId);
    const available = getAvailableStock(productId);
    return available - inCart > 0;
  };

  const availableStock = getAvailableStock(product.id);
  const isOutOfStock = availableStock <= 0;
  const canAdd = canAddProduct(product.id);

  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        py: 1.5,
        px: 2,
        pl: isVariant ? 5 : 2,
        opacity: isOutOfStock ? 0.6 : 1,
        bgcolor: isVariant ? "grey.50" : "transparent",
        borderBottom: "1px solid",
        borderColor: "divider",
      }}
    >
      {/* Product info */}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography fontWeight={isVariant ? "normal" : "bold"} noWrap>
          {isVariant && "└─ "}{product.name}
        </Typography>
      </Box>

      {/* Price */}
      <Typography
        variant="body2"
        fontWeight="bold"
        color="primary"
        sx={{ minWidth: 65, textAlign: "right", mr: 1 }}
      >
        EUR {product.basePrice?.toFixed(2) || "0.00"}
      </Typography>

      {/* Stock chip */}
      <Box sx={{ minWidth: 90, mr: 1 }}>
        {isOutOfStock ? (
          <Chip label="Out of Stock" size="small" color="error" />
        ) : (
          <Chip
            label={`Stock: ${availableStock}`}
            size="small"
            color={getStockColor(availableStock)}
            variant="outlined"
          />
        )}
      </Box>

      {/* Add button */}
      <Button
        variant={isVariant ? "outlined" : "contained"}
        size="small"
        startIcon={<AddIcon />}
        disabled={!canAdd}
        onClick={(e) => {
          e.stopPropagation();
          onAddItem(product);
        }}
        sx={{ minWidth: 80 }}
      >
        Add
      </Button>
    </Box>
  );
}

/**
 * ProductMenu - Product list with expandable variants
 *
 * Parents are orderable (default option), can expand to see variants.
 */
export default function ProductMenu({
  products = [],
  stockData = {},
  onAddItem,
  cartItems = [],
}) {
  // Track which items are expanded
  const [expanded, setExpanded] = useState({});

  // Group products by parent
  const groupedProducts = useMemo(
    () => groupProductsByParent(products),
    [products]
  );

  const toggleExpand = (parentId) => {
    setExpanded((prev) => ({
      ...prev,
      [parentId]: !prev[parentId],
    }));
  };

  if (groupedProducts.length === 0) {
    return (
      <Typography color="text.secondary" sx={{ p: 2 }}>
        No products available
      </Typography>
    );
  }

  return (
    <Box>
      {groupedProducts.map(({ parent, children }) => {
        const hasVariants = children.length > 0;
        const isExpanded = expanded[parent.id] || false;

        return (
          <Box key={parent.id} sx={{ borderBottom: "2px solid", borderColor: "divider" }}>
            {/* Parent row */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                cursor: hasVariants ? "pointer" : "default",
              }}
              onClick={() => hasVariants && toggleExpand(parent.id)}
            >
              {/* Expand icon */}
              {hasVariants ? (
                <IconButton size="small" sx={{ ml: 1 }}>
                  {isExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                </IconButton>
              ) : (
                <Box sx={{ width: 40 }} /> // Spacer when no variants
              )}

              {/* Parent product row */}
              <Box sx={{ flex: 1 }}>
                <ProductRow
                  product={parent}
                  stockData={stockData}
                  onAddItem={onAddItem}
                  cartItems={cartItems}
                  isVariant={false}
                />
              </Box>
            </Box>

            {/* Variants (collapsible) */}
            {hasVariants && (
              <Collapse in={isExpanded}>
                {children.map((variant) => (
                  <ProductRow
                    key={variant.id}
                    product={variant}
                    stockData={stockData}
                    onAddItem={onAddItem}
                    cartItems={cartItems}
                    isVariant={true}
                  />
                ))}
              </Collapse>
            )}
          </Box>
        );
      })}
    </Box>
  );
}
