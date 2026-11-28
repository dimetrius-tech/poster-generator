/**
 * The main field of the selected element (text content, price amount, QR link).
 * Double-clicking an element on the canvas focuses it.
 */
export const PRIMARY_FIELD_ID = "primary-field";

export function focusPrimaryField() {
  // Wait a frame: the panel may still be switching to the newly selected element.
  requestAnimationFrame(() => {
    const field = document.getElementById(PRIMARY_FIELD_ID);
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
      field.focus();
      field.select();
    }
  });
}
