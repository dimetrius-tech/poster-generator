/** An image ready for react-pdf: its bytes as a data URL and its natural size in pixels. */
export type ResolvedImage = { src: string; width: number; height: number };

/** Images by asset id. Loaded from storage before rendering, so the renderer stays pure. */
export type ResolvedImages = ReadonlyMap<string, ResolvedImage>;
