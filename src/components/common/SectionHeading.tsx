import React from 'react';

interface SectionHeadingProps {
  kicker?: string;
  title: string;
  highlightText?: string;
  description?: string;
  align?: 'left' | 'center';
  className?: string;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  kicker,
  title,
  highlightText,
  description,
  align = 'center',
  className = '',
}) => {
  const isCenter = align === 'center';

  return (
    <div className={`mb-10 md:mb-14 ${isCenter ? 'text-center mx-auto max-w-2xl' : 'max-w-2xl'} ${className}`}>
      {kicker && (
        <div className={`flex items-center gap-2 mb-2.5 text-xs font-bold tracking-widest uppercase text-[#FF4500] ${isCenter ? 'justify-center' : ''}`}>
          <span className="w-1.5 h-1.5 rounded-full bg-[#FF4500]" />
          <span>{kicker}</span>
        </div>
      )}
      <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-[#111418] tracking-tight leading-[1.2]">
        {title}
        {highlightText && (
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF5E1E] to-[#FF2E00] ml-2">
            {highlightText}
          </span>
        )}
      </h2>
      {description && (
        <p className="mt-3.5 text-neutral-600 text-sm sm:text-base leading-relaxed">
          {description}
        </p>
      )}
    </div>
  );
};
