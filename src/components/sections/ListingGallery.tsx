'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { Camera, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { formatArea } from '@/lib/formatters';
import type { Locale } from '@/i18n/config';

interface ListingGalleryProps {
  /** Every photo of the listing, the main one first */
  images: string[];
  /** Listing name, used in the photos' alt text */
  name: string;
}

/**
 * Photos at the top of a listing page: one large photo with two smaller ones
 * beside it on wide screens, a single photo on phones. Any photo, or "Show all
 * photos", opens a full-screen viewer with every photo of the listing.
 */
export default function ListingGallery({ images, name }: ListingGalleryProps) {
  const t = useTranslations('pages.projectDetail');
  const locale = useLocale() as Locale;
  const rtl = locale === 'ar';
  const total = images.length;
  // Numbers in the reader's number format, like the price and area on the page.
  const num = (n: number) => formatArea(n, locale);
  const tiles = images.slice(0, 3);

  // Index of the photo shown in the viewer; null while it is closed.
  const [current, setCurrent] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  const step = useCallback(
    (delta: number) => setCurrent((i) => (i === null ? i : (i + delta + total) % total)),
    [total]
  );

  // Arrow keys follow the reading direction: in Arabic the next photo is to the left.
  useEffect(() => {
    if (current === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') step(rtl ? -1 : 1);
      if (event.key === 'ArrowLeft') step(rtl ? 1 : -1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, rtl, step]);

  const onTouchEnd = (event: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 50) return;
    const forward = dx < 0 ? 1 : -1;
    step(rtl ? -forward : forward);
  };

  const altFor = (index: number) =>
    index === 0 ? t('gallery.mainAlt', { name }) : t('gallery.galleryAlt', { name, index });

  if (total === 0) return null;

  return (
    <>
      <div className="relative">
        <div
          className={cn(
            'grid gap-2 aspect-[4/3] md:aspect-auto md:h-[440px] lg:h-[560px]',
            tiles.length >= 3 && 'md:grid-cols-3 md:grid-rows-2',
            tiles.length === 2 && 'md:grid-cols-3'
          )}
        >
          {tiles.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setCurrent(i)}
              aria-label={t('photos.open', { index: num(i + 1), total: num(total) })}
              className={cn(
                'group relative overflow-hidden bg-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black',
                i === 0 && tiles.length >= 3 && 'md:col-span-2 md:row-span-2',
                i === 0 && tiles.length === 2 && 'md:col-span-2',
                // Phones show the main photo only; the rest are in the viewer.
                i > 0 && 'hidden md:block'
              )}
            >
              <Image
                src={src}
                alt={altFor(i)}
                fill
                priority={i === 0}
                sizes={i === 0 ? '(max-width: 767px) 100vw, 66vw' : '(max-width: 767px) 1px, 33vw'}
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </button>
          ))}
        </div>

        <div className="pointer-events-none absolute bottom-3 start-3 md:bottom-5 md:start-5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrent(0)}
            className="pointer-events-auto h-10 px-4 bg-white text-black text-[11px] font-medium uppercase tracking-[2px] shadow-sm hover:bg-black hover:text-white transition-colors"
          >
            {t('photos.showAll')}
          </button>
          <span className="flex items-center gap-1.5 h-10 px-3 bg-black/70 text-white text-xs font-medium tabular-nums">
            <Camera className="w-4 h-4" aria-hidden="true" />
            {num(total)}
          </span>
        </div>
      </div>

      <Dialog open={current !== null} onClose={() => setCurrent(null)} className="relative z-[70]">
        <div className="fixed inset-0 bg-black" aria-hidden="true" />
        <div className="fixed inset-0">
          <DialogPanel className="flex h-full w-full flex-col text-white">
            <div className="flex h-14 shrink-0 items-center justify-between px-4 md:px-8">
              <DialogTitle className="sr-only">{t('photos.dialogTitle', { name })}</DialogTitle>
              <p className="text-sm tabular-nums" aria-live="polite">
                {current !== null && t('photos.counter', { index: num(current + 1), total: num(total) })}
              </p>
              <button
                type="button"
                onClick={() => setCurrent(null)}
                aria-label={t('photos.close')}
                className="flex h-10 w-10 items-center justify-center hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              className="relative min-h-0 flex-1"
              onTouchStart={(event) => {
                touchStartX.current = event.touches[0].clientX;
              }}
              onTouchEnd={onTouchEnd}
            >
              {current !== null && (
                // The viewer loads the photo straight from the listing's image
                // host: at full screen there is nothing to gain from resizing it.
                <Image
                  key={images[current]}
                  src={images[current]}
                  alt={altFor(current)}
                  fill
                  unoptimized
                  sizes="100vw"
                  className="object-contain"
                />
              )}

              {total > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label={t('photos.previous')}
                    className="absolute start-2 md:start-6 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center bg-black/50 hover:bg-white hover:text-black transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5 icon-directional" />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label={t('photos.next')}
                    className="absolute end-2 md:end-6 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center bg-black/50 hover:bg-white hover:text-black transition-colors"
                  >
                    <ChevronRight className="w-5 h-5 icon-directional" />
                  </button>
                </>
              )}
            </div>

            <div className="h-6 shrink-0 md:h-10" />
          </DialogPanel>
        </div>
      </Dialog>
    </>
  );
}
