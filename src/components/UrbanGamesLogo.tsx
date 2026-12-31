import React from 'react';

interface UrbanGamesLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UrbanGamesLogoProps['size']>, string> = {
  sm: 'w-10 h-10 p-0.5',
  md: 'w-12 h-12 p-0.5',
  lg: 'w-16 h-16 p-1',
};

export const UrbanGamesLogo: React.FC<UrbanGamesLogoProps> = ({
  size = 'md',
  className = '',
}) => {
  return (
    <div
      className={`relative rounded-full bg-[#FFFDF4] border-[2.5px] border-[#0B1120] shadow-[3px_3px_0_0_#0B1120] overflow-hidden flex items-center justify-center shrink-0 ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src="/urban-games-logo.png"
        alt="Urban Games Co. Logo"
        className="w-full h-full object-contain rounded-full select-none"
      />
    </div>
  );
};
