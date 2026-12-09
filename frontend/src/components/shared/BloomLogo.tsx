import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import { cn } from '@/utils/cn';

interface BloomLogoProps {
  variant?: 'wordmark' | 'mark';
  /** 'auto' s'adapte au mode clair/sombre ; 'dark' force la version pour fond foncé ; 'light' pour fond clair */
  surface?: 'auto' | 'light' | 'dark';
  className?: string;
}

export function BloomLogo({
  variant = 'wordmark',
  surface = 'auto',
  className,
}: BloomLogoProps) {
  const theme = useSelector((state: RootState) => state.ui.theme);
  const useDarkVariant =
    surface === 'dark' || (surface === 'auto' && theme === 'dark');

  const src =
    variant === 'mark'
      ? useDarkVariant
        ? '/bloom-mark-dark.png'
        : '/bloom-mark-light.png'
      : useDarkVariant
        ? '/bloom-logo-dark.png'
        : '/bloom-logo-light.png';

  return (
    <img
      src={src}
      alt="Bloom"
      draggable={false}
      className={cn(
        'select-none object-contain',
        variant === 'mark' ? 'h-8 w-8' : 'h-7 w-auto',
        className
      )}
    />
  );
}
