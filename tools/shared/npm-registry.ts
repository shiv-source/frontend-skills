/** Default timeout for outbound registry requests. */
export const REQUEST_TIMEOUT_MS = 30_000

/** Build an aborting signal for a request timeout. */
export function timeoutSignal(timeoutMs = REQUEST_TIMEOUT_MS): AbortSignal {
  return AbortSignal.timeout(timeoutMs)
}

/** Fetch every published version name for a package from the npm registry. */
export async function fetchPackageVersions(
  name: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<string[]> {
  const url = `https://registry.npmjs.org/${encodeURIComponent(name)}`
  const response = await fetchImpl(url, {
    headers: { Accept: 'application/json' },
    signal: timeoutSignal(timeoutMs),
  })
  if (!response.ok) throw new Error(`npm registry request failed for ${name}: HTTP ${response.status}`)
  let data: unknown
  try {
    data = await response.json()
  } catch {
    throw new Error(`npm registry returned invalid JSON for ${name}`)
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error(`npm registry payload for ${name} has no versions map`)
  }
  const versions = (data as Record<string, unknown>).versions
  if (typeof versions !== 'object' || versions === null || Array.isArray(versions)) {
    throw new Error(`npm registry payload for ${name} has no versions map`)
  }
  return Object.keys(versions as Record<string, unknown>)
}
