/**
 * Simple error logger for debugging purposes.
 * Requirements: 7.4
 */
export function logError(message: string, error?: unknown): void {
  const timestamp = new Date().toISOString();
  console.error(`[${timestamp}] ${message}`, error ?? '');
}
