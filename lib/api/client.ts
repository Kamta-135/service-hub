const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

if (
  typeof window !== "undefined" &&
  process.env.NODE_ENV === "production" &&
  !process.env.NEXT_PUBLIC_API_URL
) {
  // This exact mistake (missing env var -> silently calling localhost) cost
  // days once. Make it impossible to miss in the browser console.
  console.error("NEXT_PUBLIC_API_URL is not set - the app is trying to reach localhost:8000.");
}

// Render's free tier can take ~50s to wake up, so allow for that before giving up.
const REQUEST_TIMEOUT_MS = 60_000;
const COLD_START_RETRY_DELAY_MS = 2_500;

export class ApiError extends Error {
  status: number;
  detail: unknown;
  constructor(status: number, detail: unknown) {
    super(typeof detail === "string" ? detail : JSON.stringify(detail));
    this.status = status;
    this.detail = detail;
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  token?: string | null;
}

/**
 * Thin fetch wrapper: builds the full URL, sets JSON headers, attaches the
 * bearer token when given, and throws ApiError on non-2xx so callers can
 * `catch (e) { if (e instanceof ApiError) ... }` instead of checking
 * `res.ok` everywhere.
 */
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, token, headers, ...rest } = options;

  const method = (rest.method || "GET").toUpperCase();

  async function attempt(): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      return await fetch(`${API_URL}${path}`, {
        ...rest,
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  let res: Response;
  try {
    res = await attempt();
  } catch (err) {
    // Only GETs are retried: repeating a POST could double-submit (e.g. burn an OTP).
    if (method !== "GET") throw err;
    await new Promise((r) => setTimeout(r, COLD_START_RETRY_DELAY_MS));
    res = await attempt();
  }

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json() : undefined;

  if (!res.ok) {
    throw new ApiError(res.status, data?.detail ?? res.statusText);
  }
  return data as T;
}
