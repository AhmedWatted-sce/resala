import QRCode from 'qrcode';

/** Generate a crisp real scannable QR code PNG data URL locally (no external API) */
export async function generateQrDataUrl(
  value: string,
  options: { color?: string; bgColor?: string; width?: number } = {}
): Promise<string> {
  const text = value.trim() || 'https://risala.app';
  const color = options.color || '#1B1917';
  const bgColor = options.bgColor || '#FCFBF8';
  return QRCode.toDataURL(text, {
    width: options.width ?? 320,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: color,
      light: bgColor === 'transparent' ? '#00000000' : bgColor,
    },
  });
}
