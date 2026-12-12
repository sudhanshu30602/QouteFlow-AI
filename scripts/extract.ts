/**
 * Run the RFQ extractor on one text file.
 *   npm run extract -- evals/rfqs/01-clean-email.txt
 */
import { loadEnvConfig } from "@next/env";
import { readFile } from "node:fs/promises";

loadEnvConfig(process.cwd(), true, { info: () => {}, error: console.error });

async function main() {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: npm run extract -- <path-to-rfq.txt>");
    process.exit(1);
  }
  // Import after env is loaded so DEFAULT_MODEL sees GEMINI_MODEL.
  const { extractRFQ } = await import("../lib/extraction/extract");
  const text = await readFile(file, "utf8");
  const { data, meta } = await extractRFQ(text);
  console.log(JSON.stringify(data, null, 2));
  console.error("\nmeta:", meta);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
