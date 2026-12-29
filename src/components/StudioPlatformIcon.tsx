import React from 'react';
import { Globe } from 'lucide-react';
import { SocialPlatform } from '../types';

interface Props {
  platform: SocialPlatform;
  size?: number;
  color?: string;
}

/** Minimal single-color social icons for card handle badges */
export const StudioPlatformIcon: React.FC<Props> = ({
  platform,
  size = 13,
  color = 'currentColor',
}) => {
  if (platform === 'website') {
    return <Globe size={size} color={color} />;
  }

  const paths: Record<Exclude<SocialPlatform, 'website'>, React.ReactNode> = {
    instagram: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke={color} strokeWidth="1.8" />
        <circle cx="12" cy="12" r="4" fill="none" stroke={color} strokeWidth="1.8" />
        <circle cx="17.2" cy="6.8" r="1.2" fill={color} />
      </>
    ),
    x: (
      <path
        d="M17.5 3h3l-6.6 7.5L21.5 21h-6l-4.7-6.2L5.4 21h-3l7-8L2 3h6.2l4.3 5.7L17.5 3zm-1 16.2h1.7L7.1 4.7H5.3l11.2 14.5z"
        fill={color}
      />
    ),
    tiktok: (
      <path
        d="M14.5 3v11.2a3.3 3.3 0 1 1-2.6-3.2V8.2a6 6 0 1 0 5.3 6V8.8a6.8 6.8 0 0 0 3.8 1.2V7.2a4.1 4.1 0 0 1-3.8-4.2h-2.7z"
        fill={color}
      />
    ),
    youtube: (
      <>
        <rect x="2.5" y="5.5" width="19" height="13" rx="4" fill="none" stroke={color} strokeWidth="1.8" />
        <polygon points="10,9.2 15.5,12 10,14.8" fill={color} />
      </>
    ),
    telegram: (
      <path
        d="M21.2 4.2 3.6 11c-.8.3-.8 1.4 0 1.7l4.4 1.4 1.6 5.1c.2.7 1.1.9 1.6.4l2.5-2.4 4.3 3.2c.6.5 1.6.1 1.7-.7l2.6-14.2c.2-.9-.6-1.6-1.5-1.3zM9.2 13.7l8.8-5.5-7 6.8-.3 3.1-1.5-4.4z"
        fill={color}
      />
    ),
    snapchat: (
      <path
        d="M12 3.5c-2.6 0-4.5 1.9-4.5 4.6 0 1 .1 1.8.1 2-.5.2-1.2.1-1.5.5-.3.4.3 1 1.1 1.2-.5 1.4-1.8 2.6-3.3 3-.5.1-.6.8 0 1.1.9.3 1.9.4 2.4.7.3.2.3.8.7 1 .6.3 1.4 0 2.3.3.9.4 1.6 1.1 2.7 1.1s1.8-.7 2.7-1.1c.9-.3 1.7 0 2.3-.3.4-.2.4-.8.7-1 .5-.3 1.5-.4 2.4-.7.6-.3.5-1 0-1.1-1.5-.4-2.8-1.6-3.3-3 .8-.2 1.4-.8 1.1-1.2-.3-.4-1-.3-1.5-.5 0-.2.1-1 .1-2 0-2.7-1.9-4.6-4.5-4.6z"
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    ),
  };

  return (
    <svg viewBox="0 0 24 24" width={size} height={size} style={{ display: 'block', flexShrink: 0 }}>
      {paths[platform]}
    </svg>
  );
};
