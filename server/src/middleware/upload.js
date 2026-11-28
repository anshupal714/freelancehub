import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import { v2 as cloudinary } from 'cloudinary';
import { ApiError } from '../utils/helpers.js';

const BLOCKED = ['.exe', '.bat', '.cmd', '.msi', '.com', '.scr', '.sh', '.ps1', '.vbs'];
const UPLOAD_DIR = path.resolve('uploads');

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 5 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(BLOCKED.includes(ext) ? new ApiError(400, `File type ${ext} is not allowed`) : null, !BLOCKED.includes(ext));
  },
});

const useCloudinary = () => !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

const uploadToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: 'freelancehub', resource_type: 'auto' }, (err, result) => (err ? reject(err) : resolve(result)))
      .end(buffer);
  });

/** After multer: persists req.files to Cloudinary (or local disk) and sets req.uploaded. */
export const storeFiles = async (req, res, next) => {
  try {
    req.uploaded = [];
    if (!req.files?.length) return next();
    if (useCloudinary()) {
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
      });
    } else {
      await fs.mkdir(UPLOAD_DIR, { recursive: true });
    }
    for (const f of req.files) {
      let url;
      if (useCloudinary()) {
        url = (await uploadToCloudinary(f.buffer)).secure_url;
      } else {
        const name = `${crypto.randomBytes(12).toString('hex')}${path.extname(f.originalname).toLowerCase()}`;
        await fs.writeFile(path.join(UPLOAD_DIR, name), f.buffer);
        url = `${process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`}/uploads/${name}`;
      }
      req.uploaded.push({ url, name: f.originalname, size: f.size, mimetype: f.mimetype });
    }
    next();
  } catch (e) {
    next(e);
  }
};
