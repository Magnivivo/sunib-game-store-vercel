import { ListObjectsV2Command } from '@aws-sdk/client-s3';
import { DatabaseConfig } from '../config/database.js';
import { EnvConfig } from '../config/env.js';
import { StorageUtil } from '../utils/storage.util.js';

interface ImageRow {
  source: string;
  field: string;
  id: string;
  path: string;
}

function normalizeDbPath(value: string): string {
  return value.trim().replace(/^\/+/, '').replace(/^sunib-assets\/+/i, '');
}

async function listAllObjectKeys(): Promise<Set<string>> {
  const { client, bucket } = StorageUtil.getS3Client();
  const keys = new Set<string>();
  let continuationToken: string | undefined;

  do {
    const response = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        ContinuationToken: continuationToken,
      }),
    );
    for (const item of response.Contents ?? []) {
      if (item.Key) keys.add(item.Key);
    }
    continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined;
  } while (continuationToken);

  return keys;
}

async function main(): Promise<void> {
  const env = EnvConfig.getInstance();
  if (!env.isS3Configured) {
    console.error('[FAIL] Storage audit: S3 environment is incomplete.');
    process.exitCode = 1;
    return;
  }

  const db = DatabaseConfig.getInstance();
  const rows: ImageRow[] = [];

  try {
    const games = await db.query<{ image_id: string; image_path: string }>(
      'SELECT image_id, image_path FROM game_image',
    );
    for (const row of games.rows) {
      rows.push({ source: 'game_image', field: 'image_path', id: row.image_id, path: row.image_path });
    }

    const publishers = await db.query<{
      publisher_id: string;
      publisher_logo_path: string | null;
      publisher_banner_path: string | null;
    }>('SELECT publisher_id, publisher_logo_path, publisher_banner_path FROM publisher');
    for (const row of publishers.rows) {
      if (row.publisher_logo_path) {
        rows.push({
          source: 'publisher',
          field: 'publisher_logo_path',
          id: row.publisher_id,
          path: row.publisher_logo_path,
        });
      }
      if (row.publisher_banner_path) {
        rows.push({
          source: 'publisher',
          field: 'publisher_banner_path',
          id: row.publisher_id,
          path: row.publisher_banner_path,
        });
      }
    }

    const promos = await db.query<{ promo_id: string; promo_image_path: string | null }>(
      'SELECT promo_id, promo_image_path FROM promo_banner',
    );
    for (const row of promos.rows) {
      if (row.promo_image_path) {
        rows.push({
          source: 'promo_banner',
          field: 'promo_image_path',
          id: row.promo_id,
          path: row.promo_image_path,
        });
      }
    }

    const objectKeys = await listAllObjectKeys();
    const settings = StorageUtil.getS3Settings();
    const bucketPrefix = `${settings.bucket}/`;
    let matches = 0;
    let mismatches = 0;

    for (const row of rows) {
      if (!row.path || /^https?:\/\//i.test(row.path) || row.path.startsWith('/assets/images/defaults/')) {
        continue;
      }

      const candidates = [
        normalizeDbPath(row.path),
        normalizeDbPath(row.path.replace(/^\/?sunib-assets\/+/i, '')),
        row.path.trim().replace(/^\/+/, '').replace(bucketPrefix, ''),
      ];
      const matched = candidates.some((candidate) => objectKeys.has(candidate));
      if (matched) {
        matches += 1;
      } else {
        mismatches += 1;
        console.log(
          `[MISMATCH] ${row.source}.${row.field} id=${row.id} db_path=${row.path}`,
        );
      }
    }

    console.log(
      `[PASS] Storage audit completed: ${matches} matches, ${mismatches} mismatches, ${objectKeys.size} bucket objects.`,
    );
  } finally {
    await db.close();
  }
}

void main();
