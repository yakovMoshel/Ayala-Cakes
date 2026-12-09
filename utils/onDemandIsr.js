/**
 * Re-export from a dynamic [slug] page to enable on-demand ISR.
 *
 * Next.js 14 renders a dynamic route on every request unless it exports
 * generateStaticParams, even when the page sets `revalidate`. Returning an
 * empty list builds no pages ahead of time: each slug renders on its first
 * visit, is cached for `revalidate` seconds, and is refreshed sooner by
 * revalidatePath from the admin API routes.
 */
export async function generateStaticParams() {
  return [];
}
