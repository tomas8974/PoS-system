import { useState } from "react";
import { Container, TextField, Button, Typography, Checkbox, FormControlLabel } from "@mui/material";
import { useNavigate } from "react-router-dom";
import {createMerchant, updateMerchant} from "../../api/merchantApi.js";
import { createUser } from "../../api/userApi";

export default function Register() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const handleChange = (e) => {
    console.log(e.target.name);
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleRegister = async () => {
    const data = await createMerchant(form)
    console.log(data);
    navigate("/");
  };

  return (
    <Container maxWidth="sm" sx={{ mt: 10 }}>
      <Typography variant="h4" gutterBottom>Register</Typography>
      <Typography sx={{ mt: 2 }}>
        Already have one?{" "}
        <Button onClick={() => navigate("/")}>Sign In!</Button>
      </Typography>

      <TextField fullWidth name="name" label="Username" sx={{ mb: 1 }} onChange={handleChange}/>
      <TextField fullWidth name="email" label="Email" sx={{ mb: 1 }} onChange={handleChange}/>
      <TextField
        fullWidth
        name="password"
        type={showPassword ? "text" : "password"}
        label="Password"
        sx={{ mb: 0.5 }}
        onChange={handleChange}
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
