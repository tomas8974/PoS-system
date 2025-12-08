import { useState, useMemo } from "react";
import {
  Typography,
  Box,
  Button,
  Stack,
  TextField,
  Card,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import EmployeeLayout from "../../components/layout/EmployeeLayout";

export default function OrderHistory() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("All");
  const navigate = useNavigate();

  // Dummy order data
  const orders = [
    {
      id: 123,
      date: "Oct 26, 2025",
      customer: "Jane Doe",
      total: 381.46,
      category: "Color Services",
    },
    {
      id: 124,
      date: "Oct 28, 2025",
      customer: "Sarah Parker",
      total: 125.0,
      category: "Hair Services",
    },
    {
      id: 125,
      date: "Nov 2, 2025",
      customer: "Amanda Liu",
      total: 220.5,
      category: "Nail Services",
    },
    {
      id: 126,
      date: "Nov 3, 2025",
      customer: "Tom Davis",
      total: 90.0,
      category: "Retail Products",
    },
    {
      id: 127,
      date: "Nov 5, 2025",
      customer: "Lena Gray",
      total: 410.0,
      category: "Color Services",
    },
    {
      id: 128,
      date: "Nov 6, 2025",
      customer: "Olivia Cruz",
      total: 310.75,
      category: "Hair Services",
    },
  ];

  // Filter + search logic
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesFilter =
        selectedFilter === "All" || order.category === selectedFilter;
      const matchesSearch =
        order.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.id.toString().includes(searchQuery);
      return matchesFilter && matchesSearch;
    });
  }, [orders, selectedFilter, searchQuery]);

  const filters = [
    "All",
    "Hair Services",
    "Color Services",
    "Nail Services",
    "Retail Products",
  ];

  return (
    <EmployeeLayout>
      {/* Page Header */}
      <Box sx={{ px: 6 , ml:12}}>
          <Typography variant="h5" sx={{ fontWeight: "bold", mb: 0.5 }}>
            Order history
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Search and view past orders
          </Typography>

          {/* Search + Filters */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 2,
              mb: 3,
              flexWrap: "wrap",
            }}
          >
            <TextField
              variant="outlined"
              size="small"
              placeholder="Search by name or order #"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              sx={{ width: 250 }}
            />

            <Stack direction="row" spacing={1}>
              {filters.map((filter) => (
                <Button
                  key={filter}
                  variant={selectedFilter === filter ? "contained" : "outlined"}
                  sx={{
                    color:
                      selectedFilter === filter ? "white" : "black",
                    bgcolor:
                      selectedFilter === filter ? "#2196f3" : "transparent",
                    borderColor:
                      selectedFilter === filter ? "#2196f3" : "gray",
                    "&:hover": {
                      bgcolor:
                        selectedFilter === filter ? "#1976d2" : "#f0f0f0",
                    },
                  }}
                  onClick={() => setSelectedFilter(filter)}
                >
                  {filter}
                </Button>
              ))}
            </Stack>
          </Box>

          {/* Order List */}
          <Stack spacing={2} sx={{ mb: 6 }}>
            {filteredOrders.map((order) => (
              <Card
                key={order.id}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  p: 2,
                  borderRadius: 3,
                  boxShadow: "0 2px 6px rgba(0,0,0,0.1)",
                }}
              >
                {/* Image placeholder */}
                <Box
                  sx={{
                    width: 80,
                    height: 80,
                    bgcolor: "#e0e0e0",
                    borderRadius: 2,
                    mr: 2,
                  }}
                />

                {/* Order details */}
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="h6" sx={{ fontWeight: "bold" }}>
                    Order #{order.id} | {order.date}
                  </Typography>

                  <Typography variant="body2" sx={{ color: "gray" }}>
                    <strong>Customer:</strong> {order.customer}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "gray" }}>
                    <strong>Total:</strong> ${order.total.toFixed(2)}
                  </Typography>

                  <Box sx={{ mt: 1 }}>
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() =>
                        navigate("/employee/order-management", {
                          state: { order },
                        })
                      }
                    >
                      View Receipt
                    </Button>
                  </Box>
                </Box>
              </Card>
            ))}
          </Stack>
        </Box>
    </EmployeeLayout>
  );
}
