import config from '@config';

/**
 * Resolve a hex color to decimal, supporting # and without.
 */
export const resolveHex = (hex?: string): number => {
  if (!hex) return 0;
  return parseInt(hex.replace('#', ''), 16);
};

export enum Colors {
  Primary = resolveHex(config.colors?.primary || '#7289da'),
  Danger = resolveHex(config.colors?.danger || '#ff0000'),
  Success = resolveHex(config.colors?.success || '#32a852'),
  Victory = resolveHex(config.colors?.victory || '#ffcc00'),
  Warning = resolveHex(config.colors?.warning || '#ffcc00'),
}
