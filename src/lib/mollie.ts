import createMollieClient, { MollieClient } from '@mollie/api-client';
import { kvGet, kvSet } from './redis';

let mollieClient: MollieClient | null = null;
let currentMode: 'live' | 'test' | null = null;

/**
 * Get the current Mollie mode (live or test).
 * Checks Redis first, then falls back to environment variable.
 */
export async function getMollieMode(): Promise<'live' | 'test'> {
  try {
    const storedMode = await kvGet<string>('mollie:mode');
    if (storedMode === 'live' || storedMode === 'test') {
      return storedMode;
    }
  } catch (error) {
    console.warn('Failed to get Mollie mode from Redis:', error);
  }

  const envMode = process.env.MOLLIE_MODE;
  if (envMode === 'live' || envMode === 'test') {
    return envMode;
  }

  // Default to live (production) if not set
  return 'live';
}

/**
 * Set the Mollie mode (live or test).
 */
export async function setMollieMode(mode: 'live' | 'test'): Promise<void> {
  try {
    await kvSet('mollie:mode', mode);
    mollieClient = null;
    currentMode = null;
  } catch (error) {
    console.error('Failed to set Mollie mode in Redis:', error);
    throw error;
  }
}

/**
 * Get the Mollie client, using the appropriate API key based on mode.
 *
 * Env vars (in order of preference):
 *   - MOLLIE_API_KEY_LIVE / MOLLIE_API_KEY_TEST
 *   - MOLLIE_API_KEY (legacy fallback)
 */
export async function getMollieClient(): Promise<MollieClient> {
  const mode = await getMollieMode();

  if (mollieClient && currentMode === mode) {
    return mollieClient;
  }

  let apiKey: string | undefined;
  if (mode === 'test') {
    apiKey = process.env.MOLLIE_API_KEY_TEST || process.env.MOLLIE_API_KEY;
  } else {
    apiKey = process.env.MOLLIE_API_KEY_LIVE || process.env.MOLLIE_API_KEY;
  }

  if (!apiKey) {
    throw new Error(
      `MOLLIE_API_KEY${mode === 'test' ? '_TEST' : '_LIVE'} or MOLLIE_API_KEY is not configured`
    );
  }

  const isLiveKey = apiKey.startsWith('live_');
  const isTestKey = apiKey.startsWith('test_');

  if (mode === 'live' && isTestKey) {
    console.warn('⚠️ WARNING: Mollie mode is LIVE but using TEST key!');
  }
  if (mode === 'test' && isLiveKey) {
    console.warn('⚠️ WARNING: Mollie mode is TEST but using LIVE key!');
  }

  console.log(
    `🔑 Mollie ${mode.toUpperCase()} mode: Using ${
      isLiveKey ? 'LIVE' : isTestKey ? 'TEST' : 'UNKNOWN'
    } key starting with ${apiKey.substring(0, 10)}...`
  );

  mollieClient = createMollieClient({ apiKey });
  currentMode = mode;
  return mollieClient;
}
