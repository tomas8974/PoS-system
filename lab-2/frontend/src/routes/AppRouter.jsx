// src/routes/AppRouter.jsx
import React from "react";
import { Routes, Route } from "react-router-dom";
import SignIn from "../pages/auth/SignIn";
import Register from "../pages/auth/Register";
import Dashboard from "../pages/employee/Dashboard";
import OrderManagement from "../pages/admin/OrderManagement";
import OrderDetails from "../pages/admin/OrderDetails";
import BusinessManagement from "../pages/admin/BusinessManagement";
import CatalogueManagement from "../pages/admin/CatalogueManagement";
import EmployeeManagement from "../pages/admin/EmployeeManagement";
import DiscountManagement from "../pages/admin/DiscountManagement";
import TaxManagement from "../pages/admin/TaxManagement";
import FeeManagement from "../pages/admin/FeeManagement";
import StockManagement from "../pages/admin/StockManagement";
import ActionLogs from "../pages/admin/ActionLogs";
import PaymentFlow from "../pages/employee/PaymentFlow";
import SplitPaymentFlow from "../pages/employee/SplitPaymentFlow";
import OrderHistory from "../pages/employee/OrderHistory";
import EmployeeOrderManagement from "../pages/employee/OrderManagement";
import OrderProcessing from "../pages/employee/OrderProcessing";
import EmployeeReservationManagement from "../pages/employee/ReservationManagement"
import ProtectedRoute from "./ProtectedRoute";
import NewOrder from "../pages/employee/NewOrder";
import NewReservation from "../pages/employee/NewReservation";

export default function AppRouter() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<SignIn />} />
      <Route path="/register" element={<Register />} />

      {/* Employee View */}
      <Route element={<ProtectedRoute roles={["employee"]} />}>
        <Route path="/employee/dashboard" element={<Dashboard />} />
        <Route path="/employee/new-order" element={<NewOrder />} />
        <Route path="/employee/new-reservation" element={<NewReservation />} />
        <Route path="/employee/orders" element={<EmployeeOrderManagement />} />
        <Route path="/employee/reservations" element={<EmployeeReservationManagement />} />
        <Route path="/employee/payment" element={<PaymentFlow />} />
        <Route path="/employee/split-payment" element={<SplitPaymentFlow />} />
        <Route path="/employee/history" element={<OrderHistory />} />
        {/* New unified order processing route */}
        <Route path="/employee/processing" element={<OrderProcessing />} />
      </Route>

      {/* Admin/Manager View - MANAGER role maps to 'admin' in mapRole() */}
      <Route element={<ProtectedRoute roles={["admin"]} />}>
        <Route path="/admin/employee-management" element={<EmployeeManagement />} />
        <Route path="/admin/business-management" element={<BusinessManagement />} />
        <Route path="/admin/order-management" element={<OrderManagement />} />
        <Route path="/admin/order-management/:orderId" element={<OrderDetails />} />
        <Route path="/admin/catalogue-management" element={<CatalogueManagement />} />
        <Route path="/admin/discounts" element={<DiscountManagement />} />
        <Route path="/admin/taxes" element={<TaxManagement />} />
        <Route path="/admin/fees" element={<FeeManagement />} />
        <Route path="/admin/stock" element={<StockManagement />} />
        <Route path="/admin/action-logs" element={<ActionLogs />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<SignIn />} />
    </Routes>
  );
}
