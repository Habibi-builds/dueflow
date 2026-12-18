// What the UI may show when a request fails. Only short text messages written by our own API
// routes get through; anything else (an HTML error page, a platform error object, "Failed to fetch")
// becomes a plain fallback.

/** The route's own `error` text, or the fallback. */
export function apiErrorText(data: unknown, fallback: string): string {
  const e = data && typeof data === "object" ? (data as { error?: unknown }).error : null;
  return typeof e === "string" && e.trim() && e.length <= 200 ? e : fallback;
}

/** An error whose message is safe to show as is. */
export class ShownError extends Error {}

/** The message to show for a caught error. */
export function shownMessage(err: unknown, fallback: string): string {
  return err instanceof ShownError ? err.message : fallback;
}

export const NETWORK_MESSAGE = "Couldn't reach Dueflow. Check your connection and try again.";
