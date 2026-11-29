import { Text } from "@react-pdf/renderer";

import { wordRuns } from "./layout";

/** Text as one run per word and space (see `wordRuns`), inside a parent <Text>. */
export function PdfRuns({ text }: { text: string }) {
  return wordRuns(text).map((run, i) => <Text key={i}>{run}</Text>);
}
