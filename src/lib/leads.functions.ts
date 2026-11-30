import { createServerFn } from "@tanstack/react-start";

// A chave do Google Places deve existir somente nas variáveis de ambiente
// do servidor. Nunca mantenha uma chave de API no código-fonte.
function getPlacesKey() {
  return process.env.GOOGLE_PLACES_KEY?.trim() || "";
}

export type Lead = {
  id: string;
  name: string;
  category: string;
  phone: string;
  rating: number;
  reviews: number;
  address: string;
  mapsUrl: string | null;
  /** true = aberta agora, false = fechada agora, null = Google não informa horário */
  openNow: boolean | null;
  hoursToday: string | null;
  businessStatus: string;
  /** site que o Google mostra para a empresa (null = não tem) */
  website: string | null;
  /** none = sem site, social = só Instagram/Facebook/Linktree etc., site = tem site próprio */
  siteKind: "none" | "social" | "site";
  /** quando o Google Places retornou estes dados; não valida se o site continua ativo */
  observedAt: string;
  /** Google Place ID, usado para solicitar metadados de foto atuais. */
  placeId?: string | null;
  /** URL temporária de foto do Google Places; não deve ser persistida. */
  photoUrl?: string | null;
  photoAttribution?: { label: string; url: string | null } | null;
  photoName?: string | null;
};

const SOCIAL_HOSTS =
  /(^|\.)(instagram\.com|facebook\.com|fb\.com|fb\.me|m\.me|linktr\.ee|wa\.me|whatsapp\.com|t\.me|tiktok\.com|youtube\.com|youtu\.be|twitter\.com|x\.com|ifood\.com\.br|taplink\.cc|linkr\.bio|lnk\.bio|bio\.link|beacons\.ai|allmylinks\.com|g\.page|business\.site|google\.com)$/i;

function siteKindOf(url: string | undefined): "none" | "social" | "site" {
  if (!url) return "none";
  try {
    return SOCIAL_HOSTS.test(new URL(url).hostname) ? "social" : "site";
  } catch {
    return "site";
  }
}

export type SearchResult =
  | {
      ok: true;
      leads: Lead[];
      scanned: number;
      withSite: number;
      asked: number;
      usage: { used: number; limit: number };
    }
  | { ok: false; error: string };

type Input = {
  city: string;
  countryCode?: string;
  niche: string;
  neighborhood?: string;
  minReviews?: number;
  mobileOnly?: boolean;
  openOnly?: boolean;
  broad?: boolean;
  siteMode?: "sem" | "social" | "todas";
  minRating: number;
  quantity: number;
  accessKey: string;
  deviceId: string;
};

export type KeyCheck =
  | {
      ok: true;
      info: {
        kind: "full" | "test" | "free";
        planId: string;
        buyer: string;
        expiresAt: string | null;
        dailyLimit: number;
        usedToday: number;
      };
    }
  | { ok: false; code: string };

type Place = {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  types?: string[];
  googleMapsUri?: string;
  businessStatus?: string;
  currentOpeningHours?: { openNow?: boolean; weekdayDescriptions?: string[] };
  photos?: Array<{ name?: string; authorAttributions?: Array<{ displayName?: string; uri?: string }> }>;
};

const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.nationalPhoneNumber",
  "places.internationalPhoneNumber",
  "places.websiteUri",
  "places.rating",
  "places.userRatingCount",
  "places.types",
  "places.googleMapsUri",
  "places.businessStatus",
  "places.currentOpeningHours",
  "places.photos",
  "nextPageToken",
].join(",");

function digits(value: string) {
  let phone = value.replace(/\D/g, "");
  if (phone.startsWith("55") && phone.length > 11) phone = phone.slice(2);
  return phone;
}

function todayHours(lines?: string[]) {
  if (!lines?.length) return null;
  const weekday = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    timeZone: "America/Sao_Paulo",
  });
  const index = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(weekday);
  const line = lines[index];
  if (!line) return null;
  return line.slice(line.indexOf(":") + 1).trim() || null;
}

function toLead(place: Place, index: number, city: string): Lead | null {
  const raw = place.nationalPhoneNumber || place.internationalPhoneNumber || "";
  const phone = digits(raw);
  if (!phone) return null;
  const types = place.types ?? [];
  const category =
    types.find((type) => type !== "point_of_interest" && type !== "establishment") ||
    types[0] ||
    "Empresa";
  return {
    id: place.id || `place-${index}`,
    placeId: place.id || null,
    name: place.displayName?.text || "Sem nome",
    category: category.replace(/_/g, " "),
    phone,
    rating: place.rating || 0,
    reviews: place.userRatingCount || 0,
    address: place.formattedAddress || city,
    mapsUrl: place.googleMapsUri || null,
    openNow:
      typeof place.currentOpeningHours?.openNow === "boolean" ? place.currentOpeningHours.openNow : null,
    hoursToday: todayHours(place.currentOpeningHours?.weekdayDescriptions),
    businessStatus: place.businessStatus || "OPERATIONAL",
    website: place.websiteUri || null,
    siteKind: siteKindOf(place.websiteUri),
    observedAt: new Date().toISOString(),
    photoName: place.photos?.[0]?.name || null,
    photoAttribution: place.photos?.[0]?.authorAttributions?.[0]?.displayName
      ? { label: place.photos[0].authorAttributions[0].displayName!, url: place.photos[0].authorAttributions[0].uri || null }
      : null,
  };
}

async function fetchPage(query: string, apiKey: string, pageToken?: string, countryCode = "BR") {
  const body: Record<string, unknown> = {
    textQuery: query,
    maxResultCount: 20,
    languageCode: ({ BR: "pt-BR", PT: "pt-PT", US: "en", CA: "en", GB: "en", AU: "en", IE: "en", ES: "es", MX: "es", FR: "fr", DE: "de", IT: "it" } as Record<string, string>)[countryCode] || "en",
    regionCode: countryCode,
  };
  if (pageToken) body.pageToken = pageToken;

  const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": FIELD_MASK,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });

  const payload = (await response.json().catch(() => null)) as {
    places?: Place[];
    nextPageToken?: string;
    error?: { message?: string };
  } | null;

  if (!response.ok) {
    return { ok: false as const, error: payload?.error?.message || `Google recusou a busca (${response.status}).` };
  }

  return {
    ok: true as const,
    places: payload?.places ?? [],
    nextPageToken: payload?.nextPageToken,
  };
}

export const searchPlaces = createServerFn({ method: "POST" })
  .validator((data: Input) => {
    const city = String(data.city || "").trim().slice(0, 120);
    const countryCode = /^[A-Z]{2}$/.test(String(data.countryCode || "")) ? String(data.countryCode) : "BR";
    const niche = String(data.niche || "").trim().slice(0, 60);
    const neighborhood = String(data.neighborhood || "").trim().slice(0, 60);
    const minReviews = Math.max(0, Math.min(1000, Math.round(Number(data.minReviews) || 0)));
    const mobileOnly = Boolean(data.mobileOnly);
    const openOnly = Boolean(data.openOnly);
    const broad = Boolean(data.broad);
    const siteMode = data.siteMode === "todas" ? "todas" : data.siteMode === "sem" ? "sem" : "social";
    const requestedRating = Number(data.minRating);
    const minRating = Number.isFinite(requestedRating) ? Math.max(0, Math.min(5, requestedRating)) : 0;
    const quantity = Math.min(60, Math.max(1, Math.round(Number(data.quantity) || 10)));
    const accessKey = String(data.accessKey || "");
    const deviceId = String(data.deviceId || "");
    if (!city) throw new Error("Escolha uma cidade.");
    return { city, countryCode, niche, neighborhood, minReviews, mobileOnly, openOnly, broad, siteMode, minRating, quantity, accessKey, deviceId };
  })
  .handler(async ({ data }): Promise<SearchResult> => {
    const countryCode = data.countryCode || "BR";
    const placesKey = getPlacesKey();
    if (!placesKey) {
      return {
        ok: false,
        error: "A busca ainda não está configurada. O administrador precisa adicionar GOOGLE_PLACES_KEY nas variáveis de ambiente.",
      };
    }
    const { checkAccess, consumeSearch, refundSearch } = await import("./keys.server");
    const access = await checkAccess(data.accessKey, data.deviceId, false);
    if (!access.ok) return { ok: false, error: access.code };
    const limit = access.info.dailyLimit;
    const allowedQuantity = data.quantity;
    const used = await consumeSearch(access.keyId, limit);
    if (used === null) return { ok: false, error: "LIMITE_DIARIO" };
    const area = data.neighborhood ? `${data.neighborhood}, ${data.city}` : data.city;
    const connector = countryCode === "BR" || countryCode === "PT" ? " em " : " in ";
    const query = data.niche ? `${data.niche}${connector}${area}` : `${countryCode === "BR" || countryCode === "PT" ? "empresas" : "businesses"}${connector}${area}`;
    const leads: Lead[] = [];
    const seen = new Set<string>();
    let scanned = 0;
    let withSite = 0;
    let pageToken: string | undefined;

    const take = (places: Place[], base: number) => {
      places.forEach((place, index) => {
        if (leads.length >= allowedQuantity) return;
        const kind = siteKindOf(place.websiteUri);
        if (kind === "site" ? data.siteMode !== "todas" : kind === "social" && data.siteMode === "sem") {
          withSite += 1;
          return;
        }
        // Empresa que o Google marca como fechada de vez não serve como lead.
        if (place.businessStatus === "CLOSED_PERMANENTLY") return;
        const lead = toLead(place, base + index, data.city);
        if (!lead || seen.has(lead.id)) return;
        if (lead.rating < data.minRating || lead.reviews < data.minReviews) return;
        if (data.mobileOnly && countryCode === "BR" && !(lead.phone.length === 11 && lead.phone[2] === "9")) return;
        if (data.openOnly && lead.openNow !== true) return;
        seen.add(lead.id);
        leads.push(lead);
      });
    };

    try {
      for (let page = 0; page < 3 && leads.length < allowedQuantity; page += 1) {
        if (page > 0) await new Promise((resolve) => setTimeout(resolve, 1800));
        const pageResult = await fetchPage(query, placesKey, pageToken, countryCode);
        if (!pageResult.ok) {
          await refundSearch(access.keyId);
          return pageResult;
        }
        scanned += pageResult.places.length;
        take(pageResult.places, page * 20);

        // Busca ampla: pergunta de outros jeitos ao Google para achar empresas que a primeira busca não trouxe.
        if (page === 0 && data.broad && leads.length < allowedQuantity) {
          const variants = data.niche
            ? [`${data.niche} ${area}`, `${data.niche} perto de ${area}`, `melhores ${data.niche} ${area}`]
            : [`comércio ${area}`, `serviços ${area}`];
          const extra = await Promise.all(variants.map((variant) => fetchPage(variant, placesKey, undefined, countryCode)));
          extra.forEach((result, position) => {
            if (!result.ok) return;
            scanned += result.places.length;
            take(result.places, 100 * (position + 1));
          });
        }

        pageToken = pageResult.nextPageToken;
        if (!pageToken) break;
      }
    } catch {
      await refundSearch(access.keyId);
      return { ok: false, error: "Não consegui falar com o Google. Tente de novo." };
    }

    // Photo names and media URLs are temporary; issue short-lived signed same-origin URLs for the live results.
    const photoExpires = Date.now() + 24 * 60 * 60 * 1000;
    const { signPlacePhoto } = await import("./place-photo-signature.server");
    for (const lead of leads) {
      if (!lead.photoName) continue;
      const photoName = lead.photoName;
      const signature = signPlacePhoto(photoName, photoExpires, placesKey);
      lead.photoUrl = `/api/place-photo?name=${encodeURIComponent(photoName)}&expires=${photoExpires}&signature=${signature}`;
      delete lead.photoName;
    }
    return { ok: true, leads, scanned, withSite, asked: allowedQuantity, usage: { used, limit } };
  });


export type LeadPhotoLookup =
  | { ok: true; photoUrl: string | null; photoAttribution: { label: string; url: string | null } | null }
  | { ok: false; error: string };

/** Busca a foto atual quando um lead salvo precisa de imagem. Não guarda nomes nem arquivos do Google. */
export const getLeadPhoto = createServerFn({ method: "POST" })
  .validator((data: { key: string; deviceId: string; placeId: string }) => ({
    key: String(data?.key ?? ""),
    deviceId: String(data?.deviceId ?? ""),
    placeId: String(data?.placeId ?? "").trim().slice(0, 255),
  }))
  .handler(async ({ data }): Promise<LeadPhotoLookup> => {
    const apiKey = getPlacesKey();
    if (!apiKey) return { ok: false, error: "FOTO_INDISPONIVEL" };
    if (!/^[A-Za-z0-9_-]{1,255}$/.test(data.placeId)) {
      return { ok: true, photoUrl: null, photoAttribution: null };
    }
    const { checkAccess } = await import("./keys.server");
    const access = await checkAccess(data.key, data.deviceId, false);
    if (!access.ok) return { ok: false, error: access.code };

    try {
      const detailsUrl = new URL("https://places.googleapis.com/v1/places/" + encodeURIComponent(data.placeId));
      const detailsResponse = await fetch(detailsUrl, {
        headers: { "X-Goog-Api-Key": apiKey, "X-Goog-FieldMask": "photos" },
        signal: AbortSignal.timeout(8000),
      });
      if (!detailsResponse.ok) {
        console.warn("[lead-photo] Google Place Details failed", detailsResponse.status);
        return { ok: true, photoUrl: null, photoAttribution: null };
      }
      const details = (await detailsResponse.json().catch(() => null)) as {
        photos?: Array<{
          name?: string;
          authorAttributions?: Array<{ displayName?: string; uri?: string }>;
        }>;
      } | null;
      const photo = details?.photos?.[0];
      const name = String(photo?.name ?? "");
      if (!/^places\/[^/]+\/photos\/[^/]+$/.test(name)) {
        return { ok: true, photoUrl: null, photoAttribution: null };
      }

      const resourcePath = name.split("/").map((segment) => encodeURIComponent(segment)).join("/");
      const mediaUrl = new URL(`https://places.googleapis.com/v1/${resourcePath}/media`);
      mediaUrl.searchParams.set("maxWidthPx", "720");
      mediaUrl.searchParams.set("skipHttpRedirect", "true");
      mediaUrl.searchParams.set("key", apiKey);
      const mediaResponse = await fetch(mediaUrl, {
        headers: { Accept: "application/json", "X-Goog-Api-Key": apiKey },
        signal: AbortSignal.timeout(10_000),
      });
      if (!mediaResponse.ok) {
        console.warn("[lead-photo] Google Place Photos failed", mediaResponse.status);
        return { ok: true, photoUrl: null, photoAttribution: null };
      }

      const media = (await mediaResponse.json().catch(() => null)) as { photoUri?: unknown } | null;
      const photoUri = typeof media?.photoUri === "string" ? media.photoUri : "";
      let imageUrl: URL;
      try {
        imageUrl = new URL(photoUri);
      } catch {
        return { ok: true, photoUrl: null, photoAttribution: null };
      }
      const host = imageUrl.hostname.toLowerCase();
      if (
        imageUrl.protocol !== "https:" ||
        !(host === "googleusercontent.com" || host.endsWith(".googleusercontent.com"))
      ) {
        console.warn("[lead-photo] Google returned an unexpected photo URL");
        return { ok: true, photoUrl: null, photoAttribution: null };
      }

      const attribution = photo?.authorAttributions?.[0];
      return {
        // O Google entrega uma URL temporária da imagem. Ela não é salva no lead.
        photoUrl: imageUrl.href,
        photoAttribution: attribution?.displayName
          ? { label: attribution.displayName.slice(0, 120), url: attribution.uri || null }
          : null,
        ok: true,
      };
    } catch {
      console.warn("[lead-photo] Photo lookup request failed");
      return { ok: true, photoUrl: null, photoAttribution: null };
    }
  });

export const checkAccessKey = createServerFn({ method: "POST" })
  .validator((data: { key: string; deviceId: string; bind?: boolean }) => ({
    key: String(data?.key || ""),
    deviceId: String(data?.deviceId || ""),
    bind: Boolean(data?.bind),
  }))
  .handler(async ({ data }): Promise<KeyCheck> => {
    try {
      const { dbConfigured } = await import("./db-app.server");
      if (!dbConfigured()) return { ok: false, code: "SEM_BANCO" };
      const { checkAccess } = await import("./keys.server");
      const access = await checkAccess(data.key, data.deviceId, data.bind);
      // Pequena espera nas tentativas erradas para travar adivinhação.
      if (!access.ok && access.code === "KEY_INVALIDA") await new Promise((resolve) => setTimeout(resolve, 700));
      return access.ok ? { ok: true, info: access.info } : { ok: false, code: access.code };
    } catch (error) {
      console.error("[checkAccessKey]", error);
      return { ok: false, code: "ERRO_SERVIDOR" };
    }
  });

