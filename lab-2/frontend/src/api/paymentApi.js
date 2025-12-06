import axios from 'axios';
import { STRIPE_CONFIG } from '../config/stripe';

const API_URL = STRIPE_CONFIG.apiUrl;

const paymentApi = {
  // Create a payment intent for card payment
  createPaymentIntent: async (orderId, amountCents) => {
    try {
      const response = await axios.post(
        `${API_URL}/payments/intent`,
        {
          orderId,
          amountCents,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error creating payment intent:', error);
      throw error;
    }
  },

  // Record a cash payment
  recordCashPayment: async (orderId, amountCents) => {
    try {
      const response = await axios.post(
        `${API_URL}/payments/cash/${orderId}`,
        {
          amountCents,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error recording cash payment:', error);
      throw error;
    }
  },

  // Record a gift card payment
  recordGiftCardPayment: async (orderId, code, amountCents) => {
    try {
      const response = await axios.post(
        `${API_URL}/payments/gift-card/${orderId}`,
        {
          code,
          amountCents,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error recording gift card payment:', error);
      throw error;
    }
  },

  // Get payment details
  getPaymentById: async (paymentId) => {
    try {
      const response = await axios.get(
        `${API_URL}/payments/${paymentId}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching payment:', error);
      throw error;
    }
  },

  // Process a refund
  processRefund: async (paymentId, amountCents, reason) => {
    try {
      const response = await axios.post(
        `${API_URL}/payments/${paymentId}/refund`,
        {
          amountCents,
          reason,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error processing refund:', error);
      throw error;
    }
  },
};

export default paymentApi;
