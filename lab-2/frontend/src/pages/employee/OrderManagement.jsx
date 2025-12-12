import { useLocation, useNavigate } from "react-router-dom";
import {
  Typography,
  Box,
  Button,
  Paper,
} from "@mui/material";
import EmployeeLayout from "../../components/layout/EmployeeLayout";

export default function OrderManagement() {
  const navigate = useNavigate();
  const location = useLocation();

  // Example order data - Simple 10 EUR product for testing payment
  const defaultOrder = {
    id: 123,
    client: "Test Customer",
    stylist: "Test Employee",
    items: [
      {
        name: "Trending1",
        qty: 1,
        price: 10.0,
        note: "10 EUR product for testing",
      },
    ],
  };

const order = {
  ...defaultOrder,
  ...(location.state?.order || {}),
  items: location.state?.order?.items || defaultOrder.items,
};


  // Compute totals
  const subtotal = (order.items || []).reduce(
  (sum, item) => sum + (item.price || 0) * (item.qty || 0),
     0
  );

  const discount = 0;
  const taxRate = 0.08;
  const tax = subtotal * taxRate;
  const total = subtotal - discount + tax;

  return (
    <EmployeeLayout>
      {/* Digital Receipt Section */}
      <Box sx={{ px: 12, pl: 20 }}>
          <Typography variant="h5" sx={{ fontWeight: "bold", mb: 2 }}>
            Digital receipt
          </Typography>

          <Paper
            elevation={3}
            sx={{
              borderRadius: 4,
              p: 4,
              width: "60%",
              bgcolor: "#fafafa",
            }}
          >
            {/* Header */}
            <Typography variant="h6" sx={{ fontWeight: "bold", mb: 1 }}>
              Order #{order.id} - {order.client}
            </Typography>

            {/* Line Items */}
            <Box sx={{ mt: 2, mb: 2 }}>
              {order.items.map((item, i) => (
                <Box key={i} sx={{ mb: 2 }}>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "1rem",
                      color: "black",
                    }}
                  >
                    <Typography
                      sx={{ fontSize: "1rem", color: "text.primary" }}
                    >
                      {item.qty}x {item.name}
                    </Typography>
                    <Typography
                      sx={{ fontSize: "1rem", color: "text.primary" }}
                    >
                      ${item.price.toFixed(2)}
                    </Typography>
                  </Box>

                  <Typography variant="body2" color="text.secondary" sx={{ ml: 2 }}>
                    - Stylist: {order.stylist}
                  </Typography>

                  {item.note && (
                    <Typography variant="body2" color="text.secondary" sx={{ ml: 2 }}>
                      - Note: {item.note}
                    </Typography>
                  )}
                </Box>
              ))}
            </Box>

            {/* Totals */}
            <Box sx={{ mt: 3 }}>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "gray",
                  mb: 0.5,
                }}
              >
                <Typography>Subtotal:</Typography>
                <Typography>${subtotal.toFixed(2)}</Typography>
              </Box>

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "gray",
                  mb: 0.5,
                }}
              >
                <Typography>Discount:</Typography>
                <Typography>-${discount.toFixed(2)}</Typography>
              </Box>

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  color: "gray",
                  mb: 1,
                }}
              >
                <Typography>Tax (8%):</Typography>
                <Typography>${tax.toFixed(2)}</Typography>
              </Box>

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontWeight: "bold",
                  fontSize: "1.1rem",
                  mt: 1,
                }}
              >
                <Typography>Total:</Typography>
                <Typography>${total.toFixed(2)}</Typography>
              </Box>
            </Box>

            {/* Go to Payment button */}
            <Box sx={{ mt: 4 }}>
              <Button
                variant="contained"
                sx={{ 
                  bgcolor: "#b0b0b0",
                  color: "black",
                  "&:hover": { bgcolor: "#9e9e9e" },
                }}
                onClick={() => navigate("/employee/payment", { state: { order } })}
              >
                Go to Payment
              </Button>
            </Box>
          </Paper>
        </Box>
    </EmployeeLayout>
  );
}
