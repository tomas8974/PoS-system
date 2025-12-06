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
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SearchIcon from "@mui/icons-material/Search";
import ArrowLeftIcon from "@mui/icons-material/ArrowLeft";
import ArrowRightIcon from "@mui/icons-material/ArrowRight";
import { useLocation, useNavigate } from "react-router-dom";
import { useState, useMemo } from "react";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu";

export default function Payment() {
  const navigate = useNavigate();
  const location = useLocation();
  const orderedServices = location.state?.orderedServices || [];
  const [searchTerm, setSearchTerm] = useState("");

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

  const totalCost = useMemo(() => {
    return orderedServices.reduce(
      (sum, service) => sum + service.price * qtyMap[service.id],
      0
    );
  }, [orderedServices, qtyMap]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      navigate("/user/search", { state: { query: searchTerm } });
    }
  };

  const handlePay = () => {
    alert("Payment submitted!");
    navigate("/user/home");
  };

  const paymentTypes = ["Card", "Cash", "Gift Card"];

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
            <IconButton>
              <ShoppingCartIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <Divider />

      {/* Two-Pane Layout */}
      <Box sx={{ display: "flex",  gap: 6, px: 12, py: 6 }}>
        {/* Left Pane - Shopping Cart */}
        <Box sx={{ flex: 7, display: "flex", flexDirection: "column" }}>
          <Typography variant="h5" sx={{ fontWeight: "bold", mb: 3 }}>
            Shopping Cart
          </Typography>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "3fr 1fr 1fr",
              fontWeight: "bold",
              mb: 1,
            }}
          >
            <Typography>Service</Typography>
            <Typography>QTY</Typography>
            <Typography>Price</Typography>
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
                  gridTemplateColumns: "3fr 1fr 1fr",
                  alignItems: "center",
                  gap: 2,
                  mb: 2,
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <Box
                    sx={{
                      width: 80,
                      height: 80,
                      backgroundColor: "#e0e0e0",
                      borderRadius: 2,
                    }}
                  />
                  <Box>
                    <Typography sx={{ fontWeight: "bold" }}>
                      {service.name}
                    </Typography>
                    <Typography variant="body2" sx={{ color: "text.secondary" }}>
                      {service.description}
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
                  <IconButton onClick={() => handleQtyChange(service.id, -1)}>
                    <ArrowLeftIcon />
                  </IconButton>
                  <Typography>{qtyMap[service.id]}</Typography>
                  <IconButton onClick={() => handleQtyChange(service.id, 1)}>
                    <ArrowRightIcon />
                  </IconButton>
                </Box>

                <Typography sx={{ fontWeight: "bold" }}>
                  ${(service.price * qtyMap[service.id]).toFixed(2)}
                </Typography>
              </Box>
            ))}
          </Box>

          {/* Total Price */}
          <Divider sx={{ my: 2 }} />
          <Typography
            variant="h6"
            sx={{ fontWeight: "bold", textAlign: "right", pr: 4 }}
          >
            Total: ${totalCost.toFixed(2)}
          </Typography>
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

        {/* Right Pane - Payment Info */}
        <Box sx={{ flex: 3 }}>
          <Box sx={{ backgroundColor: "#e9e8e8ff", borderRadius: 3, p: 3 }}>
            <Typography
              variant="h6"
              sx={{ fontWeight: "bold", mb: 2, textAlign: "center" }}
            >
              Payment Info
            </Typography>

            {/* Payment Type Buttons */}
            <Box sx={{ display: "flex", justifyContent: "center", mb: 2, gap: 1 }}>
              {["Card", "Cash", "Gift Card"].map((type) => (
                <Button
                  key={type}
                  variant={selectedPayment === type ? "contained" : "outlined"}
                  sx={{
                    textTransform: "none",
                    width: 100, // fixed button size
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
                <TextField fullWidth size="small" />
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

            {selectedPayment === "Cash" && (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <Typography>Cash Payment Details</Typography>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Enter amount to be paid"
                />
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Customer notes (optional)"
                />
              </Box>
            )}

            {selectedPayment === "Gift Card" && (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <Typography>Gift Card Code</Typography>
                <TextField fullWidth size="small" />
                <Typography>Recipient Name</Typography>
                <TextField fullWidth size="small" />
                <Typography>Message (optional)</Typography>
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
              Pay
            </Button>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
