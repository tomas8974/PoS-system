import { useState } from "react";
import { Container, TextField, Button, Typography, Checkbox, FormControlLabel } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext"; // adjust path if needed


export default function SignIn() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = () => {
    const key = email.trim();
    if (key === "a") {
      login({ role: "user" });
      navigate("/user/home");
    } else if (key === "b") {
      login({ role: "employee" });
      navigate("/employee/dashboard");
    } else if (key === "c") {
      login({ role: "admin" });
      navigate("/admin/employee-management");
    } else {
      alert("Invalid test user. Use 'a', 'b', or 'c'.");
    }
  };

  return (
    <Container maxWidth="sm" sx={{ mt: 10 }}>
      <Typography variant="h4" gutterBottom>Sign-In</Typography>
      <Typography sx={{ mt: 2 }}>
        Don’t have an account?{" "}
        <Button onClick={() => navigate("/register")}>Sign Up!</Button>
      </Typography>

      <TextField
        fullWidth
        label="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        sx={{ mb: 1 }}
      />
      
      <TextField
        fullWidth
        type={showPassword ? "text" : "password"}
        label="Password"
        sx={{ mb: 0.5 }}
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

      <Button fullWidth variant="contained" onClick={handleLogin}>
        Login
      </Button>
    </Container>
  );
}
