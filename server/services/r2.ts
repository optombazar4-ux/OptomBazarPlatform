import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

// Check for required environment variables only if they are being used
const hasR2Config = !!(
  process.env.CLOUDFLARE_R2_ACCESS_KEY_ID &&
  process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY &&
  process.env.CLOUDFLARE_R2_ENDPOINT &&
  process.env.CLOUDFLARE_R2_BUCKET_NAME
);

let r2Client: S3Client | null = null;

if (hasR2Config) {
  r2Client = new S3Client({
    region: "auto",
    endpoint: process.env.CLOUDFLARE_R2_ENDPOINT,
    credentials: {
      accessKeyId: process.env.CLOUDFLARE_R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY!,
    },
  });
}

export async function uploadToR2(
  key: string,
  body: Buffer,
  contentType: string
): Promise<{ key: string; etag?: string }> {
  if (!hasR2Config || !r2Client) {
    throw new Error("Cloudflare R2 is not configured. Please set the required environment variables.");
  }

  try {
    const command = new PutObjectCommand({
      Bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME!,
      Key: key,
      Body: body,
      ContentType: contentType,
    });

    const result = await r2Client.send(command);
    
    return {
      key,
      etag: result.ETag,
    };
  } catch (error) {
    console.error("Error uploading to R2:", error);
    throw new Error(`Failed to upload file to R2: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

export async function downloadFromR2(key: string): Promise<Buffer | null> {
  if (!hasR2Config || !r2Client) {
    throw new Error("Cloudflare R2 is not configured. Please set the required environment variables.");
  }

  try {
    const command = new GetObjectCommand({
      Bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME!,
      Key: key,
    });

    const result = await r2Client.send(command);
    
    if (!result.Body) {
      return null;
    }

    // Convert stream to buffer
    const chunks: Uint8Array[] = [];
    const reader = result.Body.transformToWebStream().getReader();
    
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
    
    return Buffer.concat(chunks);
  } catch (error) {
    console.error("Error downloading from R2:", error);
    return null;
  }
}

export async function deleteFromR2(key: string): Promise<boolean> {
  if (!hasR2Config || !r2Client) {
    throw new Error("Cloudflare R2 is not configured. Please set the required environment variables.");
  }

  try {
    const command = new DeleteObjectCommand({
      Bucket: process.env.CLOUDFLARE_R2_BUCKET_NAME!,
      Key: key,
    });

    await r2Client.send(command);
    return true;
  } catch (error) {
    console.error("Error deleting from R2:", error);
    return false;
  }
}

export async function getFileUrl(key: string): Promise<string> {
  // For public files, you can construct the URL directly
  // For private files, you'd need to generate a presigned URL
  return `${process.env.CLOUDFLARE_R2_ENDPOINT}/${process.env.CLOUDFLARE_R2_BUCKET_NAME}/${key}`;
}
