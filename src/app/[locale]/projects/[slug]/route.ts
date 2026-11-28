import type { NextRequest } from 'next/server';
import { defaultLocale, locales, type Locale } from '@/i18n/config';
import { resolveProjectSlug } from '@/lib/content';

// Listings moved from /projects/<slug>/ to /properties/<slug>/ in November 2026.
// This answers the old addresses with one permanent redirect to the listing's
// current address. It looks the listing up instead of only swapping the path, so
// links from before listing slugs ended in an id (the ones search engines and
// shared messages still hold) arrive in a single hop rather than two. The query
// string (?unit=, utm_*) is carried over.
//
// The old index and its pages (/projects/, /projects/page/N/) are redirected in
// next.config.mjs.
export async function GET(
  request: NextRequest,
  { params }: { params: { locale: string; slug: string } }
) {
  if (!locales.includes(params.locale as Locale)) {
    return new Response(null, { status: 404 });
  }

  // An address we no longer know (a sold or withdrawn listing), or a failed
  // lookup, still moves to /properties/, where the listing page takes over and
  // shows the site's own "not found" page when the listing is gone.
  let slug = params.slug;
  try {
    const resolved = await resolveProjectSlug(params.slug);
    if (resolved) slug = resolved.project.slug;
  } catch (error) {
    console.error('[projects redirect] could not look up listing', params.slug, error);
  }

  const prefix = params.locale === defaultLocale ? '' : `/${params.locale}`;
  const location = `${prefix}/properties/${encodeURIComponent(slug)}/${request.nextUrl.search}`;
  return new Response(null, { status: 308, headers: { Location: location } });
}
