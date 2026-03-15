# My Fitness App

## Current State
A fitness tracking app with BMI calculator, workout tracker, and daily goal tracker. Backend stores workout logs per session. No authentication or payment.

## Requested Changes (Diff)

### Add
- Stripe subscription paywall: users must pay a monthly fee to access the app
- Internet Identity login (required for Stripe integration)
- Subscription status check on app load — show paywall if not subscribed
- "Subscribe" button that initiates Stripe checkout
- Post-payment: unlock full app (BMI, Workout Tracker, Daily Goal)

### Modify
- App entry point: show login/paywall screen before fitness features
- Workout logs tied to authenticated principal instead of anonymous session

### Remove
- Anonymous session-based workout logging (replace with principal-based)

## Implementation Plan
1. Select `stripe` and `authorization` Caffeine components
2. Generate Motoko backend with subscription check, workout log tied to principal
3. Build frontend paywall: login screen → subscription screen → fitness app
4. Wire Stripe checkout and subscription status using Caffeine stripe component
