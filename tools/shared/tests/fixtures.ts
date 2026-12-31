/** Build a JSON Response for fake fetch implementations. */
export function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  })
}

export interface FetchCall {
  url: string
  method: string
  headers: Headers
  body: unknown
  signal: AbortSignal | null | undefined
}

/** Create a fake fetch that records calls and delegates to a handler. */
export function fakeFetch(handler: (call: FetchCall) => Response | Promise<Response>): {
  fetchImpl: typeof fetch
  calls: FetchCall[]
} {
  const calls: FetchCall[] = []
  const fetchImpl = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    const method = init?.method ?? 'GET'
    const headers = new Headers(init?.headers)
    let body: unknown
    if (typeof init?.body === 'string') body = JSON.parse(init.body)
    const call = { url, method, headers, body, signal: init?.signal }
    calls.push(call)
    return handler(call)
  }
  return { fetchImpl: fetchImpl as typeof fetch, calls }
}
