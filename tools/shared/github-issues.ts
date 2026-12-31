import { REQUEST_TIMEOUT_MS, timeoutSignal } from './npm-registry.ts'
import type { ExistingIssue } from './release-issues.ts'

const API_BASE = 'https://api.github.com'

/** Minimal issue payload accepted by the GitHub client. */
export interface IssuePayload {
  title: string
  body: string
  labels: string[]
}

/** Build GitHub REST headers for a token. */
function githubHeaders(token: string, withBody = false): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(withBody ? { 'Content-Type': 'application/json' } : {}),
  }
}

/** Extract the rel="next" URL from a GitHub Link header. */
function nextLink(header: string | null): string | null {
  if (header === null) return null
  for (const part of header.split(',')) {
    const match = /<([^>]+)>;\s*rel="next"/.exec(part.trim())
    if (match !== null) return match[1]
  }
  return null
}

/** Parse a GitHub issue payload entry into the fields needed for dedupe. */
function parseIssue(value: unknown): ExistingIssue | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  const record = value as Record<string, unknown>
  if ('pull_request' in record) return null
  if (typeof record.number !== 'number') return null
  if (record.state !== 'open' && record.state !== 'closed') return null
  if (record.body !== null && typeof record.body !== 'string') return null
  return { number: record.number, state: record.state, body: record.body }
}

/** List every issue, open and closed, following pagination without label filtering. */
export async function listExistingIssues(
  repo: string,
  token: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<ExistingIssue[]> {
  const issues: ExistingIssue[] = []
  const seen = new Set<string>()
  let url: string | null = `${API_BASE}/repos/${repo}/issues?state=all&per_page=100`
  while (url !== null) {
    if (seen.has(url)) throw new Error('GitHub issue pagination loop detected')
    seen.add(url)
    const response = await fetchImpl(url, {
      headers: githubHeaders(token),
      signal: timeoutSignal(timeoutMs),
    })
    if (!response.ok) throw new Error(`GitHub issue listing failed: HTTP ${response.status}`)
    const data: unknown = await response.json()
    if (!Array.isArray(data)) throw new Error('GitHub issue listing returned a non-array payload')
    for (const value of data) {
      const issue = parseIssue(value)
      if (issue !== null) issues.push(issue)
    }
    const next = nextLink(response.headers.get('link'))
    if (next !== null && !next.startsWith(`${API_BASE}/`)) {
      throw new Error(`Unexpected GitHub pagination URL: ${next}`)
    }
    url = next
  }
  return issues
}

/** Create the version-watch label when it does not exist yet. */
export async function ensureLabel(
  repo: string,
  token: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<void> {
  const existing = await fetchImpl(`${API_BASE}/repos/${repo}/labels/version-watch`, {
    headers: githubHeaders(token),
    signal: timeoutSignal(timeoutMs),
  })
  if (existing.ok) return
  if (existing.status !== 404) throw new Error(`GitHub label lookup failed: HTTP ${existing.status}`)
  const created = await fetchImpl(`${API_BASE}/repos/${repo}/labels`, {
    method: 'POST',
    headers: githubHeaders(token, true),
    body: JSON.stringify({
      name: 'version-watch',
      color: '0e8a16',
      description: 'Tracked dependency version update',
    }),
    signal: timeoutSignal(timeoutMs),
  })
  if (!created.ok) throw new Error(`GitHub label creation failed: HTTP ${created.status}`)
}

/** Create one issue from a plan and return its issue number. */
export async function createIssue(
  repo: string,
  token: string,
  plan: IssuePayload,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<number> {
  const response = await fetchImpl(`${API_BASE}/repos/${repo}/issues`, {
    method: 'POST',
    headers: githubHeaders(token, true),
    body: JSON.stringify({ title: plan.title, body: plan.body, labels: plan.labels }),
    signal: timeoutSignal(timeoutMs),
  })
  if (!response.ok) throw new Error(`GitHub issue creation failed: HTTP ${response.status}`)
  const data: unknown = await response.json()
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error('GitHub issue creation returned an invalid payload')
  }
  const number = (data as Record<string, unknown>).number
  if (typeof number !== 'number') throw new Error('GitHub issue creation returned no issue number')
  return number
}
