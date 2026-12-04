export type MaskMethod = 'blur' | 'bar' | 'mask';

export const MASK_METHOD_LABELS: Record<MaskMethod, string> = {
  blur: 'Blur',
  bar: 'Redaction bar',
  mask: 'Password dots',
};

export interface NoseySettings {
  openDelimiter: string;
  closeDelimiter: string;
  method: MaskMethod;
  readingView: boolean;
  livePreview: boolean;
  sourceMode: boolean;
  revealOnHover: boolean;
}

export const DEFAULT_SETTINGS: NoseySettings = {
  openDelimiter: '||',
  closeDelimiter: '||',
  method: 'blur',
  readingView: true,
  livePreview: true,
  sourceMode: false,
  revealOnHover: false,
};
