'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { EMBED_HEIGHT_MESSAGE } from '../data/embedRecipes';

/**
 * Reports the embed's content height to the host page so the responsive
 * snippet can size the iframe. The height is not sensitive, so it is posted
 * to any parent; the host-side script checks the origin before acting on it.
 */
export default function EmbedAutoHeight({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.parent === window || typeof ResizeObserver === 'undefined') return;
    let last = 0;
    const post = () => {
      const height = Math.ceil(el.getBoundingClientRect().height);
      if (height === last) return;
      last = height;
      window.parent.postMessage({ type: EMBED_HEIGHT_MESSAGE, height }, '*');
    };
    const ro = new ResizeObserver(post);
    ro.observe(el);
    post();
    return () => ro.disconnect();
  }, []);

  return <div ref={ref} className="w-full bg-transparent">{children}</div>;
}
