// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import SignIn from "./pages/auth/SignIn";
import Register from "./pages/auth/Register";
import Home from "./pages/user/Home"; // Example next page after login
import Dashboard from "./pages/employee/Dashboard"; // Employee Dashboard
import EmployeeManagement from "./pages/admin/EmployeeManagement"; // Admin Employee Management

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Default route - SignIn */}
        <Route path="/" element={<SignIn />} />

        {/* Registration route */}
        <Route path="/register" element={<Register />} />

        {/* Example of protected route after login */}
        <Route path="/user/home" element={<Home />} />

        {/*Employee Dashboard Route*/}
        <Route path="/employee/dashboard" element={<Dashboard />} />

        {/*Admin Employee Management Route*/}
        <Route path="/admin/employee-management" element={<EmployeeManagement />} />

        {/* Catch all unknown routes - redirect to SignIn */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
