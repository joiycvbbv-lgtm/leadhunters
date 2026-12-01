export type LimitedBodyResult =
  | { ok: true; bytes: Uint8Array }
  | { ok: false; status: 400 | 413 };

/** Read a request body while enforcing its actual streamed size, not just Content-Length. */
export async function readLimitedBody(request: Request, maxBytes: number): Promise<LimitedBodyResult> {
  const declaredLength = request.headers.get("content-length");
  if (/^\d+$/.test(declaredLength || "") && Number(declaredLength) > maxBytes) {
    await request.body?.cancel().catch(() => undefined);
    return { ok: false, status: 413 };
  }

  const reader = request.body?.getReader();
  if (!reader) return { ok: true, bytes: new Uint8Array() };

  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, status: 413 };
      }
      chunks.push(value);
    }
  } catch {
    await reader.cancel().catch(() => undefined);
    return { ok: false, status: 400 };
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, bytes };
}
