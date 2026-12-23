import type { APIRoute } from 'astro';
import { sitemapUrls, submitToIndexNow } from '@/lib/indexnow';

export const prerender = false;

export const POST: APIRoute = async ({ redirect }) => {
  let urls: string[];
  try {
    urls = await sitemapUrls();
  } catch {
    return redirect('/admin?indexnow=nositemap', 303);
  }
  const result = await submitToIndexNow(urls);
  return redirect(`/admin?indexnow=${result.status}&count=${result.submitted}`, 303);
};
