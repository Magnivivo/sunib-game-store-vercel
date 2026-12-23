import nodemailer from 'nodemailer';
import { DatabaseConfig } from '../config/database.js';
import { EnvConfig } from '../config/env.js';
import { getPublicUrl, listOneObjectKey, resolveImageUrl } from '../utils/storage.util.js';

interface CheckResult {
  name: string;
  status: 'PASS' | 'FAIL' | 'SKIP';
  detail: string;
}

async function fetchPublicStatus(url: string): Promise<{ ok: boolean; status: number }> {
  let response = await fetch(url, { method: 'HEAD' });
  if (response.status === 405) {
    response = await fetch(url, { method: 'GET' });
  }
  return { ok: response.ok, status: response.status };
}

async function verifyDatabase(db: DatabaseConfig): Promise<CheckResult> {
  try {
    const ok = await db.checkConnection();
    return {
      name: 'Database (SELECT 1)',
      status: ok ? 'PASS' : 'FAIL',
      detail: ok ? 'Connected and returned ok=1.' : 'Query did not return ok=1.',
    };
  } catch (error) {
    return {
      name: 'Database (SELECT 1)',
      status: 'FAIL',
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}

async function verifyStorage(envConfig: EnvConfig, db: DatabaseConfig): Promise<CheckResult[]> {
  const results: CheckResult[] = [];
  const env = envConfig.values;

  if (!envConfig.isS3Configured) {
    const missing: string[] = [];
    if (!env.AWS_ENDPOINT_URL_S3.trim()) missing.push('AWS_ENDPOINT_URL_S3');
    if (!env.AWS_ACCESS_KEY_ID.trim()) missing.push('AWS_ACCESS_KEY_ID');
    if (!env.AWS_SECRET_ACCESS_KEY.trim()) missing.push('AWS_SECRET_ACCESS_KEY');
    if (!env.AWS_REGION.trim()) missing.push('AWS_REGION');
    if (!env.S3_BUCKET_NAME.trim()) missing.push('S3_BUCKET_NAME');

    results.push({
      name: 'Storage (list & public read)',
      status: 'FAIL',
      detail: `Missing env key(s): ${missing.join(', ')}`,
    });
    return results;
  }

  try {
    const firstKey = await listOneObjectKey();
    if (!firstKey) {
      results.push({
        name: 'Storage (list one object)',
        status: 'FAIL',
        detail: 'Bucket returned no objects.',
      });
      return results;
    }

    results.push({
      name: 'Storage (list one object)',
      status: 'PASS',
      detail: `Listed key: ${firstKey}`,
    });

    const firstPublicUrl = getPublicUrl(firstKey);
    const firstFetch = await fetchPublicStatus(firstPublicUrl);
    results.push({
      name: 'Storage (public fetch of listed object)',
      status: firstFetch.ok ? 'PASS' : 'FAIL',
      detail: `HTTP ${firstFetch.status} for ${firstKey}`,
    });
  } catch (error) {
    results.push({
      name: 'Storage (list & public read)',
      status: 'FAIL',
      detail: error instanceof Error ? error.message : String(error),
    });
    return results;
  }

  try {
    const rows = await db.query<{ image_id: string; game_id: string; image_path: string }>(
      'SELECT image_id, game_id, image_path FROM game_image ORDER BY game_id ASC, display_order ASC',
    );

    const targets = rows.rows
      .map((row) => ({
        imageId: row.image_id,
        gameId: row.game_id,
        rawPath: row.image_path,
        resolvedUrl: resolveImageUrl(row.image_path),
      }))
      .filter((item) => /^https?:\/\//i.test(item.resolvedUrl));

    const skippedCount = rows.rows.length - targets.length;
    const sample = targets.slice(0, 10);
    const failures: string[] = [];

    for (const item of sample) {
      try {
        const res = await fetchPublicStatus(item.resolvedUrl);
        if (!res.ok) {
          failures.push(`${item.imageId} (${item.gameId}): HTTP ${res.status} ${item.rawPath}`);
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        failures.push(`${item.imageId} (${item.gameId}): ${msg}`);
      }
    }

    results.push({
      name: 'Storage (resolved game_image URLs)',
      status: failures.length === 0 ? 'PASS' : 'FAIL',
      detail:
        failures.length === 0
          ? `Fetched ${sample.length}/${sample.length} resolved URLs OK (${targets.length} absolute, ${skippedCount} default/local skipped).`
          : `${failures.length}/${sample.length} failed: ${failures.join('; ')}`,
    });
  } catch (error) {
    results.push({
      name: 'Storage (resolved game_image URLs)',
      status: 'FAIL',
      detail: error instanceof Error ? error.message : String(error),
    });
  }

  return results;
}

async function verifyMail(envConfig: EnvConfig): Promise<CheckResult[]> {
  const results: CheckResult[] = [];
  const env = envConfig.values;

  if (envConfig.isSmtpConfigured) {
    const transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });

    try {
      await transporter.verify();
      results.push({
        name: 'Mail (SMTP transporter.verify)',
        status: 'PASS',
        detail: `Verified ${env.SMTP_HOST}:${env.SMTP_PORT} (secure=${String(env.SMTP_SECURE)}, no email sent).`,
      });
    } catch (error) {
      results.push({
        name: 'Mail (SMTP transporter.verify)',
        status: 'FAIL',
        detail: error instanceof Error ? error.message : String(error),
      });
    }
  } else {
    results.push({
      name: 'Mail (SMTP transporter.verify)',
      status: 'SKIP',
      detail: 'SMTP_HOST, SMTP_USER, or SMTP_PASS not set.',
    });
  }

  if (envConfig.isBrevoApiConfigured) {
    try {
      const response = await fetch('https://api.brevo.com/v3/account', {
        method: 'GET',
        headers: {
          'api-key': env.BREVO_API_KEY.trim(),
          Accept: 'application/json',
        },
      });
      results.push({
        name: 'Mail (Brevo API read-only check)',
        status: response.ok ? 'PASS' : 'FAIL',
        detail: `HTTP ${response.status} from /v3/account (no email sent).`,
      });
    } catch (error) {
      results.push({
        name: 'Mail (Brevo API read-only check)',
        status: 'FAIL',
        detail: error instanceof Error ? error.message : String(error),
      });
    }
  } else {
    results.push({
      name: 'Mail (Brevo API read-only check)',
      status: 'SKIP',
      detail: 'BREVO_API_KEY is not set.',
    });
  }

  return results;
}

async function main(): Promise<void> {
  const envConfig = EnvConfig.getInstance();
  const db = DatabaseConfig.getInstance();

  const results: CheckResult[] = [];
  try {
    results.push(await verifyDatabase(db));
    results.push(...(await verifyStorage(envConfig, db)));
    results.push(...(await verifyMail(envConfig)));
  } finally {
    await db.close().catch(() => {});
  }

  let hasFailure = false;
  for (const result of results) {
    console.log(`[${result.status}] ${result.name}: ${result.detail}`);
    if (result.status === 'FAIL') {
      hasFailure = true;
    }
  }

  if (hasFailure) {
    process.exitCode = 1;
  }
}

void main();
