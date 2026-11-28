import { notFound, permanentRedirect } from 'next/navigation';
import Image from 'next/image';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { MapPin, ArrowLeft, ArrowRight } from 'lucide-react';
import { resolveProjectSlug, getSimilarProjects, toProjectListItem } from '@/lib/content';
import { formatArea } from '@/lib/formatters';
import { truncateForMeta } from '@/lib/utils';
import { getProjectName, getProjectDescription } from '@/lib/crm-transform';
import { propertyTypeLabel, isStudio, areaUnitLabel } from '@/lib/listing-labels';
import type { Locale } from '@/i18n/config';
import FormattedPrice from '@/components/ui/FormattedPrice';
import SectionLabel from '@/components/ui/SectionLabel';
import ListingContactCard from '@/components/sections/ListingContactCard';
import { toE164 } from '@/lib/crm-lead';
import { COMPANY } from '@/lib/constants';
import PropertyGrid from '@/components/sections/PropertyGrid';
import { Link } from '@/i18n/navigation';
import AnimateOnScroll from '@/components/shared/AnimateOnScroll';
import ExpandableText from '@/components/ui/ExpandableText';
import ListingGallery from '@/components/sections/ListingGallery';
import ShareButton from '@/components/ui/ShareButton';
import { describeAmenities } from '@/lib/amenities';

// Listing pages are rendered on first request and cached for five minutes
// (the same window as the listings index), so a visit or a crawler hit is
// served from the cache instead of rebuilding the page from the snapshot.
export const revalidate = 300;

interface Props {
  params: { slug: string; locale: string };
}

export async function generateStaticParams() {
  return [];
}

/** Site path of a listing in a locale (English has no prefix). */
function listingPath(slug: string, locale: string): string {
  return locale === 'en' ? `/properties/${slug}/` : `/${locale}/properties/${slug}/`;
}

/**
 * Loads the listing for the requested slug. An old URL for a listing that
 * still exists (edited title, or a pre-id slug) is redirected permanently to
 * its current URL; an unknown slug is a 404.
 */
async function loadListing(params: Props['params']) {
  const resolved = await resolveProjectSlug(params.slug);
  if (!resolved) notFound();
  if (!resolved.isCanonical) permanentRedirect(listingPath(resolved.project.slug, params.locale));
  return resolved.project;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await loadListing(params);
  const locale = params.locale as Locale;
  const tMeta = await getTranslations({ locale, namespace: 'metadata.projectDetail' });
  const tTypes = await getTranslations({ locale, namespace: 'forms.propertyTypes' });
  const tCommonMeta = await getTranslations({ locale, namespace: 'common' });

  const name = getProjectName(project, locale);
  const desc = getProjectDescription(project, locale);
  const offeringLabel = project.offering === 'sale' ? tMeta('forSale') : project.offering === 'rent' || project.offering === 'yearly' ? tMeta('forRent') : '';
  // Title: "<beds> Bedroom <type> for Sale in <building>, <community>" — the
  // listing name itself is broker shorthand ("3BR|Pool|Best Layout") and the
  // CRM address repeats it, which used to produce 180+ character titles.
  const locationLabel = [project.locationBuilding, project.locationCommunity || project.neighbourhood || 'Dubai']
    .filter(Boolean)
    .join(', ');
  const titleVars = { bedrooms: project.bedrooms, type: propertyTypeLabel(project.propertyType, tTypes), offering: offeringLabel, location: locationLabel };
  const title = (
    project.bedrooms > 0
      ? tMeta('titlePattern', titleVars)
      : isStudio(project)
        ? tMeta('titlePatternStudio', titleVars)
        : tMeta('titlePatternNoBedrooms', titleVars)
  )
    .replace(/\s{2,}/g, ' ')
    .trim();
  const area = `${formatArea(project.area, locale)} ${areaUnitLabel(project.areaUnit, tCommonMeta)}`.replace(/\.$/, '');
  const description = truncateForMeta(`${title}, Dubai. ${area}. ${desc}`, 155);

  return {
    title,
    description,
    keywords: [
      `${project.propertyType} ${offeringLabel} Dubai`.trim(),
      `${project.propertyType} ${project.location.address}`,
      `${project.bedrooms} bedroom ${project.propertyType} Dubai`,
      `luxury ${project.propertyType} Dubai`,
      `buy ${project.propertyType} ${project.neighbourhood || 'Dubai'}`,
      `Dubai ${project.propertyType} investment`,
      project.developer ? `${project.developer} Dubai` : '',
    ].filter(Boolean),
    openGraph: {
      title,
      description,
      type: 'website',
      locale: locale === 'fr' ? 'fr_FR' : locale === 'ar' ? 'ar_AE' : 'en_AE',
      url: locale === 'en' ? `https://www.blackoak-re.com/properties/${project.slug}/` : `https://www.blackoak-re.com/${locale}/properties/${project.slug}/`,
      images: [{ url: project.mainImage, width: 1200, height: 630, alt: name }],
    },
    alternates: {
      canonical: locale === 'en' ? `https://www.blackoak-re.com/properties/${project.slug}/` : `https://www.blackoak-re.com/${locale}/properties/${project.slug}/`,
      languages: {
        'x-default': `https://www.blackoak-re.com/properties/${project.slug}/`,
        en: `https://www.blackoak-re.com/properties/${project.slug}/`,
        fr: `https://www.blackoak-re.com/fr/properties/${project.slug}/`,
        ar: `https://www.blackoak-re.com/ar/properties/${project.slug}/`,
      },
    },
  };
}

export default async function ProjectDetailPage({ params }: Props) {
  // Lets next-intl render this page statically instead of reading the locale
  // from the request on every visit.
  setRequestLocale(params.locale);
  const project = await loadListing(params);

  const locale = params.locale as Locale;
  const t = await getTranslations({ locale, namespace: 'pages.projectDetail' });
  const tCommon = await getTranslations({ locale, namespace: 'common' });
  const projectName = getProjectName(project, locale);
  const projectDescription = getProjectDescription(project, locale);

  const hasCoordinates = project.location.lat !== 0 && project.location.lng !== 0;
  const similarProjects = (await getSimilarProjects(project, 3)).map(toProjectListItem);

  // WhatsApp goes to the listing agent's own WhatsApp number when the CRM has
  // one, otherwise to the company line. The message names the listing so the
  // person answering knows what the enquiry is about.
  const agentWhatsapp = project.agent?.whatsapp?.trim();
  const whatsappBase = agentWhatsapp
    ? `https://wa.me/${toE164(agentWhatsapp).replace(/\D/g, '')}`
    : COMPANY.whatsapp;
  const whatsappMessage = [
    tCommon('whatsappInterestMessage', { propertyName: projectName }),
    project.reference ? `(${t('details.reference')}: ${project.reference})` : '',
  ]
    .filter(Boolean)
    .join(' ');
  const whatsappUrl = `${whatsappBase}?text=${encodeURIComponent(whatsappMessage)}`;
  const hasFloorPlans = project.floorPlans.length > 0;

  // The main photo first, then the rest, without repeats.
  const allImages = Array.from(new Set([project.mainImage, ...project.gallery].filter(Boolean)));

  const pageUrl = `https://www.blackoak-re.com${locale === 'en' ? '' : `/${locale}`}/properties/${project.slug}/`;
  const tTypes = await getTranslations({ locale, namespace: 'forms.propertyTypes' });
  const amenities = describeAmenities(
    project.amenities,
    await getTranslations({ locale, namespace: 'pages.projectDetail.amenities' })
  );
  const community = project.locationCommunity || project.neighbourhood;

  // Short facts shown as pills under the title. Counts are written with the
  // same number format as the price and the area beside them.
  const offeringLabel =
    project.offering === 'sale' ? tCommon('forSale') : project.offering === 'rent' || project.offering === 'yearly' ? tCommon('forRent') : '';
  const pills = [
    isStudio(project)
      ? tCommon('studio')
      : project.bedrooms > 0
        ? t('summary.beds', { count: project.bedrooms, n: formatArea(project.bedrooms, locale) })
        : '',
    project.bathrooms > 0 ? t('summary.baths', { count: project.bathrooms, n: formatArea(project.bathrooms, locale) }) : '',
    project.area > 0 ? `${formatArea(project.area, locale)} ${areaUnitLabel(project.areaUnit, tCommon)}` : '',
    project.propertyType ? propertyTypeLabel(project.propertyType, tTypes) : '',
  ].filter(Boolean);

  // Longer facts shown as a labelled row. The reference is last and gets more
  // room because CRM references run to 27 characters.
  const facts: { label: string; value: string; capitalize?: boolean; wide?: boolean }[] = [];
  if (project.developer) facts.push({ label: t('summary.developer'), value: project.developer });
  if (project.furnishingType) facts.push({ label: t('details.furnishing'), value: project.furnishingType, capitalize: true });
  if (project.parkingSlots && project.parkingSlots > 0) {
    facts.push({ label: t('details.parking'), value: t('details.parkingSlots', { count: project.parkingSlots }) });
  }
  if (project.reference) facts.push({ label: t('details.reference'), value: project.reference, wide: true });

  const hasLowerColumn = amenities.length > 0 || hasFloorPlans;

  const availability =
    project.status === 'sold' ? 'https://schema.org/SoldOut' :
    project.status === 'coming-soon' ? 'https://schema.org/PreOrder' :
    'https://schema.org/InStock';

  const listingJsonLd = {
    '@context': 'https://schema.org',
    '@type': ['RealEstateListing', 'Product'],
    name: projectName,
    description: projectDescription,
    url: locale === 'en' ? `https://www.blackoak-re.com/properties/${project.slug}/` : `https://www.blackoak-re.com/${locale}/properties/${project.slug}/`,
    inLanguage: locale,
    image: allImages,
    datePosted: project.availableFrom || new Date().toISOString().split('T')[0],
    ...(project.developer && {
      brand: {
        '@type': 'Organization',
        name: project.developer,
      },
    }),
    offers: {
      '@type': 'Offer',
      price: String(project.price),
      priceCurrency: 'AED',
      availability,
      url: locale === 'en' ? `https://www.blackoak-re.com/properties/${project.slug}/` : `https://www.blackoak-re.com/${locale}/properties/${project.slug}/`,
      seller: {
        '@type': 'RealEstateAgent',
        name: 'BlackOak Real Estate',
        url: 'https://www.blackoak-re.com',
      },
    },
    ...(project.propertyType && { additionalType: `https://schema.org/${project.propertyType.replace(/\s+/g, '')}` }),
    numberOfRooms: project.bedrooms,
    numberOfBathroomsTotal: project.bathrooms,
    floorSize: {
      '@type': 'QuantitativeValue',
      value: project.area,
      unitText: project.areaUnit,
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: project.location.address,
      addressLocality: 'Dubai',
      addressCountry: 'AE',
    },
    ...(hasCoordinates && {
      geo: {
        '@type': 'GeoCoordinates',
        latitude: project.location.lat,
        longitude: project.location.lng,
      },
    }),
    ...(amenities.length > 0 && { amenityFeature: amenities.map((a) => ({ '@type': 'LocationFeatureSpecification', name: a.label })) }),
    ...(project.agent && {
      broker: {
        '@type': 'RealEstateAgent',
        name: project.agent.name,
        email: project.agent.email,
        telephone: project.agent.phone,
        ...(project.agent.profileImage && { image: project.agent.profileImage }),
      },
    }),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: t('breadcrumbs.home'), item: locale === 'en' ? 'https://www.blackoak-re.com' : `https://www.blackoak-re.com/${locale}` },
      { '@type': 'ListItem', position: 2, name: t('breadcrumbs.projects'), item: `https://www.blackoak-re.com${locale === 'en' ? '' : `/${locale}`}/properties/` },
      { '@type': 'ListItem', position: 3, name: projectName, item: `https://www.blackoak-re.com${locale === 'en' ? '' : `/${locale}`}/properties/${project.slug}/` },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(listingJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {/* Black backdrop behind the fixed navbar */}
      <div className="bg-black h-16 lg:h-20" />

      {/* Back link, breadcrumb and share */}
      <div className="border-b border-gray-200">
        <div className="container-wide flex items-center justify-between gap-6 h-12 md:h-14">
          <Link
            href="/properties"
            className="inline-flex shrink-0 items-center gap-2 text-sm text-[#5f6368] hover:text-black transition-colors"
          >
            <ArrowLeft className="w-4 h-4 icon-directional" />
            {t('topBar.back')}
          </Link>
          <nav aria-label={t('topBar.breadcrumb')} className="hidden lg:block min-w-0">
            <ol className="flex items-center gap-2 text-[13px] text-[#5f6368]">
              <li className="shrink-0">
                <Link href="/properties" className="hover:text-black transition-colors">
                  {t('breadcrumbs.projects')}
                </Link>
              </li>
              {community && (
                <>
                  <li aria-hidden="true" className="text-gray-300">/</li>
                  <li className="shrink-0">{community}</li>
                </>
              )}
              <li aria-hidden="true" className="text-gray-300">/</li>
              <li aria-current="page" className="max-w-[320px] truncate text-black">
                {projectName}
              </li>
            </ol>
          </nav>
          <ShareButton
            url={pageUrl}
            title={projectName}
            label={t('topBar.share')}
            copiedLabel={t('topBar.linkCopied')}
            className="inline-flex shrink-0 items-center gap-2 text-sm text-[#5f6368] hover:text-black transition-colors"
          />
        </div>
      </div>

      {/* Photos */}
      <div className="container-wide pt-4 md:pt-6">
        <ListingGallery images={allImages} name={projectName} />
      </div>

      {/* Price, title and facts with the description; the contact card stays beside them on desktop */}
      <section className="pt-8 md:pt-10 pb-16 md:pb-20">
        <div className="container-wide">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-12 lg:gap-x-14">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <p className="text-[30px] md:text-[36px] font-medium leading-none text-black">
                  <FormattedPrice price={project.price} size="xl" />
                </p>
                {offeringLabel && (
                  <span className="inline-flex items-center h-7 px-3 bg-black text-white text-[11px] font-medium uppercase tracking-[1.5px]">
                    {offeringLabel}
                  </span>
                )}
              </div>
              <h1 className="text-[22px] md:text-[28px] font-light leading-[1.25] text-black mt-4">
                {projectName}
              </h1>
              <p className="flex items-start gap-1.5 mt-3 text-sm md:text-[15px] text-[#5f6368]">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{project.location.address}</span>
              </p>

              {pills.length > 0 && (
                <ul className="flex flex-wrap gap-2 mt-5">
                  {pills.map((pill) => (
                    <li
                      key={pill}
                      className="inline-flex items-center h-9 px-4 rounded-full border border-gray-300 text-sm text-black"
                    >
                      {pill}
                    </li>
                  ))}
                </ul>
              )}

              {facts.length > 0 && (
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-5 mt-7 pt-7 border-t border-gray-200">
                  {facts.map((fact) => (
                    <div key={fact.label} className={fact.wide ? 'col-span-2' : undefined}>
                      <dt className="text-[13px] text-[#5f6368]">{fact.label}</dt>
                      <dd className={`text-sm font-medium text-black mt-1 break-words${fact.capitalize ? ' capitalize' : ''}`}>
                        {fact.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              <h2 className="text-2xl md:text-[26px] font-light text-black mt-10 md:mt-12">
                {t('about.heading')}
              </h2>
              <div className="mt-5">
                <ExpandableText
                  text={projectDescription}
                  showMoreLabel={t('details.showMore')}
                  showLessLabel={t('details.showLess')}
                  className="text-[#5f6368] text-base leading-[28px] tracking-[0.16px] whitespace-pre-line"
                />
              </div>
            </div>

            {/* Contact card. The top offset clears the fixed navbar. */}
            <aside className={`lg:col-span-4${hasLowerColumn ? ' lg:row-span-2' : ''}`}>
              <div className="lg:sticky lg:top-[104px] lg:max-h-[calc(100vh-128px)] lg:overflow-y-auto">
                <ListingContactCard
                  projectSlug={project.slug}
                  projectName={projectName}
                  reference={project.reference}
                  agent={project.agent}
                  whatsappUrl={whatsappUrl}
                />
              </div>
            </aside>

            {hasLowerColumn && (
              <div className="lg:col-span-8 space-y-12 md:space-y-14">
                {amenities.length > 0 && (
                  <div id="amenities">
                    <h2 className="text-2xl md:text-[26px] font-light text-black">{t('amenities.label')}</h2>
                    <ul className="grid grid-cols-2 xl:grid-cols-3 gap-2 sm:gap-3 mt-6">
                      {amenities.map(({ key, label, Icon }) => (
                        <li key={key} className="flex items-center gap-3 sm:gap-4 border border-gray-200 px-3 sm:px-4 py-3">
                          <span className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 shrink-0 bg-[#f0f3f8]">
                            <Icon className="w-[18px] h-[18px] text-black" strokeWidth={1.5} aria-hidden="true" />
                          </span>
                          <span className="text-sm sm:text-[15px] leading-snug text-black">{label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {hasFloorPlans && (
                  <div id="floor-plans">
                    <h2 className="text-2xl md:text-[26px] font-light text-black">{t('floorPlans.label')}</h2>
                    <div className="flex flex-col md:flex-row items-start gap-8 mt-6">
                      <dl className="flex-1 space-y-5">
                        <div>
                          <dt className="text-base font-medium text-black leading-[26px]">{t('floorPlans.bedroomsAndSuites')}</dt>
                          <dd className="text-[#5f6368] text-base tracking-[0.16px] leading-[28px]">
                            {t('floorPlans.bedroomsBathrooms', { bedrooms: project.bedrooms, bathrooms: project.bathrooms })}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-base font-medium text-black leading-[26px]">{t('floorPlans.totalArea')}</dt>
                          <dd className="text-[#5f6368] text-base tracking-[0.16px] leading-[28px]">
                            {formatArea(project.area, locale)} {areaUnitLabel(project.areaUnit, tCommon)}
                          </dd>
                        </div>
                        {project.developer && (
                          <div>
                            <dt className="text-base font-medium text-black leading-[26px]">{t('floorPlans.developer')}</dt>
                            <dd className="text-[#5f6368] text-base tracking-[0.16px] leading-[28px]">{project.developer}</dd>
                          </div>
                        )}
                      </dl>
                      <div className="flex-1 relative aspect-[656/358] w-full bg-gray-100 overflow-hidden">
                        <Image
                          src={project.floorPlans[0].image}
                          alt={project.floorPlans[0].name}
                          fill
                          className="object-cover"
                          sizes="(max-width: 1024px) 100vw, 33vw"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Similar properties */}
      {similarProjects.length > 0 && (
        <section id="similar" className="py-16 md:py-20 border-t border-gray-200">
          <div className="container-wide">
            <AnimateOnScroll>
              <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
                <div>
                  <SectionLabel className="justify-start">{t('similar.label')}</SectionLabel>
                  <h2 className="text-[32px] font-light mt-5">{t('similar.heading')}</h2>
                  <p className="text-sm text-[#5f6368] mt-3 max-w-xl">{t('similar.description')}</p>
                </div>
                <Link
                  href="/properties"
                  className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[2px] text-black border-b border-black/30 hover:border-black pb-1 w-fit transition-colors"
                >
                  {t('similar.viewAll')}
                  <ArrowRight className="w-3.5 h-3.5 icon-directional" />
                </Link>
              </div>
            </AnimateOnScroll>
            <PropertyGrid projects={similarProjects} />
          </div>
        </section>
      )}

      {/* The Market Briefing: a short invitation; the sign-up itself lives in the Intelligence Hub */}
      <section className="py-16 md:py-20 bg-[#f0f3f8]">
        <div className="container-wide">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-2xl">
              <SectionLabel className="justify-start">{t('briefing.label')}</SectionLabel>
              <h2 className="text-[28px] md:text-[32px] font-light leading-tight mt-5">{t('briefing.heading')}</h2>
              <p className="text-base text-[#5f6368] leading-[28px] mt-3">{t('briefing.description')}</p>
            </div>
            <Link
              href="/insights/intelligence"
              className="inline-flex items-center justify-center gap-2 shrink-0 min-h-[50px] px-8 py-3 bg-black border-2 border-black text-white text-center text-xs font-medium uppercase tracking-[2px] hover:bg-transparent hover:text-black transition-colors"
            >
              {t('briefing.button')}
              <ArrowRight className="w-3.5 h-3.5 icon-directional" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
