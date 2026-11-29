import { ArrowDownIcon, ExternalLinkIcon } from "lucide-react";
import { getImageProps } from "next/image";

import { buttonVariants } from "@/components/ui/button";

import editorScreenshot from "../../../public/landing/editor.png";

export const REPO_URL = "https://github.com/dimetrius-tech/poster-generator";

const { props: screenshot } = getImageProps({
  src: editorScreenshot,
  alt: "The editor with an electronics sale poster open: layers on the left, the poster in the middle, and the selected headline's settings on the right.",
  // The largest thing on the page (LCP): load it right away, ahead of other images.
  loading: "eager",
  fetchPriority: "high",
  sizes: "(min-width: 1024px) 640px, 100vw",
  className: "h-auto w-full rounded-xl border shadow-xl",
});

/** The pitch above the start screen: what the app does, and a way straight in. */
export function Hero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
    >
      <div className="space-y-6">
        <h1
          id="hero-heading"
          className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl"
        >
          Design print‑ready ad posters in your browser
        </h1>
        <p className="max-w-xl text-lg text-pretty text-muted-foreground">
          Place a product photo, headline, labels, price and QR code on a free-form canvas, then
          download a vector PDF ready for print. No sign-up: everything stays in your browser.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <a href="#start" className={buttonVariants({ size: "lg" })}>
            Start designing
            <ArrowDownIcon aria-hidden="true" />
          </a>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            Source code
            <ExternalLinkIcon aria-hidden="true" />
            <span className="sr-only">(opens GitHub in a new tab)</span>
          </a>
        </div>
      </div>
      {/* A plain <img> with Next.js's optimized sources: <Image> is a client component
          and would add its JavaScript to this otherwise server-only page. */}
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img {...screenshot} />
    </section>
  );
}
