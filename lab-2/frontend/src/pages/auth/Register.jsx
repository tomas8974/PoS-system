import { useState } from "react";
import { Container, TextField, Button, Typography, Checkbox, FormControlLabel, Alert } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { createMerchant } from "../../api/merchantApi.js";
import { formatApiError } from "../../utils/errorUtils";

export default function Register() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({
      ...form,
      [name]: value
    });
    // Clear validation error when user starts typing
    if (validationErrors[name]) {
      setValidationErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const handleRegister = async () => {
    // Client-side validation
    const errors = {};

    if (!form.name.trim()) {
      errors.name = "Username is required";
    }

    if (!form.email.trim()) {
      errors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(form.email)) {
      errors.email = "Please enter a valid email address";
    }

    if (!form.password) {
      errors.password = "Password is required";
    } else if (form.password.length < 3) {
      errors.password = "Password must be at least 3 characters";
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors({});
    setError(null);
    setLoading(true);
    try {
      await createMerchant(form);
      navigate("/");
    } catch (err) {
      setError(formatApiError(err, "Unable to create account. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ mt: 10 }}>
      <Typography variant="h4" gutterBottom>Register</Typography>
      <Typography sx={{ mt: 2 }}>
        Already have one?{" "}
        <Button onClick={() => navigate("/")}>Sign In!</Button>
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2, mt: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <TextField
        fullWidth
        name="name"
        label="Username"
        value={form.name}
        sx={{ mb: 1 }}
        onChange={handleChange}
        error={!!validationErrors.name}
        helperText={validationErrors.name}
        disabled={loading}
      />
      <TextField
        fullWidth
        name="email"
        label="Email"
        value={form.email}
        sx={{ mb: 1 }}
        onChange={handleChange}
        error={!!validationErrors.email}
        helperText={validationErrors.email}
        disabled={loading}
      />
      <TextField
        fullWidth
        name="password"
        type={showPassword ? "text" : "password"}
        label="Password"
        value={form.password}
        sx={{ mb: 0.5 }}
        onChange={handleChange}
        error={!!validationErrors.password}
        helperText={validationErrors.password}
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

      <Button fullWidth variant="contained" onClick={handleRegister} disabled={loading}>
        {loading ? "Creating Account..." : "Create Account"}
      </Button>
    </Container>
  );
}
