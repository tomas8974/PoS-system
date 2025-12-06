// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import SignIn from "./pages/auth/SignIn";
import Register from "./pages/auth/Register";
import Home from "./pages/user/Home";
import Dashboard from "./pages/employee/Dashboard";
import EmployeeManagement from "./pages/admin/EmployeeManagement";
import AppRouter from "./routes/AppRouter";
import { STRIPE_CONFIG } from "./config/stripe";

const stripePromise = loadStripe(STRIPE_CONFIG.publicKey);

export default function App() {
  return (
    <BrowserRouter>
      <Elements stripe={stripePromise}>
        <AppRouter />
      </Elements>
    </BrowserRouter>
  );
}