/**
 * Example: React / Next.js checkout page using @fluidwallet/pay/react
 *
 * npm install @fluidwallet/pay
 */

'use client';

import { FluidPayButton } from '@fluidwallet/pay/react';
import type { PaymentReceipt } from '@fluidwallet/pay';

export default function CheckoutPage() {
  const orderTotal = 89.00;

  async function handlePaymentSuccess(receipt: PaymentReceipt) {
    console.log('Payment confirmed on-chain!', receipt);
    console.log('Tx hash:', receipt.txHash);
    console.log('Amount:', receipt.amount, receipt.symbol, 'via', receipt.chain);

    // Save order to your backend
    await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        txHash: receipt.txHash,
        amount: receipt.amountUsd,
        chain: receipt.chain,
        token: receipt.symbol,
      }),
    });

    // Redirect to confirmation page
    window.location.href = `/order-confirmed?tx=${receipt.txHash}`;
  }

  return (
    <div style={{ maxWidth: 480, margin: '60px auto', padding: '0 16px' }}>
      <h1>Checkout</h1>

      <div style={{
        background: '#f9f9f9',
        borderRadius: 12,
        padding: 20,
        marginBottom: 24,
      }}>
        <p style={{ margin: 0, color: '#555' }}>Premium Widget Pro</p>
        <p style={{ margin: '4px 0 0', fontSize: 24, fontWeight: 700 }}>
          ${orderTotal.toFixed(2)}
        </p>
      </div>

      {/* Other payment methods */}
      {/* <StripeButton amount={orderTotal} /> */}
      {/* <PayPalButton  amount={orderTotal} /> */}

      {/* Fluid Wallet Pay button */}
      <FluidPayButton
        apiKey={process.env.NEXT_PUBLIC_FLUID_API_KEY!}
        amount={orderTotal}
        currency="USD"
        merchantWalletAddress={process.env.NEXT_PUBLIC_MERCHANT_WALLET!}
        merchantName="Nova Store"
        onSuccess={handlePaymentSuccess}
        onCancel={() => console.log('Payment cancelled')}
      />
    </div>
  );
}
