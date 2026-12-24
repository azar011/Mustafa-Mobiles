"use client";

import { useEffect, useRef, useState } from "react";

/** An image that switches to a stand-in when its link is dead. */
export function SafeImg({ src, fallback, ...props }: React.ImgHTMLAttributes<HTMLImageElement> & { fallback: string }) {
  const [url, setUrl] = useState(src);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => setUrl(src), [src]);
  // The error can happen before React is listening, so check once after mount too
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setUrl(fallback);
  }, [url, fallback]);

  return <img {...props} ref={ref} src={url} onError={() => setUrl(fallback)} />;
}
