import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { ENV } from '../config/env';
import { UPLOAD_CONFIG } from '../constants';

const uploadDirectory = path.resolve(__dirname, '../../', ENV.UPLOAD_DIR);
if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDirectory);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (
  _req: any,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const isExtAllowed = UPLOAD_CONFIG.ALLOWED_EXTENSIONS.includes(ext);
  const isMimeAllowed = UPLOAD_CONFIG.ALLOWED_MIME_TYPES.includes(file.mimetype);

  if (isExtAllowed && isMimeAllowed) {
    cb(null, true);
  } else {
    cb(
      new Error(
        `Invalid file type (${ext}). Allowed formats: ${UPLOAD_CONFIG.ALLOWED_EXTENSIONS.join(', ')}`
      )
    );
  }
};

export const upload = multer({
  storage,
  limits: {
    fileSize: UPLOAD_CONFIG.MAX_FILE_SIZE_BYTES, // 5 MB
    files: 5, // max 5 files per ticket
  },
  fileFilter,
});
