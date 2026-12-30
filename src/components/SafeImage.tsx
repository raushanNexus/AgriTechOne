import { useEffect, useState, type ImgHTMLAttributes } from 'react';

interface SafeImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'onError' | 'src'> {
  src?: string | null;
  fallbackSrc?: string;
  onFinalError?: () => void;
}

const DEFAULT_FALLBACK = '/images/hero_bihar_farm.jpg';

export function SafeImage({
  src,
  fallbackSrc = DEFAULT_FALLBACK,
  onFinalError,
  alt = '',
  ...rest
}: SafeImageProps) {
  const initialSrc = src && src.trim() ? src : fallbackSrc;
  const [currentSrc, setCurrentSrc] = useState(initialSrc);
  const [usedFallback, setUsedFallback] = useState(!src || !src.trim());

  useEffect(() => {
    const nextSrc = src && src.trim() ? src : fallbackSrc;
    setCurrentSrc(nextSrc);
    setUsedFallback(!src || !src.trim());
  }, [src, fallbackSrc]);

  const handleError = () => {
    if (!usedFallback && currentSrc !== fallbackSrc) {
      setUsedFallback(true);
      setCurrentSrc(fallbackSrc);
      return;
    }
    if (onFinalError) {
      onFinalError();
    }
  };

  return (
    <img
      {...rest}
      src={currentSrc}
      alt={alt}
      onError={handleError}
    />
  );
}
