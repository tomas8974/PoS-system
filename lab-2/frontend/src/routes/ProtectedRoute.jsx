import React from "react";
import { Outlet, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ roles = [] }) {
  const { user } = useAuth();

  if (!user) {
    // not logged in
    return <Navigate to="/" replace />;
  }

  if (roles.length && !roles.includes(user.role)) {
    // logged in but not authorised
    return <Navigate to="/" replace />;
  }

  // allowed
  return <Outlet />;
}
