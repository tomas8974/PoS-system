import React, { useState } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Avatar,
  Button,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  Paper,
  IconButton,
  TextField,
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import { useNavigate } from "react-router-dom";

export default function CatalogueManagement() {
  const navigate = useNavigate();

  const [productSearch, setProductSearch] = useState("");
  const [serviceSearch, setServiceSearch] = useState("");

  const navItems = [
    { label: "Employee", path: "/admin/employee-management" },
    { label: "Business", path: "/admin/business-management" },
    { label: "Order", path: "/admin/order-management" },
    { label: "Catalogue", path: "/admin/catalogue-management" },
  ];

  // ---------- PRODUCT DATA ----------
  const baseProducts = [
    {
      id: "prod-001",
      name: "Hair Gel",
      sku: "GEL-STR-001",
      description: "Strong hold hair gel with matte finish.",
      price: "$12.99",
      variations: 2,
    },
    {
      id: "prod-002",
      name: "Shampoo",
      sku: "SHP-ORG-002",
      description: "Organic shampoo for daily use.",
      price: "$9.99",
      variations: 3,
    },
    {
      id: "prod-003",
      name: "Conditioner",
      sku: "CON-HYD-003",
      description: "Hydrating conditioner for all hair types.",
      price: "$10.49",
      variations: 1,
    },
  ];

  // Add 17 test items
  const testProducts = Array.from({ length: 17 }, (_, i) => ({
    id: `prod-${(i + 4).toString().padStart(3, "0")}`,
    name: `Test Product ${i + 4}`,
    sku: `TST-${Math.random().toString(36).substring(2, 5).toUpperCase()}-${i + 4}`,
    description: `Sample description for product ${i + 4}.`,
    price: `$${(8 + i * 0.75).toFixed(2)}`,
    variations: (i % 4) + 1,
  }));

  const productData = [...baseProducts, ...testProducts];

  // ---------- SERVICE DATA ----------
  const baseServices = [
    {
      id: "serv-001",
      name: "Haircut",
      description: "Professional haircut with styling.",
      duration: 45,
      price: "$25.00",
    },
    {
      id: "serv-002",
      name: "Hair Coloring",
      description: "Full hair coloring service with consultation.",
      duration: 90,
      price: "$60.00",
    },
    {
      id: "serv-003",
      name: "Beard Trim",
      description: "Quick beard trim and shaping.",
      duration: 20,
      price: "$15.00",
    },
  ];

  // Add 12 test items
  const testServices = Array.from({ length: 12 }, (_, i) => ({
    id: `serv-${(i + 4).toString().padStart(3, "0")}`,
    name: `Test Service ${i + 4}`,
    description: `Sample description for service ${i + 4}.`,
    duration: 20 + i * 5,
    price: `$${(20 + i * 2.5).toFixed(2)}`,
  }));

  const serviceData = [...baseServices, ...testServices];

  // ---------- SEARCH FILTERS ----------
  const filteredProducts = productData.filter(
    (item) =>
      item.id.toLowerCase().includes(productSearch.toLowerCase()) ||
      item.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      item.sku.toLowerCase().includes(productSearch.toLowerCase()) ||
      item.description.toLowerCase().includes(productSearch.toLowerCase())
  );

  const filteredServices = serviceData.filter(
    (item) =>
      item.id.toLowerCase().includes(serviceSearch.toLowerCase()) ||
      item.name.toLowerCase().includes(serviceSearch.toLowerCase()) ||
      item.description.toLowerCase().includes(serviceSearch.toLowerCase())
  );

  return (
    <Box sx={{ flexGrow: 1, bgcolor: "#fafafa", minHeight: "100vh" }}>
      {/* Top App Bar */}
      <AppBar
        position="static"
        color="default"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: "divider", px: 10 }}
      >
        <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
          {/* Logo */}
          <Typography
            variant="h6"
            sx={{ fontWeight: "bold", cursor: "pointer" }}
            onClick={() => navigate("/")}
          >
            LOGO
          </Typography>

          {/* Navigation */}
          <Box sx={{ display: "flex", gap: 4 }}>
            {navItems.map((item) => (
              <Typography
                key={item.label}
                variant="body1"
                sx={{
                  cursor: "pointer",
                  "&:hover": { color: "primary.main" },
                  fontWeight: 500,
                  textDecoration:
                    window.location.pathname === item.path
                      ? "underline"
                      : "none",
                }}
                onClick={() => navigate(item.path)}
              >
                {item.label}
              </Typography>
            ))}
          </Box>

          {/* Profile */}
          <Avatar />
        </Toolbar>
      </AppBar>

      {/* Content */}
      <Box sx={{ px: 10, mt: 6 }}>
        {/* ---------- PRODUCTS TABLE ---------- */}
        <Box sx={{ mb: 6 }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 3,
            }}
          >
            <Typography variant="h5" sx={{ fontWeight: "bold" }}>
              Products
            </Typography>
            <Button
              variant="contained"
              sx={{
                backgroundColor: "#424242",
                "&:hover": { backgroundColor: "#333333" },
                textTransform: "none",
                fontWeight: 600,
              }}
            >
              Add Product
            </Button>
          </Box>

          <TextField
            fullWidth
            placeholder="Search by ID, name, SKU, or description"
            value={productSearch}
            onChange={(e) => setProductSearch(e.target.value)}
            sx={{ mb: 2 }}
            size="medium"
          />

          <TableContainer
            component={Paper}
            sx={{
              borderRadius: 2,
              boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
              maxHeight: 400,
              overflowY: "auto",
            }}
          >
            <Table stickyHeader>
              <TableHead>
                <TableRow sx={{ bgcolor: "#f5f5f5" }}>
                  {[
                    "Product ID",
                    "Product Name",
                    "SKU",
                    "Description",
                    "Base Price",
                    "Variations",
                    "Actions",
                  ].map((head) => (
                    <TableCell
                      key={head}
                      sx={{ fontWeight: "bold", color: "text.primary" }}
                    >
                      {head}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredProducts.map((prod) => (
                  <TableRow key={prod.id} hover>
                    <TableCell>{prod.id}</TableCell>
                    <TableCell>{prod.name}</TableCell>
                    <TableCell>{prod.sku}</TableCell>
                    <TableCell>{prod.description}</TableCell>
                    <TableCell>{prod.price}</TableCell>
                    <TableCell>
                      <Box
                        component="span"
                        sx={{
                          backgroundColor: "#e3f2fd",
                          color: "#1565c0",
                          borderRadius: "8px",
                          px: 2,
                          py: 0.5,
                          fontWeight: 600,
                        }}
                      >
                        {prod.variations}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: "flex", gap: 1 }}>
                        <IconButton sx={{ color: "#1976d2" }}>
                          <VisibilityIcon />
                        </IconButton>
                        <IconButton sx={{ color: "#424242" }}>
                          <EditIcon />
                        </IconButton>
                        <IconButton sx={{ color: "#2e7d32" }}>
                          <AddCircleIcon />
                        </IconButton>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        {/* ---------- SERVICES TABLE ---------- */}
        <Box>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 3,
            }}
          >
            <Typography variant="h5" sx={{ fontWeight: "bold" }}>
              Services
            </Typography>
            <Button
              variant="contained"
              sx={{
                backgroundColor: "#424242",
                "&:hover": { backgroundColor: "#333333" },
                textTransform: "none",
                fontWeight: 600,
              }}
            >
              Add Service
            </Button>
          </Box>

          <TextField
            fullWidth
            placeholder="Search by ID, name, or description"
            value={serviceSearch}
            onChange={(e) => setServiceSearch(e.target.value)}
            sx={{ mb: 2 }}
            size="medium"
          />

          <TableContainer
            component={Paper}
            sx={{
              borderRadius: 2,
              boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
              maxHeight: 400,
              overflowY: "auto",
            }}
          >
            <Table stickyHeader>
              <TableHead>
                <TableRow sx={{ bgcolor: "#f5f5f5" }}>
                  {[
                    "Service ID",
                    "Service Name",
                    "Description",
                    "Duration (min)",
                    "Base Price",
                    "Actions",
                  ].map((head) => (
                    <TableCell
                      key={head}
                      sx={{ fontWeight: "bold", color: "text.primary" }}
                    >
                      {head}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredServices.map((serv) => (
                  <TableRow key={serv.id} hover>
                    <TableCell>{serv.id}</TableCell>
                    <TableCell>{serv.name}</TableCell>
                    <TableCell>{serv.description}</TableCell>
                    <TableCell>{serv.duration}</TableCell>
                    <TableCell>{serv.price}</TableCell>
                    <TableCell>
                      <Box sx={{ display: "flex", gap: 1 }}>
                        <IconButton sx={{ color: "#1976d2" }}>
                          <VisibilityIcon />
                        </IconButton>
                        <IconButton sx={{ color: "#424242" }}>
                          <EditIcon />
                        </IconButton>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>
      </Box>
    </Box>
  );
}
