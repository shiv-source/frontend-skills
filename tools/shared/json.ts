/** A decoded JSON object with string keys and unknown values. */
export type JsonObject = Record<string, unknown>

/** True when a value is a non-array JSON object. */
export function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
