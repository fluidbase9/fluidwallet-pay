/**
 * Fluid Wallet Pay — Public Types
 */

export type SupportedToken = 'ETH' | 'USDC';
export type SupportedCurrency = 'USD' | 'EUR' | 'GBP';
export type SupportedNetwork = 'ethereum' | 'base';

export interface PaymentReceipt {
  /** On-chain transaction hash */
  txHash: string;
  /** Crypto amount sent, e.g. "0.035600" */
  amount: string;
  /** Token symbol, e.g. "ETH" */
  symbol: SupportedToken;
  /** USD equivalent amount, e.g. 89.00 */
  amountUsd: number;
  /** Fiat currency code, e.g. "USD" */
  currency: SupportedCurrency;
  /** Merchant EVM wallet address that received funds */
  merchantWalletAddress: string;
  /** ISO-8601 timestamp of the confirmed transaction */
  timestamp: string;
  /** Ethereum/Base network the transaction was on */
  network: SupportedNetwork;
}

export interface FluidPayOptions {
  /** Your merchant API key from the Fluid Wallet dashboard (fw_live_...) */
  apiKey: string;
  /** Fiat amount to charge, e.g. 89.00 */
  amount: number;
  /** Fiat currency code, default "USD" */
  currency?: SupportedCurrency;
  /** Your EVM wallet address that receives the funds */
  merchantWalletAddress: string;
  /** Display name shown inside the checkout card */
  merchantName?: string;
  /** Accepted tokens. Default: ["ETH", "USDC"] */
  tokens?: SupportedToken[];
  /** Called when payment is confirmed on-chain */
  onSuccess?: (receipt: PaymentReceipt) => void;
  /** Called when user closes the checkout without paying */
  onCancel?: () => void;
}

export interface FluidPayReactProps extends FluidPayOptions {
  /** Custom label for the trigger button. Default: "Pay with Fluid Wallet" */
  triggerLabel?: string;
  /** Extra CSS class(es) on the trigger button */
  className?: string;
}

export interface WebhookEvent {
  type: 'payment.confirmed' | 'payment.pending' | 'payment.failed' | 'payment.underpaid';
  created: number;
  data: {
    paymentId: string;
    orderId: string;
    amount: string;
    currency: string;
    token: SupportedToken;
    network: SupportedNetwork;
    txHash: string;
    fromAddress: string;
    toAddress: string;
    confirmedAt: string;
  };
}

export interface CreatePaymentSessionRequest {
  amount: number;
  currency?: SupportedCurrency;
  orderId?: string;
  redirectUrl?: string;
  webhookUrl?: string;
}

export interface CreatePaymentSessionResponse {
  paymentId: string;
  checkoutUrl: string;
  expiresAt: string;
}
