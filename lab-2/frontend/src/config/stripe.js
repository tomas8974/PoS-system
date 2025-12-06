// src/config/stripe.js
// Load Stripe public key from environment variables
// This file is imported during build, so Vite will embed the env var value

const stripePublicKey = import.meta.env.VITE_STRIPE_PUBLIC_KEY;

if (!stripePublicKey) {
  console.warn('⚠️ VITE_STRIPE_PUBLIC_KEY is not set');
}

export const STRIPE_CONFIG = {
  publicKey: stripePublicKey,
  apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
};

export default STRIPE_CONFIG;
