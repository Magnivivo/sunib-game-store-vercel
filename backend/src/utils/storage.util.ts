import {
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import type { PutObjectCommandInput } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { EnvConfig } from '../config/env.js';

export interface S3Settings {
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  bucket: string;
}

export class StorageUtil {
  private static cachedClient: S3Client | null = null;
  private static cachedClientFingerprint = '';

  public static getS3Settings(): S3Settings {
    const env = EnvConfig.getInstance().values;
    return {
      endpoint: env.AWS_ENDPOINT_URL_S3.trim().replace(/\/+$/, ''),
      accessKeyId: env.AWS_ACCESS_KEY_ID.trim(),
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY.trim(),
      region: env.AWS_REGION.trim(),
      bucket: env.S3_BUCKET_NAME.trim().replace(/^\/+|\/+$/g, ''),
    };
  }

  public static getS3Client(): { client: S3Client; bucket: string } {
    const settings = StorageUtil.getS3Settings();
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
    if (!StorageUtil.cachedClient || StorageUtil.cachedClientFingerprint !== fingerprint) {
      StorageUtil.cachedClient = new S3Client({
        endpoint: settings.endpoint,
        region: settings.region,
        credentials: {
          accessKeyId: settings.accessKeyId,
          secretAccessKey: settings.secretAccessKey,
        },
        forcePathStyle: true,
        requestChecksumCalculation: 'WHEN_REQUIRED',
      });
      StorageUtil.cachedClientFingerprint = fingerprint;
    }

    return { client: StorageUtil.cachedClient, bucket: settings.bucket };
  }

  private static normalizeObjectKey(rawKey: string, bucket: string): string {
    let key = rawKey.trim().replace(/^\/+/, '');
    if (bucket && key.startsWith(`${bucket}/`)) {
      key = key.slice(bucket.length + 1);
    }
    return key.replace(/^\/+/, '');
  }

  private static encodeKeySegments(key: string): string {
    return key
      .split('/')
      .filter((segment) => segment.length > 0)
      .map((segment) => encodeURIComponent(segment))
      .join('/');
  }

  public static isDefaultAssetPath(value: string): boolean {
    return value.trim().startsWith('/assets/images/defaults/');
  }

  public static async uploadObject(
    key: string,
    body: NonNullable<PutObjectCommandInput['Body']>,
    contentType: string,
  ): Promise<string> {
    const { client, bucket } = StorageUtil.getS3Client();
    const normalizedKey = StorageUtil.normalizeObjectKey(key, bucket);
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

  public static async getPresignedUrl(key: string, expiresIn = 3600): Promise<string> {
    const { client, bucket } = StorageUtil.getS3Client();
    const normalizedKey = StorageUtil.normalizeObjectKey(key, bucket);
    if (!normalizedKey) {
      throw new Error('Object key must not be empty.');
    }

    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: normalizedKey,
    });

    return getSignedUrl(client, command, { expiresIn });
  }

  public static getPublicUrl(key: string): string {
    const { endpoint, bucket } = StorageUtil.getS3Settings();
    if (!endpoint || !bucket) {
      throw new Error(
        'Cannot build S3 public URL: AWS_ENDPOINT_URL_S3 and S3_BUCKET_NAME must be configured.',
      );
    }

    const normalizedKey = StorageUtil.normalizeObjectKey(key, bucket);
    const encodedBucket = encodeURIComponent(bucket);
    const encodedKey = StorageUtil.encodeKeySegments(normalizedKey);

    return encodedKey
      ? `${endpoint}/${encodedBucket}/${encodedKey}`
      : `${endpoint}/${encodedBucket}`;
  }

  public static resolveImageUrl(value: string): string {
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

    if (StorageUtil.isDefaultAssetPath(trimmed)) {
      return trimmed;
    }

    const { endpoint, bucket } = StorageUtil.getS3Settings();
    if (!endpoint || !bucket) {
      return value;
    }

    const normalizedKey = StorageUtil.normalizeObjectKey(trimmed, bucket);
    if (!normalizedKey) {
      return value;
    }

    return StorageUtil.getPublicUrl(normalizedKey);
  }

  public static async listOneObjectKey(): Promise<string | null> {
    const { client, bucket } = StorageUtil.getS3Client();
    const response = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        MaxKeys: 1,
      }),
    );
    return response.Contents?.[0]?.Key ?? null;
  }
}
