// SPDX-License-Identifier: MIT
// Entry program for make.fun bounty boost-x-daily-20261213-2000.
//
// The scored artifact is POSTS.json (the addresses of the four quote
// posts on X) plus the posts themselves; this program only has to hand
// POSTS.json to the grader unchanged and exit 0. It sanity-checks the
// file's shape first so a malformed list fails loudly here instead of
// silently at the gate. Standard library only, no network, no clock,
// no randomness: two runs write identical bytes.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const botDir: string = process.env.MAKEFUN_BOT_DIR ?? ".";
const outputDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const raw: Buffer = readFileSync(join(botDir, "POSTS.json"));
const parsed: unknown = JSON.parse(raw.toString("utf8"));

const posts: unknown =
  parsed !== null && typeof parsed === "object"
    ? (parsed as { posts?: unknown }).posts
    : undefined;

if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  throw new Error("POSTS.json must list between 1 and 4 post addresses");
}

const addressPattern =
  /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/[A-Za-z0-9_]+\/status\/[0-9]+$/;
const seen = new Set<string>();
let handle: string | undefined;
for (const post of posts) {
  if (typeof post !== "string" || !addressPattern.test(post)) {
    throw new Error(`not an X post address: ${String(post)}`);
  }
  const id: string = post.slice(post.lastIndexOf("/") + 1);
  if (seen.has(id)) {
    throw new Error(`duplicate post id in POSTS.json: ${id}`);
  }
  seen.add(id);
  // The bounty reads every named post as one account's work, so a list
  // mixing handles would fail at the gate; catch it here instead.
  const postHandle: string = post.split("/")[3].toLowerCase();
  if (handle === undefined) {
    handle = postHandle;
  } else if (postHandle !== handle) {
    throw new Error(`POSTS.json mixes X accounts: ${handle} and ${postHandle}`);
  }
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), raw);
