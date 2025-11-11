import { useState } from "react";
import { Container, TextField, Button, Typography, Checkbox, FormControlLabel } from "@mui/material";
import { useNavigate } from "react-router-dom";

export default function Register() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const handleRegister = () => {
    navigate("/");
  };

  return (
    <Container maxWidth="sm" sx={{ mt: 10 }}>
      <Typography variant="h4" gutterBottom>Register</Typography>
      <Typography sx={{ mt: 2 }}>
        Already have one?{" "}
        <Button onClick={() => navigate("/")}>Sign In!</Button>
      </Typography>

      <TextField fullWidth label="Username" sx={{ mb: 1 }} />
      <TextField fullWidth label="Email" sx={{ mb: 1 }} />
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

      <Button fullWidth variant="contained" onClick={handleRegister}>
        Create Account
      </Button>
    </Container>
  );
}
