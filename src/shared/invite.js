export const INVITE_HASH_KEY = "web-highlighter-invite";

export function buildInviteLink(normalizedUrl, inviteToken) {
  const url = new URL(normalizedUrl);
  url.hash = `${INVITE_HASH_KEY}=${encodeURIComponent(inviteToken)}`;
  return url.toString();
}

export function readInviteTokenFromUrl(input) {
  const url = new URL(input);
  const hash = url.hash.startsWith("#") ? url.hash.slice(1) : url.hash;
  const params = new URLSearchParams(hash);

  return params.get(INVITE_HASH_KEY);
}

export function createInviteToken(pageId, randomValue = createRandomTokenPart()) {
  return `invite_${pageId}_${randomValue}`;
}

function createRandomTokenPart() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID().replaceAll("-", "");
  }

  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
}
