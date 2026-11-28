/**
 * The main field of the selected element (text content, price amount, QR link, or an
 * image's upload button). Double-clicking an element on the canvas focuses it (or, for
 * the upload button, presses it).
 */
export const PRIMARY_FIELD_ID = "primary-field";

export function focusPrimaryField() {
  // Wait a frame: the panel may still be switching to the newly selected element.
  requestAnimationFrame(() => {
    const field = document.getElementById(PRIMARY_FIELD_ID);
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
      field.focus();
      field.select();
    } else if (field instanceof HTMLButtonElement) {
      // An image's main action is its "Upload image" button, which opens the file picker.
      field.click();
    }
  });
}
