import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { v2 as cloudinary } from 'cloudinary';

export interface AttachmentStorage {
  save(storageKey: string, mimeType: string, data: Buffer): Promise<void>;
  read(storageKey: string, mimeType: string): Promise<Buffer>;
}

export class LocalAttachmentStorage implements AttachmentStorage {
  constructor(private readonly uploadDir: string) {}

  async save(storageKey: string, _mimeType: string, data: Buffer) {
    await mkdir(this.uploadDir, { recursive: true });
    await writeFile(resolve(this.uploadDir, storageKey), data, { flag: 'wx' });
  }

  async read(storageKey: string) {
    return readFile(resolve(this.uploadDir, storageKey));
  }
}

export type CloudinaryCredentials = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
};

type CloudinaryResourceType = 'image' | 'video' | 'raw';
type CloudinaryStorageClient = {
  upload(publicId: string, resourceType: CloudinaryResourceType, data: Buffer): Promise<void>;
  privateDownloadUrl(
    publicId: string,
    format: string,
    resourceType: CloudinaryResourceType,
    expiresAt: number,
  ): string;
};

const CLOUDINARY_FOLDER = 'lohws/attachments';
const mimeFormats: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'application/pdf': 'pdf',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
};

export class CloudinaryAttachmentStorage implements AttachmentStorage {
  constructor(
    credentials: CloudinaryCredentials,
    private readonly client: CloudinaryStorageClient = createCloudinaryClient(credentials),
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  async save(storageKey: string, mimeType: string, data: Buffer) {
    const asset = describeCloudinaryAsset(storageKey, mimeType);
    await this.client.upload(asset.publicId, asset.resourceType, data);
  }

  async read(storageKey: string, mimeType: string) {
    const asset = describeCloudinaryAsset(storageKey, mimeType);
    const downloadUrl = this.client.privateDownloadUrl(
      asset.publicId,
      asset.format,
      asset.resourceType,
      Math.floor(Date.now() / 1000) + 60,
    );
    const response = await this.fetcher(downloadUrl, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) {
      throw new Error(`Cloudinary download failed with HTTP ${response.status}.`);
    }

    return Buffer.from(await response.arrayBuffer());
  }
}

function describeCloudinaryAsset(storageKey: string, mimeType: string) {
  const format = mimeFormats[mimeType];
  if (!format) throw new Error(`Unsupported attachment MIME type: ${mimeType}`);

  const resourceType: CloudinaryResourceType = mimeType.startsWith('image/')
    ? 'image'
    : mimeType.startsWith('video/')
      ? 'video'
      : 'raw';
  return {
    format,
    resourceType,
    publicId: `${CLOUDINARY_FOLDER}/${storageKey}${resourceType === 'raw' ? `.${format}` : ''}`,
  };
}

function createCloudinaryClient(credentials: CloudinaryCredentials): CloudinaryStorageClient {
  cloudinary.config({
    cloud_name: credentials.cloudName,
    api_key: credentials.apiKey,
    api_secret: credentials.apiSecret,
    secure: true,
  });

  return {
    upload(publicId, resourceType, data) {
      return new Promise<void>((resolveUpload, rejectUpload) => {
        const upload = cloudinary.uploader.upload_stream(
          {
            public_id: publicId,
            resource_type: resourceType,
            type: 'authenticated',
            overwrite: false,
            unique_filename: false,
            use_filename: false,
          },
          (error, result) => {
            if (error) {
              rejectUpload(error);
            } else if (!result) {
              rejectUpload(new Error('Cloudinary returned no upload result.'));
            } else {
              resolveUpload();
            }
          },
        );
        upload.once('error', rejectUpload);
        upload.end(data);
      });
    },
    privateDownloadUrl(publicId, format, resourceType, expiresAt) {
      return cloudinary.utils.private_download_url(publicId, format, {
        resource_type: resourceType,
        type: 'authenticated',
        expires_at: expiresAt,
      });
    },
  };
}
