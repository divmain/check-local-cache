#!/usr/bin/env node

import { getNpmCachePath } from './cache-paths.js';
import { getCachedNpmPackages } from './parse-cache.js';
import { checkPackages } from './api.js';

async function main() {
  console.log('Discovering npm cache path...');
  const cachePath = await getNpmCachePath();

  if (!cachePath) {
    console.error('Could not find npm cache directory');
    process.exit(1);
  }

  console.log(`Found npm cache at: ${cachePath}`);
  console.log('Scanning cached packages...');

  const cachedPackagePurls = await getCachedNpmPackages(cachePath);

  if (cachedPackagePurls.length === 0) {
    console.log('No cached packages found.');
    process.exit(0);
  }

  console.log(`Found ${cachedPackagePurls.length} cached packages. Checking against Socket security policies...`);

  const { alerts, errors } = await checkPackages(cachedPackagePurls);

  if (errors.length > 0) {
    console.error(`\nEncountered ${errors.length} API errors:`);
    for (const error of errors.slice(0, 5)) {
      console.error(`  - ${error}`);
    }
    if (errors.length > 5) {
      console.error(`  ... and ${errors.length - 5} more`);
    }
  }

  const blocked = alerts.filter((a) => a.action === 'error');
  const warnings = alerts.filter((a) => a.action === 'warn');

  if (blocked.length === 0 && warnings.length === 0) {
    console.log('\nNo policy violations found in cached packages.');
    process.exit(0);
  }

  if (blocked.length > 0) {
    console.log(`\n\x1b[31m${blocked.length} package(s) violate security policy:\x1b[0m`);
    const seen = new Set<string>();
    for (const alert of blocked) {
      const key = `${alert.packageName}@${alert.packageVersion}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      console.log(`  - ${alert.packageName}@${alert.packageVersion}`);
    }
  }

  if (warnings.length > 0) {
    console.log(`\n\x1b[33m${warnings.length} package(s) have warnings:\x1b[0m`);
    const seen = new Set<string>();
    for (const alert of warnings) {
      const key = `${alert.packageName}@${alert.packageVersion}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      console.log(`  - ${alert.packageName}@${alert.packageVersion} (${alert.type})`);
    }
  }

  process.exit(blocked.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
