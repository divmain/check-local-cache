import { createPurlString, type PackagePurl } from './purl.js';

interface AlertInfo {
  action: string;
  type: string;
  severity: string;
  packageType: string;
  packageName: string;
  packageVersion: string;
}

interface ApiResult {
  alerts: AlertInfo[];
  errors: string[];
}

async function fetchPackageAlerts(purlString: string): Promise<AlertInfo[]> {
  const encodedPurl = encodeURIComponent(purlString);
  const url = `https://firewall-api.socket.dev/purl/${encodedPurl}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'user-agent': 'check-local-cache/1.0.0',
    },
  });

  if (!response.ok) {
    throw new Error(`Socket API returned status ${response.status}`);
  }

  const text = await response.text();
  const results = text
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));

  const alerts: AlertInfo[] = [];
  for (const result of results) {
    if (!result.alerts) {
      continue;
    }
    for (const alert of result.alerts) {
      if (alert.action === 'error' || alert.action === 'warn') {
        alerts.push({
          action: alert.action,
          type: alert.type,
          severity: alert.severity,
          packageType: result.type,
          packageName: result.name,
          packageVersion: result.version,
        });
      }
    }
  }

  return alerts;
}

export async function checkPackages(
  purls: PackagePurl[],
  concurrency = 10
): Promise<ApiResult> {
  const allAlerts: AlertInfo[] = [];
  const errors: string[] = [];

  for (let i = 0; i < purls.length; i += concurrency) {
    const batch = purls.slice(i, i + concurrency);
    const results = await Promise.allSettled(
      batch.map((purl) => fetchPackageAlerts(createPurlString(purl)))
    );

    for (const result of results) {
      if (result.status === 'fulfilled') {
        allAlerts.push(...result.value);
      } else {
        errors.push(result.reason?.message ?? 'Unknown error');
      }
    }
  }

  return { alerts: allAlerts, errors };
}
