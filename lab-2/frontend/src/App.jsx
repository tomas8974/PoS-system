// src/App.jsx
import { BrowserRouter } from "react-router-dom";
import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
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