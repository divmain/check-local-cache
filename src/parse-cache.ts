import { join } from 'node:path';
import cacache from 'cacache';
import { parseNpmUrlPath, type PackagePurl } from './purl.ts';

export interface CachedArtifact {
  purl: PackagePurl;
}

const FETCH_CACHE_PREFIX = 'make-fetch-happen:request-cache:';

export async function getCachedNpmPackages(
  npmCachePath: string
): Promise<PackagePurl[]> {
  const cacheDir = join(npmCachePath, '_cacache');

  let entries: Record<string, unknown>;
  try {
    entries = await cacache.ls(cacheDir);
  } catch {
    return [];
  }

  const seen = new Set<string>();
  const artifacts: PackagePurl[] = [];

  for (const cacheKey of Object.keys(entries)) {
    if (!cacheKey.startsWith(FETCH_CACHE_PREFIX)) {
      continue;
    }

    const cacheUrl = new URL(cacheKey.slice(FETCH_CACHE_PREFIX.length));
    const purl = parseNpmUrlPath(cacheUrl.pathname);

    if (!purl) {
      continue;
    }

    const purlKey = `${purl.name}@${purl.version}`;
    if (seen.has(purlKey)) {
      continue;
    }
    seen.add(purlKey);

    artifacts.push(purl);
  }

  return artifacts;
}
