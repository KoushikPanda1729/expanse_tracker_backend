import { Response } from 'express';
import { AuthRequest } from '../types';
import { asyncHandler } from '../middleware';
import path from 'path';
import fs from 'fs';

export const uploadReceipt = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No file uploaded'
    });
  }

  const relativePath = path.relative(process.cwd(), req.file.path).replace(/\\/g, '/');

  res.json({
    success: true,
    message: 'Receipt uploaded successfully',
    data: {
      filePath: relativePath,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      filename: req.file.filename
    }
  });
});

export const uploadAvatar = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No file uploaded'
    });
  }

  const relativePath = path.relative(process.cwd(), req.file.path).replace(/\\/g, '/');

  res.json({
    success: true,
    message: 'Avatar uploaded successfully',
    data: {
      filePath: relativePath,
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      filename: req.file.filename
    }
  });
});

export const deleteFile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params; // This is actually the filename or path
  const userId = req.user?.id;

  // Basic security check - ensure file path doesn't contain .. or other dangerous patterns
  if (id.includes('..') || id.includes('/') || id.includes('\\')) {
    return res.status(400).json({
      success: false,
      message: 'Invalid file identifier'
    });
  }

  // Check in both uploads/receipts and uploads/avatars folders
  const possiblePaths = [
    path.join(process.cwd(), 'uploads', 'receipts', id),
    path.join(process.cwd(), 'uploads', 'avatars', id),
    path.join(process.cwd(), 'uploads', id)
  ];

  let fileDeleted = false;
  let deletedPath = '';

  for (const filePath of possiblePaths) {
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
        fileDeleted = true;
        deletedPath = filePath;
        break;
      } catch (error) {
        console.error('Error deleting file:', error);
      }
    }
  }

  if (!fileDeleted) {
    return res.status(404).json({
      success: false,
      message: 'File not found'
    });
  }

  res.json({
    success: true,
    message: 'File deleted successfully',
    data: {
      deletedFile: id,
      path: deletedPath
    }
  });
});

export const getFileInfo = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  
  // Basic security check
  if (id.includes('..') || id.includes('/') || id.includes('\\')) {
    return res.status(400).json({
      success: false,
      message: 'Invalid file identifier'
    });
  }

  const possiblePaths = [
    path.join(process.cwd(), 'uploads', 'receipts', id),
    path.join(process.cwd(), 'uploads', 'avatars', id),
    path.join(process.cwd(), 'uploads', id)
  ];

  let fileInfo = null;
  let filePath = '';

  for (const fullPath of possiblePaths) {
    if (fs.existsSync(fullPath)) {
      const stats = fs.statSync(fullPath);
      fileInfo = {
        filename: id,
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
        path: path.relative(process.cwd(), fullPath).replace(/\\/g, '/')
      };
      filePath = fullPath;
      break;
    }
  }

  if (!fileInfo) {
    return res.status(404).json({
      success: false,
      message: 'File not found'
    });
  }

  res.json({
    success: true,
    data: fileInfo
  });
});

export const downloadFile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  
  // Basic security check
  if (id.includes('..') || id.includes('/') || id.includes('\\')) {
    return res.status(400).json({
      success: false,
      message: 'Invalid file identifier'
    });
  }

  const possiblePaths = [
    path.join(process.cwd(), 'uploads', 'receipts', id),
    path.join(process.cwd(), 'uploads', 'avatars', id),
    path.join(process.cwd(), 'uploads', id)
  ];

  let filePath = '';

  for (const fullPath of possiblePaths) {
    if (fs.existsSync(fullPath)) {
      filePath = fullPath;
      break;
    }
  }

  if (!filePath) {
    return res.status(404).json({
      success: false,
      message: 'File not found'
    });
  }

  // Set appropriate headers
  const filename = path.basename(filePath);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Type', 'application/octet-stream');

  // Stream the file
  const fileStream = fs.createReadStream(filePath);
  fileStream.pipe(res);

  fileStream.on('error', (error) => {
    console.error('Error streaming file:', error);
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        message: 'Error downloading file'
      });
    }
  });
});

export const getUploadStats = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;

  const uploadDirs = [
    path.join(process.cwd(), 'uploads', 'receipts'),
    path.join(process.cwd(), 'uploads', 'avatars')
  ];

  let totalFiles = 0;
  let totalSize = 0;
  const filesByType: { [key: string]: number } = {};

  for (const dir of uploadDirs) {
    if (fs.existsSync(dir)) {
      const files = fs.readdirSync(dir);
      
      for (const file of files) {
        const filePath = path.join(dir, file);
        const stats = fs.statSync(filePath);
        
        if (stats.isFile()) {
          totalFiles++;
          totalSize += stats.size;
          
          const ext = path.extname(file).toLowerCase();
          filesByType[ext] = (filesByType[ext] || 0) + 1;
        }
      }
    }
  }

  res.json({
    success: true,
    data: {
      totalFiles,
      totalSize,
      totalSizeMB: (totalSize / (1024 * 1024)).toFixed(2),
      filesByType,
      directories: {
        receipts: fs.existsSync(uploadDirs[0]) ? fs.readdirSync(uploadDirs[0]).length : 0,
        avatars: fs.existsSync(uploadDirs[1]) ? fs.readdirSync(uploadDirs[1]).length : 0
      }
    }
  });
});