const TRACKING_QUERY_PREFIXES = ["utm_"];
const TRACKING_QUERY_KEYS = new Set([
  "fbclid",
  "gclid",
  "igshid",
  "mc_cid",
  "mc_eid"
]);

export function normalizePageUrl(input) {
  const url = new URL(input);

  if (!["http:", "https:"].includes(url.protocol)) {
    throw new TypeError("Only http and https URLs can be highlighted");
  }

  url.hash = "";
  url.protocol = url.protocol.toLowerCase();
  url.hostname = url.hostname.toLowerCase();

  if (url.pathname.length > 1) {
    url.pathname = url.pathname.replace(/\/+$/u, "") || "/";
  }

  const sortedParams = [...url.searchParams.entries()]
    .filter(([key]) => !isTrackingQueryKey(key))
    .sort(([keyA, valueA], [keyB, valueB]) => {
      if (keyA === keyB) {
        return valueA.localeCompare(valueB);
      }

      return keyA.localeCompare(keyB);
    });

  url.search = "";

  for (const [key, value] of sortedParams) {
    url.searchParams.append(key, value);
  }

  return url.toString();
}

export function createPageId(input) {
  return `page_${hashString(normalizePageUrl(input))}`;
}

export function getPageIdentity(input) {
  const normalizedUrl = normalizePageUrl(input);

  return {
    pageId: `page_${hashString(normalizedUrl)}`,
    normalizedUrl
  };
}

function isTrackingQueryKey(key) {
  const normalizedKey = key.toLowerCase();

  return (
    TRACKING_QUERY_KEYS.has(normalizedKey) ||
    TRACKING_QUERY_PREFIXES.some((prefix) => normalizedKey.startsWith(prefix))
  );
}

function hashString(value) {
  let hash = 0x811c9dc5;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }

  return (hash >>> 0).toString(36);
}
