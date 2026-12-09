import { notFound, permanentRedirect } from 'next/navigation';
import LandingPageView from '@/Components/LandingPageView';
import { getPublicLanding } from '@/server/BL/landingPageService';
import { connectToMongo } from '@/server/DL/connectToMongo';
import { buildLandingMetadata } from '@/utils/landingPageContent';
import { encodedPathSegment, slugFromParam } from '@/utils/redirectPath';
import { serializeData } from '@/utils/serialization';

// ISR: revalidated hourly + on demand when a landing page is edited (see landingPageService)
export const revalidate = 3600;
export { generateStaticParams } from '@/utils/onDemandIsr';

// Old capitalized URLs (e.g. /Blog, from before the folder rename) fall through to [slug] on a
// case-sensitive host. Redirect them here: a next.config redirect may match case-insensitively and loop.
const LOWERCASE_ROUTES = new Set(['blog', 'shop', 'about', 'privacy', 'terms', 'favorites']);

function redirectIfWrongCase(slug) {
    const lower = slug.toLowerCase();
    if (lower !== slug && LOWERCASE_ROUTES.has(lower)) permanentRedirect(`/${lower}`);
}

export async function generateMetadata({ params }) {
    const slug = slugFromParam(params.slug);
    redirectIfWrongCase(slug);
    await connectToMongo();
    const resolved = await getPublicLanding(slug);
    if (!resolved?.page || resolved.redirectSlug || resolved.page.template !== 'workshop') return {};
    return buildLandingMetadata(resolved.page);
}

export default async function LandingSlugPage({ params }) {
    const slug = slugFromParam(params.slug);
    redirectIfWrongCase(slug);
    await connectToMongo();
    const resolved = await getPublicLanding(slug);
    if (!resolved?.page || resolved.page.template !== 'workshop') notFound();
    if (resolved.redirectSlug) permanentRedirect(`/${encodedPathSegment(resolved.redirectSlug)}`);
    return <LandingPageView page={serializeData(resolved.page)} />;
}
