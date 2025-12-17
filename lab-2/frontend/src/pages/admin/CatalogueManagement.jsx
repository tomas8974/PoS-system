import React, { useState, useEffect } from "react";
import {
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
  CircularProgress,
} from "@mui/material";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import AdminLayout from "../../components/layout/AdminLayout";
import MerchantSelector from "../../components/common/MerchantSelector";
import {
  fetchProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  fetchServices,
  createService,
  updateService,
  deleteService,
} from "../../api/catalogApi";
import { formatApiError } from "../../utils/errorUtils";

export default function CatalogueManagement() {
  const [selectedMerchantId, setSelectedMerchantId] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [serviceSearch, setServiceSearch] = useState("");

  // Data states
  const [productData, setProductData] = useState([]);
  const [serviceData, setServiceData] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadingServices, setLoadingServices] = useState(false);
  const [error, setError] = useState(null);

  // Product modal states
  const [productViewOpen, setProductViewOpen] = useState(false);
  const [productEditOpen, setProductEditOpen] = useState(false);
  const [productAddOpen, setProductAddOpen] = useState(false);
  const [productDeleteOpen, setProductDeleteOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [savingProduct, setSavingProduct] = useState(false);

  // Service modal states
  const [serviceViewOpen, setServiceViewOpen] = useState(false);
  const [serviceEditOpen, setServiceEditOpen] = useState(false);
  const [serviceAddOpen, setServiceAddOpen] = useState(false);
  const [serviceDeleteOpen, setServiceDeleteOpen] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [savingService, setSavingService] = useState(false);

  // Snackbar
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "success" });

  // Product form
  const [productForm, setProductForm] = useState({
    name: "",
    sku: "",
    description: "",
    price: "",
  });

  // Service form
  const [serviceForm, setServiceForm] = useState({
    name: "",
    description: "",
    duration: "",
    price: "",
  });

  // Map backend product to frontend format
  const mapProduct = (prod) => ({
    id: prod.id,
    name: prod.name,
    sku: prod.sku || "",
    description: prod.description || "",
    price: `EUR ${((prod.basePrice || 0) / 100).toFixed(2)}`,
    basePriceCents: prod.basePrice || 0,
    variations: prod.variations || [],
  });

  // Map backend service to frontend format
  const mapService = (serv) => ({
    id: serv.id,
    name: serv.name,
    description: serv.description || "",
    duration: serv.durationMinutes || 0,
    price: `EUR ${((serv.basePrice || 0) / 100).toFixed(2)}`,
    basePriceCents: serv.basePrice || 0,
  });

  // Fetch data when merchant changes
  useEffect(() => {
    if (!selectedMerchantId) {
      setProductData([]);
      setServiceData([]);
      return;
    }

    const loadProducts = async () => {
      try {
        setLoadingProducts(true);
        const data = await fetchProducts(selectedMerchantId);
        setProductData(data.map(mapProduct));
      } catch (err) {
        console.error("Failed to fetch products:", err);
        setError(formatApiError(err, "Unable to load products. Please refresh the page."));
      } finally {
        setLoadingProducts(false);
      }
    };

    const loadServices = async () => {
      try {
        setLoadingServices(true);
        const data = await fetchServices(selectedMerchantId);
        setServiceData(data.map(mapService));
      } catch (err) {
        console.error("Failed to fetch services:", err);
        setError(formatApiError(err, "Unable to load services. Please refresh the page."));
      } finally {
        setLoadingServices(false);
      }
    };

    loadProducts();
    loadServices();
  }, [selectedMerchantId]);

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
      price: (product.basePriceCents / 100).toFixed(2),
    });
    setProductEditOpen(true);
  };

  const handleProductAdd = () => {
    if (!selectedMerchantId) {
      setSnackbar({ open: true, message: "Please select a business first", severity: "warning" });
      return;
    }
    setProductForm({ name: "", sku: "", description: "", price: "" });
    setProductAddOpen(true);
  };

  const handleProductDelete = (product) => {
    setSelectedProduct(product);
    setProductDeleteOpen(true);
  };

  const handleProductFormChange = (e) => {
    const { name, value } = e.target;
    setProductForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSaveProductAdd = async () => {
    if (!selectedMerchantId) return;
    setSavingProduct(true);
    try {
      const productData = {
        name: productForm.name,
        sku: productForm.sku,
        description: productForm.description,
        basePrice: Math.round(parseFloat(productForm.price) * 100),
      };
      const newProduct = await createProduct(selectedMerchantId, productData);
      setProductData((prev) => [mapProduct(newProduct), ...prev]);
      setProductAddOpen(false);
      setSnackbar({ open: true, message: "Product added successfully!", severity: "success" });
    } catch (err) {
      console.error("Failed to create product:", err);
      setSnackbar({ open: true, message: formatApiError(err, "Unable to add product. Please try again."), severity: "error" });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSaveProductEdit = async () => {
    if (!selectedProduct) return;
    setSavingProduct(true);
    try {
      const productData = {
        name: productForm.name,
        sku: productForm.sku,
        description: productForm.description,
        basePrice: Math.round(parseFloat(productForm.price) * 100),
      };
      const updated = await updateProduct(selectedProduct.id, productData);
      setProductData((prev) => prev.map((p) => p.id === selectedProduct.id ? mapProduct(updated) : p));
      setProductEditOpen(false);
      setSnackbar({ open: true, message: "Product updated successfully!", severity: "success" });
    } catch (err) {
      console.error("Failed to update product:", err);
      setSnackbar({ open: true, message: formatApiError(err, "Unable to update product. Please try again."), severity: "error" });
    } finally {
      setSavingProduct(false);
    }
  };

  const handleConfirmProductDelete = async () => {
    if (!selectedProduct) return;
    setSavingProduct(true);
    try {
      await deleteProduct(selectedProduct.id);
      setProductData((prev) => prev.filter((p) => p.id !== selectedProduct.id));
      setProductDeleteOpen(false);
      setSnackbar({ open: true, message: "Product deleted successfully!", severity: "success" });
    } catch (err) {
      console.error("Failed to delete product:", err);
      setSnackbar({ open: true, message: formatApiError(err, "Unable to delete product. Please try again."), severity: "error" });
    } finally {
      setSavingProduct(false);
    }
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
      price: (service.basePriceCents / 100).toFixed(2),
    });
    setServiceEditOpen(true);
  };

  const handleServiceAdd = () => {
    if (!selectedMerchantId) {
      setSnackbar({ open: true, message: "Please select a business first", severity: "warning" });
      return;
    }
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

  const handleSaveServiceAdd = async () => {
    if (!selectedMerchantId) return;
    setSavingService(true);
    try {
      const serviceData = {
        merchantId: selectedMerchantId,
        name: serviceForm.name,
        description: serviceForm.description,
        durationMinutes: parseInt(serviceForm.duration, 10),
        basePrice: Math.round(parseFloat(serviceForm.price) * 100),
      };
      const newService = await createService(serviceData);
      setServiceData((prev) => [mapService(newService), ...prev]);
      setServiceAddOpen(false);
      setSnackbar({ open: true, message: "Service added successfully!", severity: "success" });
    } catch (err) {
      console.error("Failed to create service:", err);
      setSnackbar({ open: true, message: formatApiError(err, "Unable to add service. Please try again."), severity: "error" });
    } finally {
      setSavingService(false);
    }
  };

  const handleSaveServiceEdit = async () => {
    if (!selectedService) return;
    setSavingService(true);
    try {
      const serviceData = {
        name: serviceForm.name,
        description: serviceForm.description,
        durationMinutes: parseInt(serviceForm.duration, 10),
        basePrice: Math.round(parseFloat(serviceForm.price) * 100),
      };
      const updated = await updateService(selectedService.id, serviceData);
      setServiceData((prev) => prev.map((s) => s.id === selectedService.id ? mapService(updated) : s));
      setServiceEditOpen(false);
      setSnackbar({ open: true, message: "Service updated successfully!", severity: "success" });
    } catch (err) {
      console.error("Failed to update service:", err);
      setSnackbar({ open: true, message: formatApiError(err, "Unable to update service. Please try again."), severity: "error" });
    } finally {
      setSavingService(false);
    }
  };

  const handleConfirmServiceDelete = async () => {
    if (!selectedService) return;
    setSavingService(true);
    try {
      await deleteService(selectedService.id);
      setServiceData((prev) => prev.filter((s) => s.id !== selectedService.id));
      setServiceDeleteOpen(false);
      setSnackbar({ open: true, message: "Service deleted successfully!", severity: "success" });
    } catch (err) {
      console.error("Failed to delete service:", err);
      setSnackbar({ open: true, message: formatApiError(err, "Unable to delete service. Please try again."), severity: "error" });
    } finally {
      setSavingService(false);
    }
  };

  // ---------- FILTERS ----------
  const filteredProducts = productData.filter(
    (item) =>
      (item.id?.toString() || "").toLowerCase().includes(productSearch.toLowerCase()) ||
      (item.name || "").toLowerCase().includes(productSearch.toLowerCase()) ||
      (item.sku || "").toLowerCase().includes(productSearch.toLowerCase()) ||
      (item.description || "").toLowerCase().includes(productSearch.toLowerCase())
  );

  const filteredServices = serviceData.filter(
    (item) =>
      (item.id?.toString() || "").toLowerCase().includes(serviceSearch.toLowerCase()) ||
      (item.name || "").toLowerCase().includes(serviceSearch.toLowerCase()) ||
      (item.description || "").toLowerCase().includes(serviceSearch.toLowerCase())
  );

  return (
    <AdminLayout>
      <Typography variant="h5" sx={{ fontWeight: "bold", mb: 3 }}>
        Catalogue Management
      </Typography>

      {/* Merchant Selector */}
      <MerchantSelector
        value={selectedMerchantId}
        onChange={setSelectedMerchantId}
        label="Select Business"
      />

      {selectedMerchantId && (
        <>
          {/* ---------- PRODUCTS TABLE ---------- */}
          <Box sx={{ mb: 6 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: "bold" }}>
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

            {loadingProducts ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                <CircularProgress />
              </Box>
            ) : (
              <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: "0 2px 6px rgba(0,0,0,0.08)", maxHeight: 400, overflowY: "auto" }}>
                <Table stickyHeader>
                  <TableHead>
                    <TableRow sx={{ bgcolor: "#f5f5f5" }}>
                      {["Product ID", "Product Name", "SKU", "Description", "Base Price", "Actions"].map((head) => (
                        <TableCell key={head} sx={{ fontWeight: "bold", color: "text.primary" }}>
                          {head}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredProducts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                          <Typography color="text.secondary">No products found for this business</Typography>
                        </TableCell>
                      </TableRow>
                    ) : filteredProducts.map((prod) => (
                      <TableRow key={prod.id} hover>
                        <TableCell sx={{ fontFamily: "monospace", fontSize: "0.8rem" }}>
                          {prod.id?.substring(0, 8)}...
                        </TableCell>
                        <TableCell>{prod.name}</TableCell>
                        <TableCell>{prod.sku || "-"}</TableCell>
                        <TableCell sx={{ maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {prod.description || "-"}
                        </TableCell>
                        <TableCell>{prod.price}</TableCell>
                        <TableCell>
                          <Box sx={{ display: "flex", gap: 1 }}>
                            <IconButton sx={{ color: "#1976d2" }} onClick={() => handleProductView(prod)} title="View Details">
                              <VisibilityIcon />
                            </IconButton>
                            <IconButton sx={{ color: "#424242" }} onClick={() => handleProductEdit(prod)} title="Edit">
                              <EditIcon />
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
            )}
          </Box>

          {/* ---------- SERVICES TABLE ---------- */}
          <Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: "bold" }}>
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

            {loadingServices ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                <CircularProgress />
              </Box>
            ) : (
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
                    {filteredServices.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                          <Typography color="text.secondary">No services found for this business</Typography>
                        </TableCell>
                      </TableRow>
                    ) : filteredServices.map((serv) => (
                      <TableRow key={serv.id} hover>
                        <TableCell sx={{ fontFamily: "monospace", fontSize: "0.8rem" }}>
                          {serv.id?.substring(0, 8)}...
                        </TableCell>
                        <TableCell>{serv.name}</TableCell>
                        <TableCell sx={{ maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {serv.description || "-"}
                        </TableCell>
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
            )}
          </Box>
        </>
      )}

      {/* All dialogs remain the same - just showing product view as example */}
      <Dialog open={productViewOpen} onClose={() => setProductViewOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Product Details</DialogTitle>
        <DialogContent>
          {selectedProduct && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>ID:</strong> {selectedProduct.id}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Name:</strong> {selectedProduct.name}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>SKU:</strong> {selectedProduct.sku || "-"}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Description:</strong> {selectedProduct.description || "-"}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Base Price:</strong> {selectedProduct.price}</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProductViewOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Product Add/Edit/Delete dialogs - keeping existing implementation */}
      <Dialog open={productAddOpen} onClose={() => setProductAddOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Product</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField label="Product Name" name="name" value={productForm.name} onChange={handleProductFormChange} fullWidth required />
            <TextField label="SKU" name="sku" value={productForm.sku} onChange={handleProductFormChange} fullWidth />
            <TextField label="Description" name="description" value={productForm.description} onChange={handleProductFormChange} fullWidth multiline rows={2} />
            <TextField label="Base Price ($)" name="price" value={productForm.price} onChange={handleProductFormChange} fullWidth required placeholder="e.g., 12.99" />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProductAddOpen(false)} disabled={savingProduct}>Cancel</Button>
          <Button onClick={handleSaveProductAdd} variant="contained" disabled={!productForm.name || !productForm.price || savingProduct}>
            {savingProduct ? "Adding..." : "Add Product"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={productEditOpen} onClose={() => setProductEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Product</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField label="Product Name" name="name" value={productForm.name} onChange={handleProductFormChange} fullWidth required />
            <TextField label="SKU" name="sku" value={productForm.sku} onChange={handleProductFormChange} fullWidth />
            <TextField label="Description" name="description" value={productForm.description} onChange={handleProductFormChange} fullWidth multiline rows={2} />
            <TextField label="Base Price ($)" name="price" value={productForm.price} onChange={handleProductFormChange} fullWidth required placeholder="e.g., 12.99" />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProductEditOpen(false)} disabled={savingProduct}>Cancel</Button>
          <Button onClick={handleSaveProductEdit} variant="contained" disabled={!productForm.name || !productForm.price || savingProduct}>
            {savingProduct ? "Saving..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={productDeleteOpen} onClose={() => setProductDeleteOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete "{selectedProduct?.name}"? This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProductDeleteOpen(false)} disabled={savingProduct}>Cancel</Button>
          <Button onClick={handleConfirmProductDelete} color="error" variant="contained" disabled={savingProduct}>
            {savingProduct ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Service dialogs - keeping existing implementation */}
      <Dialog open={serviceViewOpen} onClose={() => setServiceViewOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Service Details</DialogTitle>
        <DialogContent>
          {selectedService && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>ID:</strong> {selectedService.id}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Name:</strong> {selectedService.name}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Description:</strong> {selectedService.description || "-"}</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Duration:</strong> {selectedService.duration} minutes</Typography>
              <Typography variant="body1" sx={{ mb: 1 }}><strong>Price:</strong> {selectedService.price}</Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setServiceViewOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={serviceAddOpen} onClose={() => setServiceAddOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add New Service</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField label="Service Name" name="name" value={serviceForm.name} onChange={handleServiceFormChange} fullWidth required />
            <TextField label="Description" name="description" value={serviceForm.description} onChange={handleServiceFormChange} fullWidth multiline rows={2} />
            <TextField label="Duration (minutes)" name="duration" type="number" value={serviceForm.duration} onChange={handleServiceFormChange} fullWidth required />
            <TextField label="Price ($)" name="price" value={serviceForm.price} onChange={handleServiceFormChange} fullWidth required placeholder="e.g., 25.00" />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setServiceAddOpen(false)} disabled={savingService}>Cancel</Button>
          <Button onClick={handleSaveServiceAdd} variant="contained" disabled={!serviceForm.name || !serviceForm.duration || !serviceForm.price || savingService}>
            {savingService ? "Adding..." : "Add Service"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={serviceEditOpen} onClose={() => setServiceEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Service</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <TextField label="Service Name" name="name" value={serviceForm.name} onChange={handleServiceFormChange} fullWidth required />
            <TextField label="Description" name="description" value={serviceForm.description} onChange={handleServiceFormChange} fullWidth multiline rows={2} />
            <TextField label="Duration (minutes)" name="duration" type="number" value={serviceForm.duration} onChange={handleServiceFormChange} fullWidth required />
            <TextField label="Price ($)" name="price" value={serviceForm.price} onChange={handleServiceFormChange} fullWidth required placeholder="e.g., 25.00" />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setServiceEditOpen(false)} disabled={savingService}>Cancel</Button>
          <Button onClick={handleSaveServiceEdit} variant="contained" disabled={!serviceForm.name || !serviceForm.duration || !serviceForm.price || savingService}>
            {savingService ? "Saving..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={serviceDeleteOpen} onClose={() => setServiceDeleteOpen(false)}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete "{selectedService?.name}"? This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setServiceDeleteOpen(false)} disabled={savingService}>Cancel</Button>
          <Button onClick={handleConfirmServiceDelete} color="error" variant="contained" disabled={savingService}>
            {savingService ? "Deleting..." : "Delete"}
          </Button>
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
    </AdminLayout>
  );
}