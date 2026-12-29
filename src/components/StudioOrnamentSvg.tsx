import React from 'react';
import { STUDIO_ORNAMENTS } from '../data/studioAssets';

interface StudioOrnamentSvgProps {
  ornamentId: string;
  color?: string;
  className?: string;
  maxWidth?: number;
  maxHeight?: number;
}

/**
 * Renders one of our curated inline vector Arabic ornaments / geometric motifs /
 * frames / botanical illustrations using crisp currentColor styling.
 * All SVG bodies are strictly static internal assets from studioAssets.ts.
 */
export const StudioOrnamentSvg: React.FC<StudioOrnamentSvgProps> = ({
  ornamentId,
  color = '#9A7B4F',
  className,
  maxWidth,
  maxHeight,
}) => {
  const asset = STUDIO_ORNAMENTS.find((a) => a.id === ornamentId) || STUDIO_ORNAMENTS[0];
  const width = maxWidth ?? asset.width;
  const height = maxHeight ?? asset.height;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={asset.viewBox}
      width={width}
      height={height}
      style={{
        color,
        display: 'block',
        overflow: 'visible',
        maxWidth: '100%',
        maxHeight: '100%',
      }}
      className={className}
      dangerouslySetInnerHTML={{ __html: asset.body }}
    />
  );
};
