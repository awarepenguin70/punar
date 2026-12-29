import { practice, localResponse } from "../practice";
export async function request(
  path: string,
  data?: unknown,
  method = data ? "POST" : "GET",
  signal?: AbortSignal,
  timeout = path.startsWith("/api/assistant")
    ? 48000
    : path.startsWith("/api/shop/")
      ? 36000
      : 25000,
) {
  signal?.throwIfAborted();
  if (practice) return localResponse(path, data, method);
  const res = await fetch(path, {
    method,
    headers: {
      "X-Punar": "1",
      "Content-Type": data instanceof Blob ? "audio/wav" : "application/json",
    },
    body: data instanceof Blob ? data : JSON.stringify(data),
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(timeout)])
      : AbortSignal.timeout(timeout),
  });
  if (!res.ok) throw Error(String(res.status));
  return res;
}
export const json = async (
  path: string,
  data?: unknown,
  signal?: AbortSignal,
) => (await request(path, data, undefined, signal)).json();
