interface BrandLogoProps {
  inverted?: boolean;
  size?: 'sm' | 'md';
}

export function BrandLogo({ inverted = false, size = 'md' }: BrandLogoProps) {
  const iconDim = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const textClass =
    size === 'sm'
      ? 'text-[17px] font-bold tracking-tight'
      : 'text-[18px] font-bold tracking-tight';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        viewBox="0 0 40 40"
        className={`${iconDim} shrink-0`}
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="wecareLogoGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0B5FA5" />
            <stop offset="100%" stopColor="#0D9488" />
          </linearGradient>
        </defs>
        <rect
          width="40"
          height="40"
          rx="10"
          fill={inverted ? '#FFFFFF' : 'url(#wecareLogoGrad)'}
        />
        {/* Heart silhouette cradling a crisp medical cross */}
        <path
          d="M20 31.2C20 31.2 9.2 24.4 9.2 15.8C9.2 12.2 12 9.5 15.3 9.5C17.4 9.5 19.2 10.6 20 12.3C20.8 10.6 22.6 9.5 24.7 9.5C28 9.5 30.8 12.2 30.8 15.8C30.8 24.4 20 31.2 20 31.2Z"
          fill={inverted ? 'url(#wecareLogoGrad)' : 'rgba(255,255,255,0.22)'}
          stroke={inverted ? 'none' : '#FFFFFF'}
          strokeWidth={inverted ? 0 : 1.75}
          strokeLinejoin="round"
        />
        <path
          d="M20 14.7V23.3M15.7 19H24.3"
          stroke={inverted ? '#FFFFFF' : '#FFFFFF'}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
      <span className={`${textClass} ${inverted ? 'text-white' : 'text-[#0B3A66]'}`}>
        WeCare <span className={inverted ? 'text-teal-200 font-semibold' : 'text-[#0D9488] font-semibold'}>Hospitals</span>
      </span>
    </span>
  );
}
