/**
 * @fluidwallet/pay/react — React component
 *
 * Usage:
 *   import { FluidPayButton } from '@fluidwallet/pay/react';
 *
 *   <FluidPayButton
 *     apiKey="fw_live_..."
 *     amount={89}
 *     merchantWalletAddress="0x..."
 *     onSuccess={(receipt) => console.log(receipt.txHash)}
 *   />
 */

import React, { useCallback, useState } from 'react';
import type { FluidPayReactProps, PaymentReceipt } from './types';

export type { FluidPayReactProps, PaymentReceipt } from './types';

const CHECKOUT_ORIGIN = 'https://pay.fluidwallet.com';

function buildCheckoutUrl(props: FluidPayReactProps): string {
  const params = new URLSearchParams({
    apiKey: props.apiKey,
    amount: String(props.amount),
    currency: props.currency ?? 'USD',
    merchantWalletAddress: props.merchantWalletAddress,
  });
  if (props.merchantName) params.set('merchantName', props.merchantName);
  if (props.tokens) params.set('tokens', props.tokens.join(','));
  return `${CHECKOUT_ORIGIN}/embed?${params.toString()}`;
}

/**
 * A ready-made "Pay with Fluid Wallet" button that opens the checkout card.
 */
export function FluidPayButton({
  triggerLabel = 'Pay with Fluid Wallet',
  className,
  onSuccess,
  onCancel,
  ...rest
}: FluidPayReactProps) {
  const [open, setOpen] = useState(false);

  const handleSuccess = useCallback(
    (receipt: PaymentReceipt) => {
      setOpen(false);
      onSuccess?.(receipt);
    },
    [onSuccess],
  );

  const handleCancel = useCallback(() => {
    setOpen(false);
    onCancel?.();
  }, [onCancel]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className}
        style={
          className
            ? undefined
            : {
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '12px 20px',
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                color: '#fff',
                fontSize: 15,
                fontWeight: 600,
                border: 'none',
                borderRadius: 10,
                cursor: 'pointer',
              }
        }
      >
        <WalletIcon />
        {triggerLabel}
      </button>

      {open && (
        <FluidPayCheckout
          {...rest}
          onSuccess={handleSuccess}
          onCancel={handleCancel}
        />
      )}
    </>
  );
}

/** Render the checkout overlay directly (no trigger button). */
export function FluidPayCheckout({
  onSuccess,
  onCancel,
  ...rest
}: Omit<FluidPayReactProps, 'triggerLabel' | 'className'>) {
  const src = buildCheckoutUrl(rest as FluidPayReactProps);

  const handleMessage = useCallback(
    (event: MessageEvent) => {
      if (event.origin !== CHECKOUT_ORIGIN) return;
      const msg = event.data as { type: string; receipt?: PaymentReceipt };
      if (msg.type === 'fw:success' && msg.receipt) {
        window.removeEventListener('message', handleMessage);
        onSuccess?.(msg.receipt);
      } else if (msg.type === 'fw:cancel') {
        window.removeEventListener('message', handleMessage);
        onCancel?.();
      }
    },
    [onSuccess, onCancel],
  );

  React.useEffect(() => {
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [handleMessage]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,.55)',
        zIndex: 99998,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel?.();
      }}
    >
      <iframe
        src={src}
        allow="clipboard-write"
        style={{
          width: 420,
          maxWidth: 'calc(100vw - 32px)',
          height: 560,
          border: 'none',
          borderRadius: 20,
          boxShadow: '0 24px 60px rgba(0,0,0,.35)',
          background: '#fff',
        }}
      />
    </div>
  );
}

function WalletIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
      <path d="M16 3H8a2 2 0 0 0-2 2v2h12V5a2 2 0 0 0-2-2z" />
      <circle cx="16.5" cy="14" r="1.5" fill="currentColor" />
    </svg>
  );
}
