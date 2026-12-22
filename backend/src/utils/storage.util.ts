import {
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import type { PutObjectCommandInput } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { EnvConfig } from '../config/env.js';

let cachedClient: S3Client | null = null;
let cachedClientFingerprint = '';

function getS3Settings(): {
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  bucket: string;
} {
  const env = EnvConfig.getInstance().values;
  return {
    endpoint: env.AWS_ENDPOINT_URL_S3.trim().replace(/\/+$/, ''),
    accessKeyId: env.AWS_ACCESS_KEY_ID.trim(),
    secretAccessKey: env.AWS_SECRET_ACCESS_KEY.trim(),
    region: env.AWS_REGION.trim(),
    bucket: env.S3_BUCKET_NAME.trim().replace(/^\/+|\/+$/g, ''),
  };
}

function getS3Client(): { client: S3Client; bucket: string } {
  const settings = getS3Settings();
  const missing: string[] = [];
  if (!settings.endpoint) missing.push('AWS_ENDPOINT_URL_S3');
  if (!settings.accessKeyId) missing.push('AWS_ACCESS_KEY_ID');
  if (!settings.secretAccessKey) missing.push('AWS_SECRET_ACCESS_KEY');
  if (!settings.region) missing.push('AWS_REGION');
  if (!settings.bucket) missing.push('S3_BUCKET_NAME');

  if (missing.length > 0) {
    throw new Error(
      `Neon Object Storage (S3) is not configured; missing env key(s): ${missing.join(', ')}.`,
    );
  }

  const fingerprint = `${settings.endpoint}|${settings.region}|${settings.bucket}|${settings.accessKeyId}`;
  if (!cachedClient || cachedClientFingerprint !== fingerprint) {
    cachedClient = new S3Client({
      endpoint: settings.endpoint,
      region: settings.region,
      credentials: {
        accessKeyId: settings.accessKeyId,
        secretAccessKey: settings.secretAccessKey,
      },
      forcePathStyle: true,
      requestChecksumCalculation: 'WHEN_REQUIRED',
    });
    cachedClientFingerprint = fingerprint;
  }

  return { client: cachedClient, bucket: settings.bucket };
}

function normalizeObjectKey(rawKey: string, bucket: string): string {
  let key = rawKey.trim().replace(/^\/+/, '');
  if (bucket && key.startsWith(`${bucket}/`)) {
    key = key.slice(bucket.length + 1);
  }
  return key.replace(/^\/+/, '');
}

function encodeKeySegments(key: string): string {
  return key
    .split('/')
    .filter((segment) => segment.length > 0)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export async function uploadObject(
  key: string,
  body: NonNullable<PutObjectCommandInput['Body']>,
  contentType: string,
): Promise<string> {
  const { client, bucket } = getS3Client();
  const normalizedKey = normalizeObjectKey(key, bucket);
  if (!normalizedKey) {
    throw new Error('Object key must not be empty.');
  }

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: normalizedKey,
      Body: body,
      ContentType: contentType,
    }),
  );

  return normalizedKey;
}

export async function getPresignedUrl(key: string, expiresIn = 3600): Promise<string> {
  const { client, bucket } = getS3Client();
  const normalizedKey = normalizeObjectKey(key, bucket);
  if (!normalizedKey) {
    throw new Error('Object key must not be empty.');
  }

  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: normalizedKey,
  });

  return getSignedUrl(client, command, { expiresIn });
}

export function getPublicUrl(key: string): string {
  const { endpoint, bucket } = getS3Settings();
  if (!endpoint || !bucket) {
    throw new Error(
      'Cannot build S3 public URL: AWS_ENDPOINT_URL_S3 and S3_BUCKET_NAME must be configured.',
    );
  }

  const normalizedKey = normalizeObjectKey(key, bucket);
  const encodedBucket = encodeURIComponent(bucket);
  const encodedKey = encodeKeySegments(normalizedKey);

  return encodedKey ? `${endpoint}/${encodedBucket}/${encodedKey}` : `${endpoint}/${encodedBucket}`;
}

export function resolveImageUrl(value: string): string {
  if (!value) {
    return value;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return value;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith('/assets/images/defaults/')) {
    return trimmed;
  }

  const { endpoint, bucket } = getS3Settings();
  if (!endpoint || !bucket) {
    return value;
  }

  const normalizedKey = normalizeObjectKey(trimmed, bucket);
  if (!normalizedKey) {
    return value;
  }

  return getPublicUrl(normalizedKey);
}

export async function listOneObjectKey(): Promise<string | null> {
  const { client, bucket } = getS3Client();
  const response = await client.send(
    new ListObjectsV2Command({
      Bucket: bucket,
      MaxKeys: 1,
    }),
  );
  return response.Contents?.[0]?.Key ?? null;
}

export { getS3Client, getS3Settings };
