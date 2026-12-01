import { createFileRoute } from "@tanstack/react-router";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp", "image/avif", "image/gif"]);

function imageResponse(status: number) {
  return new Response(null, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function isGooglePhotoUrl(url: URL) {
  const host = url.hostname.toLowerCase();
  return url.protocol === "https:" &&
    !url.username &&
    !url.password &&
    (!url.port || url.port === "443") &&
    (host === "googleusercontent.com" || host.endsWith(".googleusercontent.com"));
}

async function readImageLimited(body: ReadableStream<Uint8Array> | null) {
  if (!body) return null;
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_IMAGE_BYTES) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value);
    }
  } catch {
    await reader.cancel().catch(() => undefined);
    return null;
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

function contentIsTooLarge(response: Response) {
  const length = response.headers.get("content-length") || "";
  return /^\d+$/.test(length) && Number(length) > MAX_IMAGE_BYTES;
}

async function fetchGoogleImage(startUrl: URL) {
  let target = startUrl;
  for (let redirects = 0; redirects <= 3; redirects += 1) {
    const response = await fetch(target, {
      headers: { Accept: "image/*" },
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      await response.body?.cancel().catch(() => undefined);
      if (!location || redirects === 3) return null;
      const next = new URL(location, target);
      if (!isGooglePhotoUrl(next)) return null;
      target = next;
      continue;
    }
    return response;
  }
  return null;
}

export const Route = createFileRoute("/api/place-photo")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const fetchSite = request.headers.get("sec-fetch-site");
        if (fetchSite && fetchSite !== "same-origin") return imageResponse(403);

        const params = new URL(request.url).searchParams;
        const photoName = params.get("name") || "";
        const expires = Number(params.get("expires"));
        const signature = params.get("signature") || "";
        const segments = photoName.split("/");
        if (
          photoName.length > 2048 ||
          segments.length !== 4 ||
          segments[0] !== "places" ||
          segments[2] !== "photos" ||
          !segments[1] ||
          !segments[3] ||
          !segments.slice(1).every((segment) => segment !== "." && segment !== ".." && !segment.includes("\\") && !/[\u0000-\u0020\u007f]/.test(segment))
        ) {
          return imageResponse(400);
        }

        const apiKey = process.env.GOOGLE_PLACES_KEY?.trim();
        if (!apiKey) return imageResponse(503);
        const now = Date.now();
        if (!Number.isFinite(expires) || expires <= now || expires > now + 25 * 60 * 60 * 1000) {
          return imageResponse(403);
        }

        const { verifyPlacePhotoSignature } = await import("@/lib/place-photo-signature.server");
        if (!verifyPlacePhotoSignature(photoName, expires, signature, apiKey)) {
          return imageResponse(403);
        }

        try {
          const resourcePath = segments.map((segment) => encodeURIComponent(segment)).join("/");
          const photoUrl = new URL("https://places.googleapis.com/v1/" + resourcePath + "/media");
          photoUrl.searchParams.set("maxWidthPx", "720");
          photoUrl.searchParams.set("skipHttpRedirect", "true");
          photoUrl.searchParams.set("key", apiKey);

          const photoResponse = await fetch(photoUrl, {
            headers: {
              Accept: "application/json, image/*",
              "X-Goog-Api-Key": apiKey,
            },
            signal: AbortSignal.timeout(10_000),
          });
          if (!photoResponse.ok) {
            console.warn("[place-photo] Google photo request failed", photoResponse.status);
            return imageResponse(photoResponse.status === 429 ? 429 : 502);
          }

          const mediaType = (photoResponse.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
          if (IMAGE_TYPES.has(mediaType) && photoResponse.body) {
            if (contentIsTooLarge(photoResponse)) return imageResponse(502);
            const image = await readImageLimited(photoResponse.body);
            if (!image) return imageResponse(502);
            return new Response(image, {
              headers: {
                "Content-Type": mediaType,
                "Cache-Control": "no-store",
                "Cross-Origin-Resource-Policy": "same-origin",
                "X-Content-Type-Options": "nosniff",
              },
            });
          }

          const jsonLength = photoResponse.headers.get("content-length") || "";
          if (/^\d+$/.test(jsonLength) && Number(jsonLength) > 64 * 1024) return imageResponse(502);
          const photoPayload = (await photoResponse.json().catch(() => null)) as { photoUri?: unknown } | null;
          if (typeof photoPayload?.photoUri !== "string") {
            console.warn("[place-photo] Google photo response did not include a photo URI");
            return imageResponse(502);
          }

          const imageUrl = new URL(photoPayload.photoUri);
          if (!isGooglePhotoUrl(imageUrl)) {
            console.warn("[place-photo] Google returned an unexpected photo host");
            return imageResponse(502);
          }

          const upstream = await fetchGoogleImage(imageUrl);
          if (!upstream) {
            console.warn("[place-photo] Google image redirect was rejected");
            return imageResponse(502);
          }
          const finalImageUrl = new URL(upstream.url || imageUrl.href);
          const contentType = (upstream.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
          if (!upstream.ok) {
            console.warn("[place-photo] Google image download failed", upstream.status);
            return imageResponse(upstream.status === 429 ? 429 : 502);
          }
          if (
            !isGooglePhotoUrl(finalImageUrl) ||
            !IMAGE_TYPES.has(contentType) ||
            !upstream.body ||
            contentIsTooLarge(upstream)
          ) {
            console.warn("[place-photo] Google image response was not a valid image", upstream.status);
            return imageResponse(502);
          }

          const image = await readImageLimited(upstream.body);
          if (!image) {
            console.warn("[place-photo] Google image exceeded the response size limit");
            return imageResponse(502);
          }
          return new Response(image, {
            headers: {
              "Content-Type": contentType,
              "Cache-Control": "no-store",
              "Cross-Origin-Resource-Policy": "same-origin",
              "X-Content-Type-Options": "nosniff",
            },
          });
        } catch {
          console.warn("[place-photo] Photo proxy request failed");
          return imageResponse(502);
        }
      },
    },
  },
});
