import { Image, View } from "@react-pdf/renderer";

import type { ImageElement } from "@/lib/document/schema";
import { fitImage } from "@/lib/images/imageFit";

import { imagePlacement, pdfBox } from "./layout";
import type { ResolvedImage } from "./resolvedImages";

/**
 * The image fitted into its box like ImageNode ("contain" or "cover"), using the same
 * `fitImage`. The box clips the image, which is how "cover" crops.
 *
 * Two boxes: react-pdf applies a box's `overflow: hidden` clip before its own rotation,
 * so a rotated box would clip with an upright rectangle. The outer box rotates; the
 * inner one clips inside the rotated space.
 */
export function PdfImage({ element, image }: { element: ImageElement; image: ResolvedImage }) {
  const fit = fitImage(element, image, element.fit);
  return (
    <View style={pdfBox(element)}>
      <View
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: element.width,
          height: element.height,
          overflow: "hidden",
        }}
      >
        {/* react-pdf's Image draws into the PDF; it isn't an HTML <img>, so no alt. */}
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <Image src={image.src} style={{ position: "absolute", ...imagePlacement(fit, image) }} />
      </View>
    </View>
  );
}
