import { useMemo } from "react";
import {
  Box,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Button,
  Chip,
  Stack,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import AddIcon from "@mui/icons-material/Add";

/**
 * Groups products by their parent category.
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
 * ProductMenu - Accordion-style product menu with stock display
 *
 * @param {Object[]} products - All products from API (includes hierarchy info)
 * @param {Object} stockData - Stock levels keyed by productId
 * @param {Function} onAddItem - Callback when item added to cart
 * @param {Object[]} cartItems - Current cart for quantity validation
 */
export default function ProductMenu({
  products = [],
  stockData = {},
  onAddItem,
  cartItems = [],
}) {
  // Group products by parent category
  const groupedProducts = useMemo(
    () => groupProductsByParent(products),
    [products]
  );

  // Get current quantity in cart for a product
  const getCartQuantity = (productId) => {
    const item = cartItems.find((item) => item.product.id === productId);
    return item ? item.quantity : 0;
  };

  // Check if product can be added (has available stock)
  const canAddProduct = (productId) => {
    const stock = stockData[productId];
    if (!stock) return false;
    const inCart = getCartQuantity(productId);
    const available = (stock.quantityOnHand || 0) - (stock.reservedQuantity || 0);
    return available - inCart > 0;
  };

  // Get available stock for a product
  const getAvailableStock = (productId) => {
    const stock = stockData[productId];
    if (!stock) return 0;
    return (stock.quantityOnHand || 0) - (stock.reservedQuantity || 0);
  };

  return (
    <Box>
      {groupedProducts.length === 0 ? (
        <Typography color="text.secondary" sx={{ p: 2 }}>
          No products available
        </Typography>
      ) : (
        groupedProducts.map(({ parent, children }) => (
          <Accordion key={parent.id} defaultExpanded={false}>
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              sx={{ bgcolor: "grey.50" }}
            >
              <Typography fontWeight="bold">{parent.name}</Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ ml: 2 }}
              >
                ({children.length} items)
              </Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ p: 0 }}>
              {children.length === 0 ? (
                <Typography color="text.secondary" sx={{ p: 2 }}>
                  No items in this category
                </Typography>
              ) : (
                children.map((product) => {
                  const availableStock = getAvailableStock(product.id);
                  const isOutOfStock = availableStock <= 0;
                  const canAdd = canAddProduct(product.id);

                  return (
                    <Box
                      key={product.id}
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        p: 2,
                        borderBottom: "1px solid",
                        borderColor: "divider",
                        opacity: isOutOfStock ? 0.6 : 1,
                        "&:last-child": { borderBottom: "none" },
                      }}
                    >
                      {/* Product info */}
                      <Box sx={{ flex: 1 }}>
                        <Typography fontWeight="medium">
                          {product.name}
                        </Typography>
                        <Stack direction="row" spacing={1} alignItems="center" mt={0.5}>
                          <Typography
                            variant="body2"
                            fontWeight="bold"
                            color="primary"
                          >
                            ${product.basePrice?.toFixed(2) || "0.00"}
                          </Typography>
                          {isOutOfStock ? (
                            <Chip
                              label="Out of Stock"
                              size="small"
                              color="error"
                            />
                          ) : (
                            <Chip
                              label={`Stock: ${availableStock}`}
                              size="small"
                              color={getStockColor(availableStock)}
                              variant="outlined"
                            />
                          )}
                        </Stack>
                      </Box>

                      {/* Add button */}
                      <Button
                        variant="contained"
                        size="small"
                        startIcon={<AddIcon />}
                        disabled={!canAdd}
                        onClick={() => onAddItem(product)}
                        sx={{ minWidth: 80 }}
                      >
                        Add
                      </Button>
                    </Box>
                  );
                })
              )}
            </AccordionDetails>
          </Accordion>
        ))
      )}
    </Box>
  );
}
