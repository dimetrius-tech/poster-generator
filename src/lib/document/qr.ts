import QRCode from "qrcode";

export type QrMatrix = {
  /** Number of modules (squares) per side. */
  size: number;
  /** Row-major; `true` means a dark module. */
  isDark: (row: number, col: number) => boolean;
};

export type QrResult =
  { ok: true; matrix: QrMatrix } | { ok: false; reason: "empty" | "too-long" | "invalid" };

/**
 * Encodes `value` as a QR code and returns its module grid. Both renderers draw
 * this grid as squares, so the QR code stays vector (sharp at any print size).
 * Error correction "M" recovers ~15% damage, a good default for print.
 *
 * Never throws: empty or oversized values return a reason the renderers can show,
 * because a value the user is still typing must not crash the canvas.
 */
export function getQrMatrix(value: string): QrResult {
  if (value.length === 0) return { ok: false, reason: "empty" };
  try {
    const { modules } = QRCode.create(value, { errorCorrectionLevel: "M" });
    return {
      ok: true,
      matrix: { size: modules.size, isDark: (row, col) => modules.get(row, col) !== 0 },
    };
  } catch (error) {
    const tooLong = error instanceof Error && /too big/i.test(error.message);
    return { ok: false, reason: tooLong ? "too-long" : "invalid" };
  }
}

export const QR_ERROR_MESSAGES: Record<Extract<QrResult, { ok: false }>["reason"], string> = {
  empty: "Add a link or text",
  "too-long": "Text too long for a QR code",
  invalid: "Can't encode this text",
};
