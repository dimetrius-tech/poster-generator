import QRCode from "qrcode";

export type QrMatrix = {
  /** Number of modules (squares) per side. */
  size: number;
  /** Row-major; `true` means a dark module. */
  isDark: (row: number, col: number) => boolean;
};

/**
 * Encodes `value` as a QR code and returns its module grid. Both renderers draw
 * this grid as squares, so the QR code stays vector (sharp at any print size).
 * Error correction "M" recovers ~15% damage, a good default for print.
 */
export function getQrMatrix(value: string): QrMatrix {
  const { modules } = QRCode.create(value, { errorCorrectionLevel: "M" });
  return {
    size: modules.size,
    isDark: (row, col) => modules.get(row, col) !== 0,
  };
}
