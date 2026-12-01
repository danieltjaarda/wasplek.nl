import Stripe from 'stripe';
import { kvGet, kvSet } from './redis';

let stripeClient: Stripe | null = null;
let currentMode: 'live' | 'test' | null = null;

// Force reset on module load to ensure fresh initialization
if (typeof process !== 'undefined' && process.env.STRIPE_MODE === 'live') {
  stripeClient = null;
  currentMode = null;
}

/**
 * Get the current Stripe mode (live or test)
 * Checks Redis first, then falls back to environment variable
 */
export async function getStripeMode(): Promise<'live' | 'test'> {
  try {
    const storedMode = await kvGet<string>('stripe:mode');
    if (storedMode === 'live' || storedMode === 'test') {
      return storedMode;
    }
  } catch (error) {
    console.warn('Failed to get Stripe mode from Redis:', error);
  }

  // Fallback to environment variable
  const envMode = process.env.STRIPE_MODE;
  if (envMode === 'live' || envMode === 'test') {
    return envMode;
  }

  // Default to live (production mode)
  // If you need to use test mode, set STRIPE_MODE=test in environment variables
  // or use the admin panel toggle
  return 'live';
}

/**
 * Set the Stripe mode (live or test)
 */
export async function setStripeMode(mode: 'live' | 'test'): Promise<void> {
  try {
    await kvSet('stripe:mode', mode);
    // Reset client so it will be recreated with new key
    stripeClient = null;
    currentMode = null;
  } catch (error) {
    console.error('Failed to set Stripe mode in Redis:', error);
    throw error;
  }
}

/**
 * Get the Stripe client, using the appropriate API key based on mode
 */
export async function getStripeClient(): Promise<Stripe> {
  const mode = await getStripeMode();
  
  // If client exists and mode hasn't changed, return cached client
  if (stripeClient && currentMode === mode) {
    return stripeClient;
  }

  // Get the appropriate API key based on mode
  // Priority: mode-specific key > legacy key
  let apiKey: string | undefined;
  if (mode === 'test') {
    apiKey = process.env.STRIPE_SECRET_KEY_TEST || process.env.STRIPE_SECRET_KEY;
  } else {
    // For live mode, prefer _LIVE suffix, but fallback to legacy key
    apiKey = process.env.STRIPE_SECRET_KEY_LIVE || process.env.STRIPE_SECRET_KEY;
  }

  if (!apiKey) {
    throw new Error(`STRIPE_SECRET_KEY${mode === 'test' ? '_TEST' : '_LIVE'} or STRIPE_SECRET_KEY is not configured`);
  }

  // Validate that we're using the correct key type
  const isLiveKey = apiKey.startsWith('sk_live_');
  const isTestKey = apiKey.startsWith('sk_test_');
  
  if (mode === 'live' && isTestKey) {
    console.warn('⚠️ WARNING: Stripe mode is LIVE but using TEST key! This will cause errors.');
  }
  if (mode === 'test' && isLiveKey) {
    console.warn('⚠️ WARNING: Stripe mode is TEST but using LIVE key!');
  }

  // Log which key is being used (first 10 chars for security)
  console.log(`🔑 Stripe ${mode.toUpperCase()} mode: Using ${isLiveKey ? 'LIVE' : isTestKey ? 'TEST' : 'UNKNOWN'} key starting with ${apiKey.substring(0, 10)}...`);

  // Create new client with the correct key
  stripeClient = new Stripe(apiKey, {
    apiVersion: '2026-02-25.clover',
  });
  currentMode = mode;
  
  return stripeClient;
}

