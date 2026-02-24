# Changelog

All notable changes to `@fluidwallet/pay` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] — 2026-02-24

### Added
- `FluidWalletPay.render(selector, options)` — vanilla JS / script-tag integration
- `FluidWalletPay.open(options)` — programmatic overlay (no DOM button needed)
- `FluidWalletPay.verifyWebhook(rawBody, signature, secret)` — HMAC-SHA256 webhook verification (Node + browser)
- `FluidPayButton` React component (`@fluidwallet/pay/react`)
- `FluidPayCheckout` React component — render checkout overlay directly
- `FluidPayAPI` class — server-side helper for `createSession` and `getPayment`
- Full TypeScript types: `PaymentReceipt`, `FluidPayOptions`, `FluidPayReactProps`, `WebhookEvent`, `CreatePaymentSessionRequest/Response`
- Supported networks: Ethereum Mainnet + Base (ETH and USDC)
- Webhook events: `payment.confirmed`, `payment.pending`, `payment.failed`, `payment.underpaid`
- Integration examples: Vanilla HTML, React/Next.js, Shopify Liquid, WooCommerce PHP

---

## [Unreleased]

### Coming Soon
- Solana (SOL + USDC) support
- Polygon (MATIC) support
- `FluidPayButton` for Vue 3
- `FluidPayButton` for Svelte
- Built-in QR code fallback for mobile
