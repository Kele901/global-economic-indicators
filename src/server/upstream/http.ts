import axios, { AxiosError, AxiosRequestConfig } from 'axios';

export const BROWSER_UA = 'Mozilla/5.0 (compatible; GlobalRatesApp/1.0; +https://github.com)';

const DEFAULT_RETRYABLE = new Set([403, 408, 425, 429, 500, 502, 503, 504]);

export class UpstreamError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * GET with jittered exponential backoff on transient statuses. Client errors
 * outside the retryable set (400, 404) fail immediately: a bad series id or
 * a missing dataflow will not start working on the second attempt.
 */
export async function getJsonWithRetry<T = unknown>(
  url: string,
  config: AxiosRequestConfig & { maxAttempts?: number; baseDelayMs?: number; label?: string } = {},
): Promise<T> {
  const { maxAttempts = 4, baseDelayMs = 500, label = 'upstream', ...axiosConfig } = config;
  let lastErr: AxiosError | null = null;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const response = await axios.get<T>(url, axiosConfig);
      return response.data;
    } catch (err) {
      const axErr = err as AxiosError;
      const status = axErr.response?.status;
      lastErr = axErr;
      if (attempt < maxAttempts - 1 && status && DEFAULT_RETRYABLE.has(status)) {
        const retryAfter = Number(axErr.response?.headers?.['retry-after']);
        const delay = Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : baseDelayMs * Math.pow(2, attempt) + Math.floor(Math.random() * 300);
        console.warn(`[${label}] ${status} on attempt ${attempt + 1}, retrying in ${delay}ms`);
        await sleep(delay);
        continue;
      }
      throw new UpstreamError(axErr.message, status ?? 502);
    }
  }
  throw new UpstreamError(lastErr?.message ?? `${label} request failed`, lastErr?.response?.status ?? 502);
}
