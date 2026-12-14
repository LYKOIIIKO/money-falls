export type BillKind = 'small' | 'medium' | 'large';

export interface BillVisualConfig {
  textureKey: string;
  value: number;
  widthPx: number;
  heightPx: number;
  fallSpeedPxPerSecond: number;
}

export const BILL_CONFIG: Record<BillKind, BillVisualConfig> = {
  small: { textureKey: 'small-bill', value: 1, widthPx: 72, heightPx: 42, fallSpeedPxPerSecond: 112 },
  medium: { textureKey: 'medium-bill', value: 5, widthPx: 108, heightPx: 62, fallSpeedPxPerSecond: 104 },
  large: { textureKey: 'large-bill', value: 10, widthPx: 148, heightPx: 82, fallSpeedPxPerSecond: 96 },
};

export const BILL_SWAY_AMPLITUDE_PX = 24;
export const BILL_SWAY_PERIOD_MS = 520;
export const BILL_TILT_DEGREES = 7;
