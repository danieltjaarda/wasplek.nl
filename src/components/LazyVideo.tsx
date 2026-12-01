'use client';

import { useEffect, useRef, type VideoHTMLAttributes } from 'react';

type LazyVideoProps = Omit<VideoHTMLAttributes<HTMLVideoElement>, 'autoPlay' | 'preload'> & {
  /** Hoe ver vóór het beeld het laden al begint. */
  rootMargin?: string;
};

/**
 * Automatisch spelende, geluidloze video die pas wordt opgehaald als hij
 * (bijna) in beeld komt en pauzeert zodra hij uit beeld is.
 *
 * Een gewone <video autoPlay> begint direct bij het openen van de pagina te
 * downloaden, ook als hij ver onder de vouw staat. Met een tiental video's op
 * één pagina gaat dat ten koste van alles wat de bezoeker wél meteen ziet.
 */
export default function LazyVideo({ children, rootMargin = '300px', ...props }: LazyVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    const play = () => {
      // Afspelen kan geweigerd worden (bijv. energiebesparing); dan blijft het eerste beeld staan.
      video.play().catch(() => {});
    };

    if (typeof IntersectionObserver === 'undefined') {
      play();
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) play();
        else video.pause();
      },
      { rootMargin }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [rootMargin]);

  return (
    <video ref={ref} muted loop playsInline {...props} preload="none">
      {children}
    </video>
  );
}
