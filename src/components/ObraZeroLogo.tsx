interface ObraZeroLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg' | 'hero';
  /** 'compact' = emblema oficial + wordmark horizontal (headers/sidebar); 'full' = logotipo oficial completo con slogan */
  layout?: 'compact' | 'full';
}

/**
 * Logotipo oficial de OBRA ZERO renderizado directamente desde el PNG transparente original del equipo
 * (versión oscura adaptada preservando el casco y ZERO en #EE690B, y versión clara original intacta).
 */
export function ObraZeroLogo({
  variant = 'dark',
  size = 'md',
  layout = 'compact',
}: ObraZeroLogoProps) {
  const isDark = variant === 'dark';

  if (layout === 'full') {
    const fullHeights = {
      sm: 'h-10',
      md: 'h-14',
      lg: 'h-16 sm:h-20',
      hero: 'h-20 sm:h-24',
    };
    return (
      <img
        src={isDark ? '/images/obra-zero-logo-dark.png' : '/images/obra-zero-logo-light.png'}
        alt="OBRA ZERO — Construcción segura e inteligente"
        className={`${fullHeights[size]} w-auto object-contain select-none`}
      />
    );
  }

  const markHeights = {
    sm: 'h-7 w-7',
    md: 'h-8 w-8',
    lg: 'h-10 w-10',
    hero: 'h-12 w-12',
  };

  const textSizes = {
    sm: 'text-[15px]',
    md: 'text-[17px]',
    lg: 'text-[21px]',
    hero: 'text-[24px]',
  };

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <img
        src={isDark ? '/images/obra-zero-mark-dark.png' : '/images/obra-zero-logo-light.png'}
        alt=""
        aria-hidden="true"
        className={`${markHeights[size]} object-contain shrink-0`}
      />
      <span className={`inline-flex items-center gap-1 font-semibold tracking-[-0.02em] leading-none ${textSizes[size]}`}>
        <span className={isDark ? 'text-[#EEF4FA]' : 'text-[#0B1014]'}>OBRA</span>
        <span className="text-[#EE690B] inline-flex items-center">
          ZER
          <span className="relative inline-flex items-center justify-center">
            O
            <svg
              viewBox="0 0 16 16"
              fill="none"
              className="w-[0.7em] h-[0.7em] absolute -right-[0.12em] -top-[0.02em]"
              aria-hidden="true"
            >
              <path
                d="M3 8.5L6.5 12L14 3.5"
                stroke={isDark ? '#EEF4FA' : '#0B1014'}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </span>
      </span>
    </span>
  );
}
