export type QuoteCategory = 'تفاؤل' | 'طمأنينة' | 'نجاح' | 'أدعية' | 'حكم';

export type ActiveTab = 'today' | 'studio' | 'favorites' | 'journal';

export type FeedViewMode = 'cinematic' | 'grid';

export interface QuoteItem {
  id: string;
  index: number;
  src: string;
  category: QuoteCategory;
  title: string;
}

export interface CustomCreation {
  id: string;
  dataUrl: string;
  caption: string;
  createdAt: string;
}

export interface ReflectionNote {
  quoteId: string;
  text: string;
  updatedAt: string;
}

export type CanvasRatio = '9/16' | '1/1' | '4/5' | '16/9';

export type StudioLayerType = 'text' | 'icon' | 'shape' | 'image';

export type ShapeKind = 'circle' | 'square' | 'line' | 'ring';

export interface StudioLayer {
  id: string;
  type: StudioLayerType;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  zIndex: number;
  // Text props
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  color?: string;
  textAlign?: 'right' | 'center' | 'left';
  textShadow?: boolean;
  // Icon props
  iconName?: string;
  // Shape props
  shapeKind?: ShapeKind;
  // Image props
  imageSrc?: string;
}

export interface StudioBackdrop {
  id: string;
  label: string;
  type: 'image' | 'gradient';
  value: string;
}

export interface StudioDraft {
  id: string;
  name: string;
  updatedAt: string;
  ratio: CanvasRatio;
  backdropType: 'image' | 'gradient';
  backdropValue: string;
  bgPosX: number;
  bgPosY: number;
  bgDim: number;
  bgBlur: number;
  signature: string;
  showSignature: boolean;
  layers: StudioLayer[];
}
