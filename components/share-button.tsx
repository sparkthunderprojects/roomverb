'use client';
import { useState } from 'react';
import { Share2 } from 'lucide-react';
import { btnQuiet } from '@/components/ui';

export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) return await navigator.share({ title, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch { /* closed the share sheet */ }
  };
  return <button type="button" onClick={share} className={`${btnQuiet} h-9 !py-0`}><Share2 className="h-4 w-4" />{copied ? 'Link copied' : 'Share'}</button>;
}
