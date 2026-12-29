import { StudioTemplate } from '../types';
import { STUDIO_TEMPLATES_PART_A } from './studioTemplatesPartA';
import { STUDIO_TEMPLATES_PART_B } from './studioTemplatesPartB';

/**
 * Curated library of 52 genuinely distinct Arabic design templates
 * spanning all 25 visual & occasion categories.
 */
export const STUDIO_TEMPLATES: StudioTemplate[] = [
  ...STUDIO_TEMPLATES_PART_A,
  ...STUDIO_TEMPLATES_PART_B,
];
