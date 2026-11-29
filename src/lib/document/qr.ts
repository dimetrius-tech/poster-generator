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

/** Light margin around the code, in modules. The QR spec asks for 4; 2 is the usual minimum in print. */
export const QR_QUIET_ZONE = 2;

export type QrLayout = {
  /** Side of one module, in points. */
  moduleSize: number;
  /** Top-left corner of module (0, 0), relative to the element's box. */
  offsetX: number;
  offsetY: number;
};

/**
 * Where the modules go inside the element's box. Modules stay square: the code fits the
 * smaller side and is centred. Shared by the canvas and the PDF so both draw it alike.
 */
export function qrLayout(box: { width: number; height: number }, matrix: QrMatrix): QrLayout {
  const side = Math.min(box.width, box.height);
  const moduleSize = side / (matrix.size + QR_QUIET_ZONE * 2);
  return {
    moduleSize,
    offsetX: (box.width - side) / 2 + QR_QUIET_ZONE * moduleSize,
    offsetY: (box.height - side) / 2 + QR_QUIET_ZONE * moduleSize,
  };
}

/**
 * Runs of dark modules, row by row: one rectangle per run instead of one per module.
 * Fewer shapes, and no hairline seams between neighbouring modules in PDF viewers.
 */
export function qrRuns(matrix: QrMatrix): { row: number; col: number; length: number }[] {
  const runs: { row: number; col: number; length: number }[] = [];
  for (let row = 0; row < matrix.size; row++) {
    let start = -1;
    for (let col = 0; col <= matrix.size; col++) {
      const dark = col < matrix.size && matrix.isDark(row, col);
      if (dark && start < 0) start = col;
      if (!dark && start >= 0) {
        runs.push({ row, col: start, length: col - start });
        start = -1;
      }
    }
  }
  return runs;
}
