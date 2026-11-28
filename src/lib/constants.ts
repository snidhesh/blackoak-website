export const COMPANY = {
  name: 'BlackOak Real Estate',
  tagline: 'A global luxury real estate firm delivering expert guidance, exclusive opportunities, and tailored investment services.',
  email: 'info@blackoak-re.com',
  phone: '+971 4 398 9055',
  whatsapp: 'https://wa.me/971501046890',
} as const;

export const ADDRESSES = {
  dubai: {
    label: 'Dubai',
    lines: [
      'Marina Plaza, Office 1406, Dubai Marina',
      'Dubai, UAE',
    ],
  },
  london: {
    label: 'London',
    lines: [
      '71-75 Shelton Street, London, WC2H 9JQ,',
      'United Kingdom',
    ],
  },
} as const;

export const SOCIAL_LINKS = [
  { platform: 'facebook', url: 'https://www.facebook.com/BlackOakRealEstate/', icon: 'Facebook' },
  { platform: 'linkedin', url: 'https://ae.linkedin.com/company/blackoak-real-estate', icon: 'Linkedin' },
  { platform: 'whatsapp', url: 'https://wa.me/971501046890', icon: 'MessageCircle' },
  { platform: 'instagram', url: 'https://www.instagram.com/blackoakdubai/', icon: 'Instagram' },
  { platform: 'tiktok', url: 'https://www.tiktok.com/@blackoak.realestate', icon: 'TikTok' },
  { platform: 'youtube', url: 'https://www.youtube.com/@blackoakrealestate', icon: 'Youtube' },
] as const;

export const PHONE_PREFIX = '+971';

// localStorage flag set once a visitor subscribes on Market Intelligence or the
// Intelligence Hub. Read by the gate components and the pages' pre-paint inline
// script, so it lives here rather than in a 'use client' component file.
export const MI_SUBSCRIBED_STORAGE_KEY = 'blackoak-mi-subscribed';

// Runs before first paint so returning subscribers never see the locked state
// (globals.css reveals gated content when data-mi-unlocked is set). localStorage
// throws when storage is blocked, hence the try/catch: on failure the visitor
// simply sees the gate.
export const MI_PRE_PAINT_UNLOCK_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(
  MI_SUBSCRIBED_STORAGE_KEY
)})==='1'){document.documentElement.dataset.miUnlocked='1'}}catch(e){}`;

// Hub variant: when the middleware bounced the visitor here with ?next=, the cookie
// is missing or expired, so the tiles must show locked even for a browser that
// remembers an earlier subscription.
export const HUB_PRE_PAINT_UNLOCK_SCRIPT = `try{if(!/[?&]next=/.test(location.search)&&localStorage.getItem(${JSON.stringify(
  MI_SUBSCRIBED_STORAGE_KEY
)})==='1'){document.documentElement.dataset.miUnlocked='1'}}catch(e){}`;

// Where a subscription was started. Travels inside the signed challenge so the
// team email and the verification copy can say which product was unlocked.
export const SUBSCRIBE_SOURCES = ['market-intelligence', 'intelligence-hub'] as const;
export type SubscribeSource = (typeof SUBSCRIBE_SOURCES)[number];
export const SUBSCRIBE_SOURCE_LABELS: Record<SubscribeSource, string> = {
  'market-intelligence': 'Market Intelligence',
  'intelligence-hub': 'Intelligence Hub',
};

// Temporary switch: with NEWSLETTER_SKIP_VERIFICATION=1 the subscribe form lets the
// visitor in on the details step, without emailing a 6-digit code. For when the
// email service cannot send (for example its quota has run out). While it is on,
// addresses are not proven: anyone can type any address. Remove the variable and
// redeploy to bring the code back.
export const skipEmailVerification = (): boolean => process.env.NEWSLETTER_SKIP_VERIFICATION === '1';

// The Briefing: static site on a separate Vercel project, proxied by the
// middleware under /briefing once the visitor holds the access cookie.
export const BRIEFING_ORIGIN = 'https://blackoak-briefing.vercel.app';
export const INTEL_ACCESS_COOKIE = 'blackoak-intel-access';
export const INTEL_ACCESS_TTL_MS = 90 * 24 * 60 * 60 * 1000;

// Ungated preview link: /briefing/?key=<BRIEFING_PREVIEW_KEY> mints the same access
// cookie without a subscription (for reviewers, sponsors, press), then redirects to
// the clean /briefing/ address so the key never sits in the visitor's URL bar.
// Shorter-lived than a subscriber's cookie so a leaked link ages out sooner.
export const BRIEFING_PREVIEW_PARAM = 'key';
export const BRIEFING_PREVIEW_TTL_MS = 30 * 24 * 60 * 60 * 1000;

// Monday "new edition" email. Every subscriber gets a personal link,
// /briefing/?s=<token>, that mints the access cookie without the subscribe form and
// then lands on the clean /briefing/ address (see src/lib/briefing-link.ts). The
// link lasts until the day after the next edition and opens on a few browsers only,
// so a forwarded email cannot unlock the Briefing for a whole group.
export const BRIEFING_PUBLIC_ORIGIN = 'https://www.blackoak-re.com';
export const BRIEFING_LINK_PARAM = 's';
export const BRIEFING_LINK_TTL_MS = 8 * 24 * 60 * 60 * 1000;
export const BRIEFING_LINK_MAX_BROWSERS = 3;
export const BRIEFING_OPEN_PATH = '/api/briefing/open/';
export const BRIEFING_UNSUBSCRIBE_PATH = '/api/briefing/unsubscribe/';

/** Listings shown per page on /properties/ and its /properties/page/N/ pages. */
export const PROJECTS_PER_PAGE = 24;
