"use client";

import dynamic from "next/dynamic";

import { EditorSkeleton } from "./EditorSkeleton";

/**
 * Konva needs `window` and a real <canvas>, so the editor is browser-only.
 * Next.js 16 only allows `ssr: false` inside a Client Component, hence this small wrapper.
 * It also keeps Konva out of the landing page's JavaScript bundle.
 */
const Editor = dynamic(() => import("./Editor").then((m) => m.Editor), {
  ssr: false,
  loading: () => <EditorSkeleton />,
});

export function EditorLoader() {
  return <Editor />;
}
