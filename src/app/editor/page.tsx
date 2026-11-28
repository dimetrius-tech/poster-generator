import type { Metadata } from "next";

import { EditorLoader } from "@/features/editor/EditorLoader";

export const metadata: Metadata = {
  title: "Editor · Poster Generator",
};

export default function EditorPage() {
  return <EditorLoader />;
}
