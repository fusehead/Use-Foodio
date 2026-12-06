import React, { useId } from 'react';
import { useBrandLogo } from '../../services/branding';

interface FoodioLogoProps {
  className?: string;
  showTagline?: boolean;
  variant?: 'light' | 'dark' | 'color';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const FoodioLogo: React.FC<FoodioLogoProps> = ({
  className = '',
  showTagline = true,
  variant = 'color',
  size = 'md',
}) => {
  const uniqueId = useId().replace(/:/g, '');
  const customLogo = useBrandLogo();

  if (customLogo) {
    // Logo uploaded from Admin Panel -> Settings
    const heights = { sm: 32, md: 42, lg: 53, xl: 68 } as const;
    return (
      <div className={`inline-flex flex-col items-start select-none ${className}`}>
        <img loading="lazy" decoding="async"
          src={customLogo}
          alt="Foodio"
          style={{ height: heights[size], maxWidth: heights[size] * 4.5, width: 'auto' }}
          className="object-contain object-left"
          draggable={false}
        />
      </div>
    );
  }

  // Official Foodio logo (transparent PNG; white-text version for dark backgrounds)
  if (!customLogo) {
    const h = { sm: 36, md: 46, lg: 60, xl: 78 }[size];
    const file = `/brand/foodio-logo${showTagline ? '-tagline' : ''}${variant === 'dark' ? '-dark' : ''}.png`;
    return (
      <div className={`inline-flex flex-col items-start select-none ${className}`}>
        <img loading="lazy" decoding="async" src={file} alt="Foodio - Your Food, Your Way." style={{ height: h, width: 'auto' }} className="object-contain object-left" draggable={false} />
      </div>
    );
  }

  // Size presets tailored for balanced responsive display
  const sizeMap = {
    sm: { width: 135, height: showTagline ? 40 : 32 },
    md: { width: 175, height: showTagline ? 52 : 42 },
    lg: { width: 225, height: showTagline ? 66 : 53 },
    xl: { width: 290, height: showTagline ? 85 : 68 },
  };

  const { width, height } = sizeMap[size];
  const isDark = variant === 'dark';
  const textColor = isDark ? '#FFFFFF' : '#0D0E11';
  const taglineColor = isDark ? '#D1D5DB' : '#1A1D20';
  const cutoutFill = isDark ? '#111418' : '#FFFFFF';

  const gradId = `foodioBrandGrad_${uniqueId}`;
  const dotGradId = `foodioDotGrad_${uniqueId}`;

  return (
    <div className={`inline-flex flex-col items-start select-none ${className}`}>
      <svg
        viewBox={showTagline ? '0 0 470 126' : '0 0 470 102'}
        width={width * (showTagline ? 1.05 : 1.05)}
        height={height}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="overflow-visible"
        aria-label="Foodio - Your Food, Your Way."
        role="img"
      >
        <defs>
          {/* Brand Warm Vibrant Orange to Red Gradient */}
          <linearGradient id={gradId} x1="0%" y1="30%" x2="100%" y2="70%">
            <stop offset="0%" stopColor="#FF7A00" />
            <stop offset="50%" stopColor="#FF4C10" />
            <stop offset="100%" stopColor="#FF2400" />
          </linearGradient>

          {/* Dot Gradient */}
          <linearGradient id={dotGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF8A00" />
            <stop offset="100%" stopColor="#FF3811" />
          </linearGradient>
        </defs>

        {/* ================= LEFT EMBLEM: DYNAMIC 'F' WITH SPEED BARS & SPOON ================= */}
        <g id="emblem" transform="translate(6, 4)">
          {/* 3 Speed Bars */}
          <rect x="14" y="44" width="28" height="6.5" rx="3.25" fill={`url(#${gradId})`} />
          <rect x="2" y="55" width="40" height="6.5" rx="3.25" fill={`url(#${gradId})`} />
          <rect x="14" y="66" width="20" height="6.5" rx="3.25" fill={`url(#${gradId})`} />

          {/* Main dynamic body of the F */}
          <path
            d="M 44 42 
               C 46 20, 68 12, 98 12 
               C 118 12, 132 17, 132 26 
               C 132 34, 122 38, 108 38 
               C 98 38, 88 36, 78 38 
               C 68 40, 62 46, 60 54 
               C 58 60, 60 68, 62 74 
               C 64 80, 61 86, 56 94 
               C 51 102, 45 108, 38 108 
               C 32 108, 30 102, 33 94 
               L 41 72 
               C 42 64, 41 54, 44 42 Z"
            fill={`url(#${gradId})`}
          />

          {/* Lower middle arm of the F */}
          <path
            d="M 62 55 
               C 66 49, 78 47, 94 47 
               C 110 47, 118 52, 118 59 
               C 118 66, 106 70, 92 70 
               C 76 70, 66 63, 62 55 Z"
            fill={`url(#${gradId})`}
          />

          {/* Negative Space: Spoon carved into the center */}
          <path
            d="M 32 64 C 42 60, 56 52, 75 46 L 76 43 C 58 48, 44 56, 32 61 Z"
            fill={cutoutFill}
          />
          <ellipse cx="88" cy="45" rx="14" ry="8.5" fill={cutoutFill} />
        </g>

        {/* ================= WORDMARK "Foodio" ================= */}
        {/* Exact composition: F (black) + oo (orange infinity with fork) + d (stem+bowl) + i (stem+orange dot) + o (circle) */}
        <g id="wordmark" transform="translate(144, 0)">
          {/* Letter "F" */}
          <path
            d="M 0 42 
               C 0 28, 8 22, 20 22 
               L 42 22 
               C 46 22, 49 25, 49 29 
               C 49 33, 46 36, 42 36 
               L 15 36 
               L 15 50 
               L 36 50 
               C 40 50, 43 53, 43 57 
               C 43 61, 40 64, 36 64 
               L 15 64 
               L 15 84 
               C 15 88, 12 92, 7.5 92 
               C 3 92, 0 88, 0 84 
               Z"
            fill={textColor}
          />

          {/* Infinity "oo" with Fork in right loop */}
          <g id="infinity-symbol" transform="translate(44, 0)">
            {/* Orange Infinity Ribbon */}
            <path
              d="M 28 44 
                 C 13 44, 1 54, 1 68 
                 C 1 82, 13 92, 28 92 
                 C 42 92, 53 80, 62 70 
                 C 71 60, 81 44, 96 44 
                 C 111 44, 123 54, 123 68 
                 C 123 82, 111 92, 96 92 
                 C 82 92, 71 80, 62 70 
                 C 53 60, 42 44, 28 44 Z"
              fill={`url(#${gradId})`}
            />

            {/* Left inner hole */}
            <ellipse cx="28" cy="68" rx="13.5" ry="11.5" fill={cutoutFill} />

            {/* Right inner hole with fork */}
            <ellipse cx="96" cy="68" rx="13.5" ry="11.5" fill={cutoutFill} />

            {/* 4-Prong White Fork in upper right loop */}
            <g transform="translate(94, 60) rotate(42)" fill={cutoutFill}>
              <path d="M -3 3 C -2 -1, -1.5 -4, -1.5 -7 L 1.5 -7 C 1.5 -4, 2 -1, 3 3 Z" />
              <rect x="-5.5" y="-9" width="11" height="2.5" rx="0.5" />
              <rect x="-5.5" y="-19" width="1.6" height="10.5" rx="0.8" />
              <rect x="-2" y="-20" width="1.6" height="11.5" rx="0.8" />
              <rect x="1.4" y="-20" width="1.6" height="11.5" rx="0.8" />
              <rect x="4.8" y="-19" width="1.6" height="10.5" rx="0.8" />
            </g>
          </g>

          {/* Letter "d": Round bowl + tall vertical stem reaching top header level */}
          <g id="letter-d" transform="translate(172, 0)">
            {/* Bowl */}
            <path
              d="M 22 44
                 C 10 44, 0 54, 0 68
                 C 0 82, 10 92, 22 92
                 C 27 92, 32 90, 35 87
                 L 35 49
                 C 32 46, 27 44, 22 44 Z
                 M 22 57
                 C 28 57, 33 62, 33 68
                 C 33 74, 28 79, 22 79
                 C 16 79, 12 74, 12 68
                 C 12 62, 16 57, 22 57 Z"
              fill={textColor}
            />
            {/* Tall Stem with rounded top and bottom */}
            <rect x="30" y="22" width="12" height="69" rx="4" fill={textColor} />
          </g>

          {/* Letter "i": Vertical stem with Vibrant Orange Dot on top */}
          <g id="letter-i" transform="translate(225, 0)">
            {/* Orange Dot on top */}
            <circle cx="6.5" cy="29" r="6.2" fill={`url(#${dotGradId})`} />
            {/* Vertical Stem */}
            <rect x="0.5" y="44" width="12" height="47" rx="3.5" fill={textColor} />
          </g>

          {/* Letter "o": Round ring matching typography */}
          <g id="letter-o" transform="translate(247, 0)">
            <path
              d="M 23 44 
                 C 37 44, 47 55, 47 68 
                 C 47 81, 37 92, 23 92 
                 C 9 92, -1 81, -1 68 
                 C -1 55, 9 44, 23 44 Z 
                 M 23 57 
                 C 16 57, 11 62, 11 68 
                 C 11 74, 16 79, 23 79 
                 C 30 79, 35 74, 35 68 
                 C 35 62, 30 57, 23 57 Z"
              fill={textColor}
            />
          </g>
        </g>

        {/* ================= TAGLINE "Your Food, Your Way." ================= */}
        {showTagline && (
          <text
            x="144"
            y="114"
            fill={taglineColor}
            fontFamily="'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"
            fontSize="12.5"
            fontWeight="600"
            letterSpacing="0.26em"
          >
            Your Food, Your Way.
          </text>
        )}
      </svg>
    </div>
  );
};
