import React, { useState } from "react";
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Snackbar,
  Alert,
  Chip,
  Divider,
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import DeleteIcon from "@mui/icons-material/Delete";
import { useNavigate } from "react-router-dom";
import { AvatarWithMenu } from "../../components/common/AvatarWithMenu.jsx";

export default function CatalogueManagement() {
  const navigate = useNavigate();

  const [productSearch, setProductSearch] = useState("");
  const [serviceSearch, setServiceSearch] = useState("");

  // Product modal states
  const [productViewOpen, setProductViewOpen] = useState(false);
  const [productEditOpen, setProductEditOpen] = useState(false);
  const [productAddOpen, setProductAddOpen] = useState(false);
  const [productDeleteOpen, setProductDeleteOpen] = useState(false);
  const [variationAddOpen, setVariationAddOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Service modal states
  const [serviceViewOpen, setServiceViewOpen] = useState(false);
  const [serviceEditOpen, setServiceEditOpen] = useState(false);
  const [serviceAddOpen, setServiceAddOpen] = useState(false);
  const [serviceDeleteOpen, setServiceDeleteOpen] = useState(false);
  const [selectedService, setSelectedService] = useState(null);

  // Snackbar
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Product form
  const [productForm, setProductForm] = useState({
    name: "",
    sku: "",
    description: "",
    price: "",
  });

  // Variation form
  const [variationForm, setVariationForm] = useState({
    name: "",
    priceModifier: "",
  });

  // Service form
  const [serviceForm, setServiceForm] = useState({
    name: "",
    description: "",
    duration: "",
    price: "",
  });

  const navItems = [
    { label: "Employee", path: "/admin/employee-management" },
    { label: "Business", path: "/admin/business-management" },
    { label: "Order", path: "/admin/order-management" },
    { label: "Catalogue", path: "/admin/catalogue-management" },
  ];

  // ---------- PRODUCT DATA ----------
  const [productData, setProductData] = useState([
    {
      id: "prod-001",
      name: "Hair Gel",
      sku: "GEL-STR-001",
      description: "Strong hold hair gel with matte finish.",
      price: "$12.99",
      variations: [{ name: "Small", priceModifier: "-$2" }, { name: "Large", priceModifier: "+$3" }],
    },
    {
      id: "prod-002",
      name: "Shampoo",
      sku: "SHP-ORG-002",
      description: "Organic shampoo for daily use.",
      price: "$9.99",
      variations: [{ name: "200ml" }, { name: "400ml", priceModifier: "+$4" }, { name: "1L", priceModifier: "+$10" }],
    },
    {
      id: "prod-003",
      name: "Conditioner",
      sku: "CON-HYD-003",
      description: "Hydrating conditioner for all hair types.",
      price: "$10.49",
      variations: [{ name: "Standard" }],
    },
    ...Array.from({ length: 17 }, (_, i) => ({
      id: `prod-${(i + 4).toString().padStart(3, "0")}`,
      name: `Test Product ${i + 4}`,
      sku: `TST-${Math.random().toString(36).substring(2, 5).toUpperCase()}-${i + 4}`,
      description: `Sample description for product ${i + 4}.`,
      price: `$${(8 + i * 0.75).toFixed(2)}`,
      variations: Array.from({ length: (i % 4) + 1 }, (_, j) => ({ name: `Variant ${j + 1}` })),
    })),
  ]);

  // ---------- SERVICE DATA ----------
  const [serviceData, setServiceData] = useState([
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
    ...Array.from({ length: 12 }, (_, i) => ({
      id: `serv-${(i + 4).toString().padStart(3, "0")}`,
      name: `Test Service ${i + 4}`,
      description: `Sample description for service ${i + 4}.`,
      duration: 20 + i * 5,
      price: `$${(20 + i * 2.5).toFixed(2)}`,
    })),
  ]);

  // ---------- PRODUCT HANDLERS ----------
  const handleProductView = (product) => {
    setSelectedProduct(product);
    setProductViewOpen(true);
  };

  const handleProductEdit = (product) => {
    setSelectedProduct(product);
    setProductForm({
      name: product.name,
      sku: product.sku,
      description: product.description,
      price: product.price.replace("$", ""),
    });
    setProductEditOpen(true);
  };

  const handleProductAdd = () => {
    setProductForm({ name: "", sku: "", description: "", price: "" });
    setProductAddOpen(true);
  };

  const handleProductDelete = (product) => {
    setSelectedProduct(product);
    setProductDeleteOpen(true);
  };

  const handleAddVariation = (product) => {
    setSelectedProduct(product);
    setVariationForm({ name: "", priceModifier: "" });
    setVariationAddOpen(true);
  };

  const handleProductFormChange = (e) => {
    const { name, value } = e.target;
    setProductForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleVariationFormChange = (e) => {
    const { name, value } = e.target;
    setVariationForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveProductAdd = () => {
    const newProduct = {
      id: `prod-${String(productData.length + 1).padStart(3, "0")}`,
      name: productForm.name,
      sku: productForm.sku,
      description: productForm.description,
      price: `$${productForm.price}`,
      variations: [],
    };
    setProductData((prev) => [newProduct, ...prev]);
    setProductAddOpen(false);
    setSnackbar({ open: true, message: "Product added successfully!", severity: "success" });
  };

  const handleSaveProductEdit = () => {
    setProductData((prev) =>
      prev.map((p) =>
        p.id === selectedProduct.id
          ? { ...p, name: productForm.name, sku: productForm.sku, description: productForm.description, price: `$${productForm.price}` }
          : p
      )
    );
    setProductEditOpen(false);
    setSnackbar({ open: true, message: "Product updated successfully!", severity: "success" });
  };

  const handleConfirmProductDelete = () => {
    setProductData((prev) => prev.filter((p) => p.id !== selectedProduct.id));
    setProductDeleteOpen(false);
    setSnackbar({ open: true, message: "Product deleted successfully!", severity: "success" });
  };

  const handleSaveVariation = () => {
    const newVariation = {
      name: variationForm.name,
      priceModifier: variationForm.priceModifier || undefined,
    };
    setProductData((prev) =>
      prev.map((p) =>
        p.id === selectedProduct.id
          ? { ...p, variations: [...p.variations, newVariation] }
          : p
      )
    );
    setVariationAddOpen(false);
    setSnackbar({ open: true, message: "Variation added successfully!", severity: "success" });
  };

  // ---------- SERVICE HANDLERS ----------
  const handleServiceView = (service) => {
    setSelectedService(service);
    setServiceViewOpen(true);
  };

  const handleServiceEdit = (service) => {
    setSelectedService(service);
    setServiceForm({
      name: service.name,
      description: service.description,
      duration: String(service.duration),
      price: service.price.replace("$", ""),
    });
    setServiceEditOpen(true);
  };

  const handleServiceAdd = () => {
    setServiceForm({ name: "", description: "", duration: "", price: "" });
    setServiceAddOpen(true);
  };

  const handleServiceDelete = (service) => {
    setSelectedService(service);
    setServiceDeleteOpen(true);
  };

  const handleServiceFormChange = (e) => {
    const { name, value } = e.target;
    setServiceForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveServiceAdd = () => {
    const newService = {
      id: `serv-${String(serviceData.length + 1).padStart(3, "0")}`,
      name: serviceForm.name,
      description: serviceForm.description,
      duration: parseInt(serviceForm.duration, 10),
      price: `$${serviceForm.price}`,
    };
    setServiceData((prev) => [newService, ...prev]);
    setServiceAddOpen(false);
    setSnackbar({ open: true, message: "Service added successfully!", severity: "success" });
  };

  const handleSaveServiceEdit = () => {
    setServiceData((prev) =>
      prev.map((s) =>
        s.id === selectedService.id
          ? { ...s, name: serviceForm.name, description: serviceForm.description, duration: parseInt(serviceForm.duration, 10), price: `$${serviceForm.price}` }
          : s
      )
    );
    setServiceEditOpen(false);
    setSnackbar({ open: true, message: "Service updated successfully!", severity: "success" });
  };

  const handleConfirmServiceDelete = () => {
    setServiceData((prev) => prev.filter((s) => s.id !== selectedService.id));
    setServiceDeleteOpen(false);
    setSnackbar({ open: true, message: "Service deleted successfully!", severity: "success" });
  };

  // ---------- FILTERS ----------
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
          <Typography
            variant="h6"
            sx={{ fontWeight: "bold", cursor: "pointer" }}
            onClick={() => navigate("/")}
          >
            LOGO
          </Typography>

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
                    window.location.pathname === item.path ? "underline" : "none",
                }}
                onClick={() => navigate(item.path)}
              >
                {item.label}
              </Typography>
            ))}
          </Box>

          <AvatarWithMenu/>
        </Toolbar>
      </AppBar>

      {/* Content */}
      <Box sx={{ px: 10, mt: 6 }}>
        {/* ---------- PRODUCTS TABLE ---------- */}
        <Box sx={{ mb: 6 }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: "bold" }}>
              Products
            </Typography>
            <Button
              variant="contained"
              onClick={handleProductAdd}
              sx={{ backgroundColor: "#424242", "&:hover": { backgroundColor: "#333333" }, textTransform: "none", fontWeight: 600 }}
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

          <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: "0 2px 6px rgba(0,0,0,0.08)", maxHeight: 400, overflowY: "auto" }}>
            <Table stickyHeader>
              <TableHead>
                <TableRow sx={{ bgcolor: "#f5f5f5" }}>
                  {["Product ID", "Product Name", "SKU", "Description", "Base Price", "Variations", "Actions"].map((head) => (
                    <TableCell key={head} sx={{ fontWeight: "bold", color: "text.primary" }}>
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
                      <Box component="span" sx={{ backgroundColor: "#e3f2fd", color: "#1565c0", borderRadius: "8px", px: 2, py: 0.5, fontWeight: 600 }}>
                        {prod.variations.length}
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: "flex", gap: 1 }}>
                        <IconButton sx={{ color: "#1976d2" }} onClick={() => handleProductView(prod)} title="View Details">
                          <VisibilityIcon />
                        </IconButton>
                        <IconButton sx={{ color: "#424242" }} onClick={() => handleProductEdit(prod)} title="Edit">
                          <EditIcon />
                        </IconButton>
                        <IconButton sx={{ color: "#2e7d32" }} onClick={() => handleAddVariation(prod)} title="Add Variation">
                          <AddCircleIcon />
                        </IconButton>
                        <IconButton sx={{ color: "#d32f2f" }} onClick={() => handleProductDelete(prod)} title="Delete">
                          <DeleteIcon />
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
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: "bold" }}>
              Services
            </Typography>
            <Button
              variant="contained"
              onClick={handleServiceAdd}
              sx={{ backgroundColor: "#424242", "&:hover": { backgroundColor: "#333333" }, textTransform: "none", fontWeight: 600 }}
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

          <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: "0 2px 6px rgba(0,0,0,0.08)", maxHeight: 400, overflowY: "auto" }}>
            <Table stickyHeader>
              <TableHead>
                <TableRow sx={{ bgcolor: "#f5f5f5" }}>
                  {["Service ID", "Service Name", "Description", "Duration (min)", "Base Price", "Actions"].map((head) => (
                    <TableCell key={head} sx={{ fontWeight: "bold", color: "text.primary" }}>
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
                        <IconButton sx={{ color: "#1976d2" }} onClick={() => handleServiceView(serv)} title="View Details">
                          <VisibilityIcon />
                        </IconButton>
                        <IconButton sx={{ color: "#424242" }} onClick={() => handleServiceEdit(serv)} title="Edit">
                          <EditIcon />
                        </IconButton>
                        <IconButton sx={{ color: "#d32f2f" }} onClick={() => handleServiceDelete(serv)} title="Delete">
                          <DeleteIcon />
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

      {/* ========== PRODUCT DIALOGS ========== */}

      {/* Product View Dialog */}
      <Dialog open={productViewOpen} onClose={() => setProductViewOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Product Details</DialogTitle>
        <DialogContent>
          {selectedProduct && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>ID:</strong> {selectedProduct.id}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Name:</strong> {selectedProduct.name}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>SKU:</strong> {selectedProduct.sku}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Description:</strong> {selectedProduct.description}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Base Price:</strong> {selectedProduct.price}</Typography>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle1" sx={{ fontWeight: "bold", mb: 1 }}>Variations ({selectedProduct.variations.length})</Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                {selectedProduct.variations.map((v, idx) => (
                  <Chip key={idx} label={`${v.name}${v.priceModifier ? ` (${v.priceModifier})` : ""}`} variant="outlined" />
                ))}
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProductViewOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Product Add Dialog */}
      <Dialog open={productAddOpen} onClose={() => setProductAddOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Product</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField label="Product Name" name="name" value={productForm.name} onChange={handleProductFormChange} fullWidth required />
            <TextField label="SKU" name="sku" value={productForm.sku} onChange={handleProductFormChange} fullWidth required />
            <TextField label="Description" name="description" value={productForm.description} onChange={handleProductFormChange} fullWidth multiline rows={2} />
            <TextField label="Base Price" name="price" value={productForm.price} onChange={handleProductFormChange} fullWidth required placeholder="e.g., 12.99" />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProductAddOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveProductAdd} variant="contained" disabled={!productForm.name || !productForm.sku || !productForm.price}>
            Add Product
          </Button>
        </DialogActions>
      </Dialog>

      {/* Product Edit Dialog */}
      <Dialog open={productEditOpen} onClose={() => setProductEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Product</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField label="Product Name" name="name" value={productForm.name} onChange={handleProductFormChange} fullWidth required />
            <TextField label="SKU" name="sku" value={productForm.sku} onChange={handleProductFormChange} fullWidth required />
            <TextField label="Description" name="description" value={productForm.description} onChange={handleProductFormChange} fullWidth multiline rows={2} />
            <TextField label="Base Price" name="price" value={productForm.price} onChange={handleProductFormChange} fullWidth required placeholder="e.g., 12.99" />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProductEditOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveProductEdit} variant="contained" disabled={!productForm.name || !productForm.sku || !productForm.price}>
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Product Delete Dialog */}
      <Dialog open={productDeleteOpen} onClose={() => setProductDeleteOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete "{selectedProduct?.name}"? This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProductDeleteOpen(false)}>Cancel</Button>
          <Button onClick={handleConfirmProductDelete} color="error" variant="contained">Delete</Button>
        </DialogActions>
      </Dialog>

      {/* Add Variation Dialog */}
      <Dialog open={variationAddOpen} onClose={() => setVariationAddOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add Variation to "{selectedProduct?.name}"</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField label="Variation Name" name="name" value={variationForm.name} onChange={handleVariationFormChange} fullWidth required placeholder="e.g., Large, Red, 500ml" />
            <TextField label="Price Modifier (optional)" name="priceModifier" value={variationForm.priceModifier} onChange={handleVariationFormChange} fullWidth placeholder="e.g., +$5 or -$2" />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setVariationAddOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveVariation} variant="contained" disabled={!variationForm.name}>
            Add Variation
          </Button>
        </DialogActions>
      </Dialog>

      {/* ========== SERVICE DIALOGS ========== */}

      {/* Service View Dialog */}
      <Dialog open={serviceViewOpen} onClose={() => setServiceViewOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Service Details</DialogTitle>
        <DialogContent>
          {selectedService && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>ID:</strong> {selectedService.id}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Name:</strong> {selectedService.name}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Description:</strong> {selectedService.description}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Duration:</strong> {selectedService.duration} minutes</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Price:</strong> {selectedService.price}</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setServiceViewOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Service Add Dialog */}
      <Dialog open={serviceAddOpen} onClose={() => setServiceAddOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Service</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField label="Service Name" name="name" value={serviceForm.name} onChange={handleServiceFormChange} fullWidth required />
            <TextField label="Description" name="description" value={serviceForm.description} onChange={handleServiceFormChange} fullWidth multiline rows={2} />
            <TextField label="Duration (minutes)" name="duration" type="number" value={serviceForm.duration} onChange={handleServiceFormChange} fullWidth required />
            <TextField label="Price" name="price" value={serviceForm.price} onChange={handleServiceFormChange} fullWidth required placeholder="e.g., 25.00" />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setServiceAddOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveServiceAdd} variant="contained" disabled={!serviceForm.name || !serviceForm.duration || !serviceForm.price}>
            Add Service
          </Button>
        </DialogActions>
      </Dialog>

      {/* Service Edit Dialog */}
      <Dialog open={serviceEditOpen} onClose={() => setServiceEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Service</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField label="Service Name" name="name" value={serviceForm.name} onChange={handleServiceFormChange} fullWidth required />
            <TextField label="Description" name="description" value={serviceForm.description} onChange={handleServiceFormChange} fullWidth multiline rows={2} />
            <TextField label="Duration (minutes)" name="duration" type="number" value={serviceForm.duration} onChange={handleServiceFormChange} fullWidth required />
            <TextField label="Price" name="price" value={serviceForm.price} onChange={handleServiceFormChange} fullWidth required placeholder="e.g., 25.00" />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setServiceEditOpen(false)}>Cancel</Button>
          <Button onClick={handleSaveServiceEdit} variant="contained" disabled={!serviceForm.name || !serviceForm.duration || !serviceForm.price}>
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Service Delete Dialog */}
      <Dialog open={serviceDeleteOpen} onClose={() => setServiceDeleteOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete "{selectedService?.name}"? This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setServiceDeleteOpen(false)}>Cancel</Button>
          <Button onClick={handleConfirmServiceDelete} color="error" variant="contained">Delete</Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar({ ...snackbar, open: false })}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
