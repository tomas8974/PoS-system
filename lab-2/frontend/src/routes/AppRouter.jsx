// src/routes/AppRouter.jsx
import React from "react";
import { Routes, Route } from "react-router-dom";
import SignIn from "../pages/auth/SignIn";
import Register from "../pages/auth/Register";
import Home from "../pages/user/Home";
import Dashboard from "../pages/employee/Dashboard";
import OrderManagement from "../pages/admin/OrderManagement";
import OrderDetails from "../pages/admin/OrderDetails";
import BusinessManagement from "../pages/admin/BusinessManagement";
import CatalogueManagement from "../pages/admin/CatalogueManagement";
import EmployeeManagement from "../pages/admin/EmployeeManagement";
import Payment from "../pages/user/Payment";
import Booking from "../pages/user/Booking";
import BusinessView from "../pages/user/BusinessView";
import SearchResults from "../pages/user/SearchResults";
import PaymentFlow from "../pages/employee/PaymentFlow";
import OrderHistory from "../pages/employee/OrderHistory";
import EmployeeOrderManagement from "../pages/employee/OrderManagement";
import ProtectedRoute from "./ProtectedRoute";
import NewBooking from "../pages/employee/NewBooking";

export default function AppRouter() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<SignIn />} />
      <Route path="/register" element={<Register />} />

      {/* User View */}
      <Route element={<ProtectedRoute roles={["user"]} />}>
        <Route path="/user/home" element={<Home />} />
        <Route path="/user/search" element={<SearchResults />} />
        <Route path="/user/business/:id" element={<BusinessView />} />
        <Route path="/user/booking/:serviceId" element={<Booking />} />
        <Route path="/user/payment" element={<Payment />} />
      </Route>

      {/* Employee View */}
      <Route element={<ProtectedRoute roles={["employee"]} />}>
        <Route path="/employee/dashboard" element={<Dashboard />} />
        <Route path="/employee/new-booking" element={<NewBooking />} /> 
        <Route path="/employee/orders" element={<EmployeeOrderManagement />} />
        <Route path="/employee/payment" element={<PaymentFlow />} />
        <Route path="/employee/history" element={<OrderHistory />} />
      </Route>

      {/* Admin View */}
      <Route element={<ProtectedRoute roles={["admin"]} />}>
        <Route path="/admin/employee-management" element={<EmployeeManagement />} />
        <Route path="/admin/business-management" element={<BusinessManagement />} />
        <Route path="/admin/order-management" element={<OrderManagement />} />
        <Route path="/admin/order-management/:orderId" element={<OrderDetails />} />
        <Route path="/admin/catalogue-management" element={<CatalogueManagement />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<SignIn />} />
    </Routes>
  );
}
