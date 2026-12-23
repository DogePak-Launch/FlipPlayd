#!/usr/bin/env node
// FlipPlayd — IndexNow submitter (no account, no signup, no paid tool).
// IndexNow tells search engines such as Bing that the site has new or changed pages.
// The site proves it owns the key with the key file at the site root:
//   https://dogepak-launch.github.io/FlipPlayd/<key>.txt
//
// Run this after the deploy so the key file is live:
//   node tools/indexnow.mjs            # sends the default FlipPlayd page list
//   node tools/indexnow.mjs <url> ...  # sends only the URLs you name

import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const SITE_ORIGIN = 'https://dogepak-launch.github.io';
const SITE_PATH = '/FlipPlayd/';
const SITE_URL = SITE_ORIGIN + SITE_PATH;
const ENDPOINT = 'https://api.indexnow.org/indexnow';
/* The two real pages: the app Home (canonical home) and the landing page. */
const DEFAULT_URLS = [SITE_URL, `${SITE_URL}landing.html`];

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/* Find the IndexNow key file at the site root: <32 hex chars>.txt whose whole content is
   that same key. */
async function findKey() {
  const names = await readdir(root);
  const candidates = names.filter((name) => /^[a-f0-9]{32}\.txt$/i.test(name));
  for (const name of candidates) {
    const key = name.slice(0, -4);
    const content = (await readFile(path.join(root, name), 'utf8')).trim();
    if (content === key) return key;
  }
  throw new Error('No IndexNow key file found at the site root (expected a file named <key>.txt that holds only the key).');
}

const key = await findKey();
const keyLocation = `${SITE_URL}${key}.txt`;
const args = process.argv.slice(2).filter((arg) => /^https?:\/\//i.test(arg));
const urlList = args.length ? args : DEFAULT_URLS;
const host = new URL(SITE_URL).host;

const body = JSON.stringify({ host, key, keyLocation, urlList });

console.log(`IndexNow: sending ${urlList.length} URL(s) for ${host}`);
console.log(`Key file: ${keyLocation}`);
for (const url of urlList) console.log(`  ${url}`);

try {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body,
  });
  const text = (await res.text()).trim();
  console.log(`HTTP status: ${res.status} ${res.statusText}`);
  if (text) console.log(`Response: ${text}`);
  if (res.status === 200 || res.status === 202) {
    console.log('IndexNow accepted the submission.');
  } else {
    console.error('IndexNow did not accept the submission (200 or 202 means OK).');
    process.exitCode = 1;
  }
} catch (err) {
  console.error(`IndexNow request failed: ${err && err.message ? err.message : err}`);
  process.exitCode = 1;
}
