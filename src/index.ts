/**
 * @fluidwallet/pay — Vanilla JS / UMD SDK
 *
 * Usage (script tag):
 *   <script src="https://js.fluidwallet.com/v1/pay.js"></script>
 *   <div id="fw-checkout"></div>
 *   <script>
 *     FluidWalletPay.render('#fw-checkout', { apiKey: 'fw_live_...', amount: 89, ... });
 *   </script>
 */

import type {
  FluidPayOptions,
  PaymentReceipt,
  WebhookEvent,
  CreatePaymentSessionRequest,
  CreatePaymentSessionResponse,
} from './types';

export * from './types';

const CHECKOUT_ORIGIN = 'https://pay.fluidwallet.com';
const API_BASE = 'https://api.fluidwallet.com/v1';

// ─── Internal helpers ────────────────────────────────────────────────────────

function buildCheckoutUrl(options: FluidPayOptions): string {
  const params = new URLSearchParams({
    apiKey: options.apiKey,
    amount: String(options.amount),
    currency: options.currency ?? 'USD',
    merchantWalletAddress: options.merchantWalletAddress,
  });
  if (options.merchantName) params.set('merchantName', options.merchantName);
  if (options.tokens) params.set('tokens', options.tokens.join(','));
  return `${CHECKOUT_ORIGIN}/embed?${params.toString()}`;
}

function injectStyles(): void {
  if (document.getElementById('fw-pay-styles')) return;
  const style = document.createElement('style');
  style.id = 'fw-pay-styles';
  style.textContent = `
    .fw-button {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 12px 20px;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: #fff;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 15px;
      font-weight: 600;
      border: none;
      border-radius: 10px;
      cursor: pointer;
      transition: opacity .2s;
    }
    .fw-button:hover { opacity: .88; }
    .fw-button svg { flex-shrink: 0; }
    .fw-overlay {
      position: fixed; inset: 0;
      background: rgba(0,0,0,.55);
      z-index: 99998;
      display: flex; align-items: center; justify-content: center;
    }
    .fw-iframe {
      width: 420px; max-width: calc(100vw - 32px);
      height: 560px;
      border: none; border-radius: 20px;
      box-shadow: 0 24px 60px rgba(0,0,0,.35);
      background: #fff;
    }
  `;
  document.head.appendChild(style);
}

function createButtonSvg(): string {
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>`;
}

// ─── FluidWalletPay namespace ────────────────────────────────────────────────

export const FluidWalletPay = {
  /**
   * Render a "Pay with Fluid Wallet" button into the given selector.
   * Clicking it opens the checkout card.
   */
  render(selector: string, options: FluidPayOptions): void {
    const container = document.querySelector(selector);
    if (!container) {
      console.error(`[FluidWalletPay] Element not found: ${selector}`);
      return;
    }

    injectStyles();

    // Build button
    const btn = document.createElement('button');
    btn.className = 'fw-button';
    btn.innerHTML = `${createButtonSvg()} Pay with Fluid Wallet`;
    btn.addEventListener('click', () => this._openCheckout(options));

    container.appendChild(btn);
  },

  /** Open the checkout overlay programmatically (no button needed). */
  open(options: FluidPayOptions): void {
    injectStyles();
    this._openCheckout(options);
  },

  _openCheckout(options: FluidPayOptions): void {
    // Overlay
    const overlay = document.createElement('div');
    overlay.className = 'fw-overlay';

    // iframe
    const iframe = document.createElement('iframe');
    iframe.className = 'fw-iframe';
    iframe.src = buildCheckoutUrl(options);
    iframe.allow = 'clipboard-write';

    overlay.appendChild(iframe);
    document.body.appendChild(overlay);

    // Close on backdrop click
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });

    function close() {
      overlay.remove();
      options.onCancel?.();
    }

    // Listen for postMessage events from the iframe
    function onMessage(event: MessageEvent) {
      if (event.origin !== CHECKOUT_ORIGIN) return;
      const msg = event.data as { type: string; receipt?: PaymentReceipt };

      if (msg.type === 'fw:success' && msg.receipt) {
        overlay.remove();
        window.removeEventListener('message', onMessage);
        options.onSuccess?.(msg.receipt);
      } else if (msg.type === 'fw:cancel') {
        overlay.remove();
        window.removeEventListener('message', onMessage);
        options.onCancel?.();
      }
    }
    window.addEventListener('message', onMessage);
  },

  /**
   * Verify a webhook signature sent by Fluid Wallet servers.
   * Returns true if the payload is authentic.
   *
   * @param rawBody  Raw request body (Buffer or string)
   * @param signature  Value of the x-fluid-signature header
   * @param secret  Your webhook secret from the merchant dashboard
   */
  async verifyWebhook(
    rawBody: string | Buffer,
    signature: string,
    secret: string,
  ): Promise<boolean> {
    if (typeof window !== 'undefined') {
      // Browser — use SubtleCrypto
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey(
        'raw',
        enc.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign'],
      );
      const body = typeof rawBody === 'string' ? rawBody : new TextDecoder().decode(rawBody as Uint8Array);
      const sig = await crypto.subtle.sign('HMAC', key, enc.encode(body));
      const computed = Array.from(new Uint8Array(sig))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return computed === signature;
    } else {
      // Node.js — use crypto module
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const crypto = require('crypto');
      const computed = crypto
        .createHmac('sha256', secret)
        .update(rawBody)
        .digest('hex');
      return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(signature));
    }
  },
};

// ─── REST API helpers (server-side) ─────────────────────────────────────────

export class FluidPayAPI {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  /** Create a hosted payment session — returns a checkoutUrl you can redirect the user to. */
  async createSession(
    req: CreatePaymentSessionRequest,
  ): Promise<CreatePaymentSessionResponse> {
    const res = await fetch(`${API_BASE}/payments`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(req),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { error?: string }).error ?? `HTTP ${res.status}`);
    }
    return res.json() as Promise<CreatePaymentSessionResponse>;
  }

  /** Fetch the current status of a payment. */
  async getPayment(paymentId: string): Promise<{ status: string; receipt?: PaymentReceipt }> {
    const res = await fetch(`${API_BASE}/payments/${paymentId}`, {
      headers: { Authorization: `Bearer ${this.apiKey}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
}

// Default export for CommonJS / UMD consumers
export default FluidWalletPay;
