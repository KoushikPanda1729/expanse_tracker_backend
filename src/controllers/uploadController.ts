import { Response } from 'express';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middleware';
import { uploadToCloudinary, deleteFromCloudinary, validateFileType } from '../utils/cloudinary';

export const uploadReceipt = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No file uploaded'
    });
  }

  try {
    const fileType = validateFileType(req.file.mimetype);
    
    const result = await uploadToCloudinary(req.file.buffer, {
      folder: `${process.env.CLOUDINARY_FOLDER}/receipts`,
      resource_type: fileType === 'image' ? 'image' : 'raw',
    });

    res.json({
      success: true,
      message: 'Receipt uploaded successfully',
      data: {
        public_id: result.public_id,
        secure_url: result.secure_url,
        resource_type: result.resource_type,
        format: result.format,
        bytes: result.bytes,
        width: result.width,
        height: result.height,
        file_type: fileType,
        originalName: req.file.originalname,
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to upload receipt',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export const uploadAvatar = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No file uploaded'
    });
  }

  try {
    const result = await uploadToCloudinary(req.file.buffer, {
      folder: `${process.env.CLOUDINARY_FOLDER}/avatars`,
      resource_type: 'image',
      allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
    });

    res.json({
      success: true,
      message: 'Avatar uploaded successfully',
      data: {
        public_id: result.public_id,
        secure_url: result.secure_url,
        resource_type: result.resource_type,
        format: result.format,
        bytes: result.bytes,
        width: result.width,
        height: result.height,
        file_type: 'image',
        originalName: req.file.originalname,
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to upload avatar',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export const uploadSingleFile = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No file provided',
    });
  }

  try {
    const fileType = validateFileType(req.file.mimetype);
    const folder = fileType === 'image' ? 'images' : 'documents';

    const result = await uploadToCloudinary(req.file.buffer, {
      folder: `${process.env.CLOUDINARY_FOLDER}/${folder}`,
      resource_type: fileType === 'image' ? 'image' : 'raw',
    });

    res.status(200).json({
      success: true,
      message: 'File uploaded successfully',
      data: {
        public_id: result.public_id,
        secure_url: result.secure_url,
        resource_type: result.resource_type,
        format: result.format,
        bytes: result.bytes,
        width: result.width,
        height: result.height,
        file_type: fileType,
        original_name: req.file.originalname,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to upload file',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export const uploadMultipleFiles = asyncHandler(async (req: AuthRequest, res: Response) => {
  const files = req.files as Express.Multer.File[];
  
  if (!files || files.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No files provided',
    });
  }

  try {
    const uploadPromises = files.map(async (file) => {
      const fileType = validateFileType(file.mimetype);
      const folder = fileType === 'image' ? 'images' : 'documents';

      const result = await uploadToCloudinary(file.buffer, {
        folder: `${process.env.CLOUDINARY_FOLDER}/${folder}`,
        resource_type: fileType === 'image' ? 'image' : 'raw',
      });

      return {
        public_id: result.public_id,
        secure_url: result.secure_url,
        resource_type: result.resource_type,
        format: result.format,
        bytes: result.bytes,
        width: result.width,
        height: result.height,
        file_type: fileType,
        original_name: file.originalname,
      };
    });

    const uploadResults = await Promise.all(uploadPromises);

    res.status(200).json({
      success: true,
      message: `${uploadResults.length} files uploaded successfully`,
      data: uploadResults,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to upload files',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export const uploadMixedFiles = asyncHandler(async (req: AuthRequest, res: Response) => {
  const files = req.files as { [fieldname: string]: Express.Multer.File[] };
  
  if (!files || Object.keys(files).length === 0) {
    return res.status(400).json({
      success: false,
      message: 'No files provided',
    });
  }

  try {
    const uploadResults: { [key: string]: any[] } = {};

    for (const [fieldName, fileArray] of Object.entries(files)) {
      const fieldResults = await Promise.all(
        fileArray.map(async (file) => {
          const fileType = validateFileType(file.mimetype);
          const folder = fileType === 'image' ? 'images' : 'documents';

          const result = await uploadToCloudinary(file.buffer, {
            folder: `${process.env.CLOUDINARY_FOLDER}/${folder}`,
            resource_type: fileType === 'image' ? 'image' : 'raw',
          });

          return {
            public_id: result.public_id,
            secure_url: result.secure_url,
            resource_type: result.resource_type,
            format: result.format,
            bytes: result.bytes,
            width: result.width,
            height: result.height,
            file_type: fileType,
            original_name: file.originalname,
          };
        })
      );

      uploadResults[fieldName] = fieldResults;
    }

    res.status(200).json({
      success: true,
      message: 'Files uploaded successfully',
      data: uploadResults,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to upload files',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export const deleteFile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { public_id } = req.params;

  if (!public_id) {
    return res.status(400).json({
      success: false,
      message: 'Public ID is required',
    });
  }

  try {
    await deleteFromCloudinary(public_id);

    res.status(200).json({
      success: true,
      message: 'File deleted successfully',
      data: {
        deleted_public_id: public_id,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete file',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export const getUploadStats = asyncHandler(async (req: AuthRequest, res: Response) => {
  res.json({
    success: true,
    message: 'Upload stats are now managed by Cloudinary',
    data: {
      note: 'Files are stored in Cloudinary. Check your Cloudinary dashboard for detailed statistics.',
      cloudinary_folder: process.env.CLOUDINARY_FOLDER,
      supported_file_types: {
        images: ['jpeg', 'jpg', 'png', 'gif', 'webp', 'svg'],
        documents: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'txt', 'csv']
      },
      max_file_size: `${parseInt(process.env.MAX_FILE_SIZE || '5242880') / (1024 * 1024)}MB`
    }
  });
});