import { describe, expect, it } from "vitest";

import { isTypingTarget, NUDGE_LARGE, resolveShortcut, type KeyInput } from "./shortcuts";

const key = (k: Partial<KeyInput>): KeyInput => ({
  key: "",
  code: "",
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  ...k,
});

describe("resolveShortcut", () => {
  it("handles undo and redo with ⌘ or Ctrl", () => {
    expect(resolveShortcut(key({ code: "KeyZ", metaKey: true }))).toEqual({ type: "undo" });
    expect(resolveShortcut(key({ code: "KeyZ", ctrlKey: true }))).toEqual({ type: "undo" });
    expect(resolveShortcut(key({ code: "KeyZ", metaKey: true, shiftKey: true }))).toEqual({
      type: "redo",
    });
    expect(resolveShortcut(key({ code: "KeyY", ctrlKey: true }))).toEqual({ type: "redo" });
  });

  it("works with non-Latin layouts (uses the physical key)", () => {
    expect(resolveShortcut(key({ key: "я", code: "KeyZ", ctrlKey: true }))).toEqual({
      type: "undo",
    });
  });

  it("maps delete, duplicate and escape", () => {
    expect(resolveShortcut(key({ key: "Backspace" }))).toEqual({ type: "delete" });
    expect(resolveShortcut(key({ key: "Delete" }))).toEqual({ type: "delete" });
    expect(resolveShortcut(key({ code: "KeyD", metaKey: true }))).toEqual({ type: "duplicate" });
    expect(resolveShortcut(key({ key: "Escape" }))).toEqual({ type: "deselect" });
  });

  it("nudges by 1 pt, or 10 pt with Shift", () => {
    expect(resolveShortcut(key({ key: "ArrowLeft" }))).toEqual({ type: "nudge", dx: -1, dy: 0 });
    expect(resolveShortcut(key({ key: "ArrowDown", shiftKey: true }))).toEqual({
      type: "nudge",
      dx: 0,
      dy: NUDGE_LARGE,
    });
  });

  it("maps brackets to z-order", () => {
    expect(resolveShortcut(key({ code: "BracketRight", metaKey: true }))).toEqual({
      type: "reorder",
      direction: "forward",
    });
    expect(resolveShortcut(key({ code: "BracketLeft", ctrlKey: true, shiftKey: true }))).toEqual({
      type: "reorder",
      direction: "back",
    });
  });

  it("ignores plain letters and Alt combinations", () => {
    expect(resolveShortcut(key({ key: "z", code: "KeyZ" }))).toBeNull();
    expect(resolveShortcut(key({ code: "KeyZ", metaKey: true, altKey: true }))).toBeNull();
  });
});

describe("isTypingTarget", () => {
  it("is true for text fields and false for buttons and checkboxes", () => {
    const make = (html: string) => {
      document.body.innerHTML = html;
      return document.body.firstElementChild;
    };
    expect(isTypingTarget(make("<input type='text'>"))).toBe(true);
    expect(isTypingTarget(make("<input type='number'>"))).toBe(true);
    expect(isTypingTarget(make("<textarea></textarea>"))).toBe(true);
    expect(isTypingTarget(make("<input type='checkbox'>"))).toBe(false);
    expect(isTypingTarget(make("<input type='color'>"))).toBe(false);
    expect(isTypingTarget(make("<button>x</button>"))).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});
