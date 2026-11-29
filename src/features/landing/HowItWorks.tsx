import { FileDownIcon, LayoutTemplateIcon, PencilRulerIcon, type LucideIcon } from "lucide-react";

const STEPS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: LayoutTemplateIcon,
    title: "Pick a starting point",
    text: "A blank page or one of the templates, in A3, A4, A5 or US Letter.",
  },
  {
    icon: PencilRulerIcon,
    title: "Make it yours",
    text: "Edit text, prices, labels and QR codes, upload a product photo, and snap things into place.",
  },
  {
    icon: FileDownIcon,
    title: "Download the PDF",
    text: "A vector PDF with the fonts embedded, sharp at any print size.",
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-heading" className="space-y-4">
      <h2 id="how-heading" className="sr-only">
        How it works
      </h2>
      <ol className="grid gap-4 sm:grid-cols-3">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="flex gap-3 rounded-lg border bg-card p-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <div className="space-y-1">
              <p className="text-sm font-medium">
                <span className="sr-only">Step {i + 1}: </span>
                {title}
              </p>
              <p className="text-sm text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
