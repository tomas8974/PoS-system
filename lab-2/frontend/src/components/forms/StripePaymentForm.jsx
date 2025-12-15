import { useState } from 'react';
import {
  Box,
  Button,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  Stack,
} from '@mui/material';
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import paymentApi from '../../api/paymentApi';
import { formatApiError, formatStripeStatus } from '../../utils/errorUtils';

export default function StripePaymentForm({ orderId, amountCents, onSuccess, onError }) {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [email, setEmail] = useState('');

  const handlePayment = async (e) => {
    e.preventDefault();
    setError(null);

    if (!stripe || !elements) {
      setError('Stripe is not loaded');
      return;
    }

    setLoading(true);

    try {
      // 1. Create payment intent on backend
      const paymentIntent = await paymentApi.createPaymentIntent(orderId, amountCents, 'CARD');

      // 2. Confirm payment with Stripe
      const { error: stripeError, paymentIntent: confirmedIntent } =
        await stripe.confirmCardPayment(paymentIntent.clientSecret, {
          payment_method: {
            card: elements.getElement(CardElement),
            billing_details: {
              email,
            },
          },
        });

      if (stripeError) {
        setError(stripeError.message);
        if (onError) onError(stripeError);
      } else if (confirmedIntent.status === 'succeeded') {
        // Payment successful - webhook will be called by Stripe
        if (onSuccess) {
          onSuccess({
            status: 'succeeded',
            paymentIntentId: confirmedIntent.id,
          });
        }
      } else {
        const statusMessage = formatStripeStatus(confirmedIntent.status);
        setError(statusMessage);
        if (onError) onError({ message: statusMessage });
      }
    } catch (err) {
      const errorMessage = formatApiError(err, "Unable to process payment. Please try again.");
      setError(errorMessage);
      if (onError) onError(err);
    } finally {
      setLoading(false);
    }
  };

  const amountDisplay = (amountCents / 100).toFixed(2);

  return (
    <Card sx={{ maxWidth: 500, mx: 'auto', mt: 2 }}>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Card Payment
        </Typography>

        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}

          <Box
            sx={{
              p: 2,
              border: '1px solid #ccc',
              borderRadius: 1,
              backgroundColor: '#fafafa',
            }}
          >
            <CardElement
              options={{
                style: {
                  base: {
                    fontSize: '16px',
                    color: '#424242',
                    '::placeholder': {
                      color: '#aaa',
                    },
                  },
                  invalid: {
                    color: '#fa755a',
                  },
                },
              }}
            />
          </Box>

          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            fullWidth
            required
          />

          <Typography variant="body2" sx={{ mt: 1 }}>
            Amount: €{amountDisplay}
          </Typography>

          <Button
            variant="contained"
            color="primary"
            onClick={handlePayment}
            disabled={loading || !stripe || !elements}
            fullWidth
            sx={{ mt: 2 }}
          >
            {loading ? (
              <>
                <CircularProgress size={20} sx={{ mr: 1 }} />
                Processing...
              </>
            ) : (
              `Pay €${amountDisplay}`
            )}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
