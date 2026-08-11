import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  PutBucketCorsCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "@/server/env";
import { log } from "@/server/log";

let client: S3Client | undefined;
let browserClient: S3Client | undefined;

function s3Config(endpoint: string) {
  const config = env();
  return {
    endpoint,
    region: config.S3_REGION,
    forcePathStyle: true,
    credentials: {
      accessKeyId: config.S3_ACCESS_KEY_ID,
      secretAccessKey: config.S3_SECRET_ACCESS_KEY,
    },
  };
}

function s3() {
  client ??= new S3Client(s3Config(env().S3_ENDPOINT));
  return client;
}

function browserS3() {
  browserClient ??= new S3Client(s3Config(env().S3_BROWSER_ENDPOINT));
  return browserClient;
}

let ready: Promise<void> | undefined;
export function ensureMediaBucket() {
  ready ??= (async () => {
    const config = env();
    try {
      await s3().send(new HeadBucketCommand({ Bucket: config.S3_BUCKET }));
    } catch {
      log.debug("media bucket not found, attempting to create", { bucket: config.S3_BUCKET });
      await s3().send(new CreateBucketCommand({ Bucket: config.S3_BUCKET }));
    }
    await s3().send(
      new PutBucketCorsCommand({
        Bucket: config.S3_BUCKET,
        CORSConfiguration: {
          CORSRules: [
            {
              AllowedHeaders: ["content-type"],
              AllowedMethods: ["GET", "HEAD", "PUT"],
              AllowedOrigins: [new URL(config.APP_URL).origin],
              ExposeHeaders: ["etag"],
              MaxAgeSeconds: 3600,
            },
          ],
        },
      }),
    );
    await s3().send(
      new PutBucketPolicyCommand({
        Bucket: config.S3_BUCKET,
        Policy: JSON.stringify({
          Version: "2012-10-17",
          Statement: [
            {
              Sid: "ReadPublishedPortfolioMedia",
              Effect: "Allow",
              Principal: "*",
              Action: ["s3:GetObject"],
              Resource: [`arn:aws:s3:::${config.S3_BUCKET}/public/*`],
            },
          ],
        }),
      }),
    );
  })().catch((error: unknown) => {
    ready = undefined;
    throw error;
  });
  return ready;
}

export async function presignMediaUpload(objectKey: string, mimeType: string) {
  await ensureMediaBucket();
  return getSignedUrl(
    browserS3(),
    new PutObjectCommand({
      Bucket: env().S3_BUCKET,
      Key: objectKey,
      ContentType: mimeType,
    }),
    { expiresIn: 10 * 60 },
  );
}

export async function inspectMediaObject(objectKey: string) {
  const bucket = env().S3_BUCKET;
  const [head, sample] = await Promise.all([
    s3().send(new HeadObjectCommand({ Bucket: bucket, Key: objectKey })),
    s3().send(new GetObjectCommand({ Bucket: bucket, Key: objectKey, Range: "bytes=0-8191" })),
  ]);
  return {
    byteSize: head.ContentLength ?? 0,
    contentType: head.ContentType ?? "",
    bytes: await sample.Body?.transformToByteArray(),
  };
}

export async function removeMediaObject(objectKey: string) {
  await s3().send(new DeleteObjectCommand({ Bucket: env().S3_BUCKET, Key: objectKey }));
}

export function publicMediaUrl(objectKey: string) {
  const relative = objectKey.startsWith("public/") ? objectKey.slice(7) : objectKey;
  return `${env().S3_PUBLIC_BASE_URL.replace(/\/$/, "")}/${relative}`;
}
