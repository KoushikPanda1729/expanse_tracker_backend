import { v2 as cloudinary } from 'cloudinary';
import { UploadApiResponse, UploadApiErrorResponse } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export interface CloudinaryUploadResult {
  public_id: string;
  secure_url: string;
  resource_type: string;
  format: string;
  bytes: number;
  width?: number;
  height?: number;
}

export const uploadToCloudinary = async (
  buffer: Buffer,
  options: {
    folder?: string;
    resource_type?: 'image' | 'video' | 'raw' | 'auto';
    public_id?: string;
    allowed_formats?: string[];
  } = {}
): Promise<CloudinaryUploadResult> => {
  return new Promise((resolve, reject) => {
    const {
      folder = process.env.CLOUDINARY_FOLDER || 'uploads',
      resource_type = 'auto',
      public_id,
      allowed_formats,
    } = options;

    const uploadOptions: any = {
      folder,
      resource_type,
      use_filename: true,
      unique_filename: !public_id,
    };

    if (public_id) {
      uploadOptions.public_id = public_id;
    }

    if (allowed_formats && allowed_formats.length > 0) {
      uploadOptions.allowed_formats = allowed_formats;
    }

    cloudinary.uploader.upload_stream(
      uploadOptions,
      (error: UploadApiErrorResponse | undefined, result: UploadApiResponse | undefined) => {
        if (error) {
          reject(new Error(`Cloudinary upload failed: ${error.message}`));
        } else if (result) {
          resolve({
            public_id: result.public_id,
            secure_url: result.secure_url,
            resource_type: result.resource_type,
            format: result.format,
            bytes: result.bytes,
            width: result.width,
            height: result.height,
          });
        } else {
          reject(new Error('Cloudinary upload failed: Unknown error'));
        }
      }
    ).end(buffer);
  });
};

export const deleteFromCloudinary = async (publicId: string): Promise<void> => {
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    throw new Error(`Failed to delete file from Cloudinary: ${error}`);
  }
};

export const getCloudinaryUrl = (publicId: string, transformations?: any): string => {
  return cloudinary.url(publicId, transformations);
};

export const isValidImageFormat = (mimetype: string): boolean => {
  const validImageTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/svg+xml',
  ];
  return validImageTypes.includes(mimetype);
};

export const isValidDocumentFormat = (mimetype: string): boolean => {
  const validDocumentTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/csv',
  ];
  return validDocumentTypes.includes(mimetype);
};

export const validateFileType = (mimetype: string): 'image' | 'document' | 'invalid' => {
  if (isValidImageFormat(mimetype)) {
    return 'image';
  }
  if (isValidDocumentFormat(mimetype)) {
    return 'document';
  }
  return 'invalid';
};