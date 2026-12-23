import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * IndexNow notifies Bing (and so Microsoft Copilot), Yandex, Naver, Seznam and Yep
 * of new or changed URLs. Google does not use IndexNow. The key is public by
 * design: it is served at KEY_LOCATION to prove we own the host.
 */
export const INDEXNOW_KEY = '641a60a371e7ac6fe77017ade5416d3a';
const HOST = 'cryptocards.biz';
const KEY_LOCATION = `https://${HOST}/${INDEXNOW_KEY}.txt`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';

/** Every URL in the built sitemap (the server runs from the project root, next to dist/). */
export async function sitemapUrls(): Promise<string[]> {
  const xml = await readFile(join(process.cwd(), 'dist/client/sitemap-0.xml'), 'utf8');
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
}

export interface IndexNowResult {
  ok: boolean;
  status: number;
  submitted: number;
  message: string;
}

const STATUS_MESSAGES: Record<number, string> = {
  0: 'Could not reach the IndexNow API.',
  200: 'Accepted.',
  202: 'Accepted; the key is still being validated.',
  400: 'Bad request (invalid format).',
  403: 'Key not valid: the key file is not reachable at ' + KEY_LOCATION + '.',
  422: 'Some URLs do not belong to ' + HOST + '.',
  429: 'Too many requests; try again later.',
};

export async function submitToIndexNow(urls: string[]): Promise<IndexNowResult> {
  const urlList = urls.filter((url) => new URL(url).host === HOST).slice(0, 10000);
  if (urlList.length === 0) return { ok: false, status: 0, submitted: 0, message: 'No URLs to submit.' };
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: INDEXNOW_KEY, keyLocation: KEY_LOCATION, urlList }),
      signal: AbortSignal.timeout(15_000),
    });
    const ok = res.status === 200 || res.status === 202;
    return { ok, status: res.status, submitted: ok ? urlList.length : 0, message: indexNowMessage(res.status) };
  } catch {
    return { ok: false, status: 0, submitted: 0, message: indexNowMessage(0) };
  }
}

export function indexNowMessage(status: number): string {
  return STATUS_MESSAGES[status] ?? `Unexpected response ${status}.`;
}
