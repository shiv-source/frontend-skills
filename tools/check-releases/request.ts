/** Default timeout for outbound registry and GitHub requests. */
export const REQUEST_TIMEOUT_MS = 30_000

/** Build an aborting signal for a request timeout. */
export function timeoutSignal(timeoutMs = REQUEST_TIMEOUT_MS): AbortSignal {
  return AbortSignal.timeout(timeoutMs)
}
