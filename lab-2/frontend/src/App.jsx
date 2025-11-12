// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import SignIn from "./pages/auth/SignIn";
import Register from "./pages/auth/Register";
import Home from "./pages/user/Home"; // Example next page after login
import Dashboard from "./pages/employee/Dashboard"; // Employee Dashboard
import EmployeeManagement from "./pages/admin/EmployeeManagement"; // Admin Employee Management
import AppRouter from "./routes/AppRouter";

export default function App() {
  return (
    <BrowserRouter>
      <AppRouter />
    </BrowserRouter>
  );
}