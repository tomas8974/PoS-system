import { useState } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  TextField,
  IconButton,
  Divider,
  Box,
  Container,
} from "@mui/material";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SearchIcon from "@mui/icons-material/Search";
import { useNavigate } from "react-router-dom";
import { AvatarWithMenu } from "../common/AvatarWithMenu";

export default function UserLayout({ children, onCartClick, cartItems = [] }) {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && searchTerm.trim()) {
      navigate("/user/search", { state: { query: searchTerm } });
    }
  };

  const handleCartClick = () => {
    if (onCartClick) {
      onCartClick();
    } else {
      navigate("/user/payment", { state: { orderedServices: cartItems } });
    }
  };

  return (
    <Box sx={{ flexGrow: 1, minHeight: "100vh", bgcolor: "#ffffff" }}>
      {/* Header / Navbar */}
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

          {/* Search Bar */}
          <Box sx={{ width: "40%", display: "flex", alignItems: "center" }}>
            <TextField
              fullWidth
              placeholder="Search..."
              size="small"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleKeyDown}
              InputProps={{
                startAdornment: (
                  <SearchIcon sx={{ mr: 1, color: "text.secondary" }} />
                ),
              }}
            />
          </Box>

          {/* Profile + Cart */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <AvatarWithMenu />
            <IconButton onClick={handleCartClick}>
              <ShoppingCartIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      <Divider />

      {/* Main Content */}
      <Container sx={{ mt: 4, px: 10 }}>{children}</Container>
    </Box>
  );
}
