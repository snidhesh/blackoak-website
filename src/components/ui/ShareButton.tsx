'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Share2 } from 'lucide-react';

interface ShareButtonProps {
  /** Address to share: the page's own canonical address, without tracking parameters */
  url: string;
  title: string;
  label: string;
  /** Shown for a moment after the link has been copied */
  copiedLabel: string;
  className?: string;
}

/**
 * Shares a page. Phones and browsers with a share sheet open it; elsewhere the
 * link is copied and the button says so for two seconds.
 */
export default function ShareButton({ url, title, label, copiedLabel, className }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(timer.current), []);

  const share = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        // Closing the share sheet is not a failure; anything else falls back to copying.
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // No clipboard access (an insecure page or a locked-down browser): nothing to do.
    }
  };

  return (
    <button type="button" onClick={share} className={className}>
      {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
      <span aria-live="polite">{copied ? copiedLabel : label}</span>
    </button>
  );
}
