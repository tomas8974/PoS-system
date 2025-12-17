// src/context/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect } from "react";
import { loginUser, mapRole, registerUser } from "../api/authApi";
import { formatApiError } from "../utils/errorUtils";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem("app_user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (user) localStorage.setItem("app_user", JSON.stringify(user));
    else localStorage.removeItem("app_user");
  }, [user]);

  // Authenticate against backend API
  const login = async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      const response = await loginUser(email, password);

      // Store auth tokens
      const authData = {
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      };
      localStorage.setItem("app_auth", JSON.stringify(authData));

      const u = {
        id: response.id,
        merchantId: response.merchantId,
        email: response.email,
        username: response.username,           // NEW: username for display
        name: response.fullName,
        role: mapRole(response.role, response.isSuperAdmin),
        backendRole: response.role,
        employeeType: response.employeeType,
        isSuperAdmin: response.isSuperAdmin,   // NEW: super admin flag
      };
      setUser(u);
      return u;
    } catch (err) {
      const errorMessage = formatApiError(err, "Login failed. Please check your credentials.");
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setError(null);
    localStorage.removeItem("app_auth");
    localStorage.removeItem("app_user");
  };

  const register = async (data) => {
    setLoading(true);
    setError(null);
    try {
      const response = await registerUser(data);

      // Store auth tokens
      const authData = {
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      };
      localStorage.setItem("app_auth", JSON.stringify(authData));

      const u = {
        id: response.id,
        merchantId: response.merchantId,
        email: response.email,
        username: response.username,
        name: response.fullName,
        role: mapRole(response.role, response.isSuperAdmin),
        backendRole: response.role,
        employeeType: response.employeeType,
        isSuperAdmin: response.isSuperAdmin,
      };
      setUser(u);
      return u;
    } catch (err) {
      const errorMessage = formatApiError(
        err,
        "Registration failed. Please try again."
      );
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const clearError = () => setError(null);

  const isAuthenticated = () => {
    const authData = localStorage.getItem("app_auth");
    return !!user && !!authData;
  };

  const getAccessToken = () => {
    try {
      const authData = localStorage.getItem("app_auth");
      if (authData) {
        return JSON.parse(authData).accessToken;
      }
    } catch {
      return null;
    }
    return null;
  };

  return (
    <AuthContext.Provider value={{
      user,
      login,
      logout,
      register,
      loading,
      error,
      clearError,
      isAuthenticated,
      getAccessToken
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
