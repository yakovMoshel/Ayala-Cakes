/**
 * Slug from a dynamic route param, for previousSlugs lookup.
 * Next decodes the param once. A request can still arrive percent-encoded
 * (spaces as %20, or the whole Hebrew segment). Decode one more time when
 * a % remains. Invalid percent-encoding is kept so the lookup does not throw.
 */
export function slugFromParam(param) {
  const value = Array.isArray(param) ? param[0] : param;
  if (typeof value !== 'string' || value.length === 0) return '';
  if (!value.includes('%')) return value;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * One path segment safe for a Location header.
 * Header values must be Latin-1. Unencoded Hebrew makes permanentRedirect
 * fail the response (HTTP 500) instead of sending 308.
 * ASCII slugs (hyphens, English) are unchanged.
 */
export function encodedPathSegment(slug) {
  return encodeURIComponent(slug);
}

/** Public path for a post slug, percent-encoded for a redirect Location. */
export function blogPostPath(slug) {
  return `/blog/${encodedPathSegment(slug)}`;
}
