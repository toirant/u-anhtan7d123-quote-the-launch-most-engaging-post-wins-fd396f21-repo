// main.ts — "Quote the Launch" entry program (Node 22, standard library only).
//
// What it does: reads POST.json from the repository root, validates that it
// names one X post, and copies it byte-for-byte into the output directory
// (MAKEFUN_OUTPUT_DIR, default /output). That is all the grader needs from
// this program: the house reads the post itself from X and writes its own
// counts file to /output after this program runs.
//
// The program never deletes the output directory (the grader mounts it and
// runs as an unprivileged user), never touches the network, and writes the
// same bytes on every run, so the two grader runs agree exactly.

import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// An X post address, as the bounty rules define it:
// https://x.com/<handle>/status/<id> (twitter.com, www./mobile. and
// /i/web/status/<id> forms are accepted too; a query or fragment is read past).
const POST_URL_RE =
  /^https?:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i\/web\/status\/|[A-Za-z0-9_]+\/status\/)(\d+)(?:[?#].*)?$/;

// The placeholder address kept in POST.json before the post exists.
// It is exempt from the digit check so the program can be validated
// end-to-end before nero posts; it must be replaced with the real post
// address before the entry is submitted, or the gate refuses the entry.
const PLACEHOLDER_URL = "https://x.com/toirant/status/0";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const postPath = join(repoRoot, "POST.json");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const outPath = join(outDir, "POST.json");

const raw = readFileSync(postPath, "utf8");
let post: unknown;
try {
  post = JSON.parse(raw);
} catch {
  throw new Error("POST.json is not valid JSON");
}
if (typeof post !== "object" || post === null || Array.isArray(post)) {
  throw new Error("POST.json must be a JSON object with a url field");
}
const url = (post as { url?: unknown }).url;
if (typeof url !== "string" || url.length === 0) {
  throw new Error("POST.json must name a post url");
}
if (url !== PLACEHOLDER_URL && !POST_URL_RE.test(url)) {
  throw new Error(`POST.json url is not an X post address: ${url}`);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(postPath, outPath);

// Read the copy back and confirm it is byte-for-byte identical to the
// source, so a partial or failed copy can never pass silently. The two
// grader runs must write the same bytes, and this check proves this run did.
const copied = readFileSync(outPath, "utf8");
if (copied !== raw) {
  throw new Error("copied POST.json does not match the source byte-for-byte");
}
const shown = url === PLACEHOLDER_URL ? "placeholder (post not made yet)" : url;
console.log(`Wrote ${outPath} (${raw.length} bytes) for post ${shown}`);
