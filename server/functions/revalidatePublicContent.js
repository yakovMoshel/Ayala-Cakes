import { revalidatePath } from 'next/cache';

/** The path as given, plus its percent-encoded form for Hebrew slugs. */
function pathVariants(path) {
  const variants = [path];
  try {
    const encoded = encodeURI(decodeURI(path));
    if (encoded !== path) variants.push(encoded);
  } catch {
    // Malformed percent-encoding: keep the path as given.
  }
  return variants;
}

/** Drop cached public pages and the sitemap after a catalog write. */
export function revalidatePublicContent(paths = []) {
  const targets = new Set(['/sitemap.xml', ...paths.filter(Boolean).flatMap(pathVariants)]);
  for (const target of targets) {
    revalidatePath(target);
  }
}
