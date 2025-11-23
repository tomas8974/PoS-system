import { useState } from "react";
import { Container, TextField, Button, Typography, Checkbox, FormControlLabel, Alert, CircularProgress } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function SignIn() {
  const navigate = useNavigate();
  const { login, loading, error, clearError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    try {
      const user = await login(email, password);
      // Navigate based on role
      if (user.role === "admin") {
        navigate("/admin/employee-management");
      } else if (user.role === "employee") {
        navigate("/employee/dashboard");
      } else {
        navigate("/user/home");
      }
    } catch {
      // Error is already set in context
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      handleLogin();
    }
  };

  return (
    <Container maxWidth="sm" sx={{ mt: 10 }}>
      <Typography variant="h4" gutterBottom>Sign-In</Typography>
      <Typography sx={{ mt: 2 }}>
        Don't have an account?{" "}
        <Button onClick={() => navigate("/register")}>Sign Up!</Button>
      </Typography>

      {error && (
        <Alert severity="error" onClose={clearError} sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <TextField
        fullWidth
        label="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        onKeyPress={handleKeyPress}
        sx={{ mb: 1 }}
        disabled={loading}
      />

      <TextField
        fullWidth
        type={showPassword ? "text" : "password"}
        label="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        onKeyPress={handleKeyPress}
        sx={{ mb: 0.5 }}
        disabled={loading}
      />
      <FormControlLabel
        control={
          <Checkbox
            checked={showPassword}
            onChange={(e) => setShowPassword(e.target.checked)}
          />
        }
        label="Show password"
      />

      <Button
        fullWidth
        variant="contained"
        onClick={handleLogin}
        disabled={loading}
      >
        {loading ? <CircularProgress size={24} /> : "Login"}
      </Button>
    </Container>
  );
}
