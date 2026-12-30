import React from 'react';

interface UrbanGamesLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UrbanGamesLogoProps['size']>, string> = {
  sm: 'w-9 h-9 p-0.5',
  md: 'w-11 h-11 p-0.5',
  lg: 'w-14 h-14 p-1',
};

export const UrbanGamesLogo: React.FC<UrbanGamesLogoProps> = ({
  size = 'md',
  className = '',
}) => {
  return (
    <div
      className={`relative rounded-full bg-white border-2 border-[#2DD4BF] shadow-[0_0_20px_rgba(45,212,191,0.28)] overflow-hidden flex items-center justify-center shrink-0 ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src="/urban-games-logo.png"
        alt="Urban Games Co. Logo"
        className="w-full h-full object-contain rounded-full select-none"
      />
    </div>
  );
};
