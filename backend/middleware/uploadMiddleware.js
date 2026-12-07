const path = require('path');
const fs = require('fs');
const multer = require('multer');

const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const createStorage = (subFolder) =>
  multer.diskStorage({
    destination: (_req, _file, cb) => {
      const target = path.join(__dirname, '..', 'uploads', subFolder);
      ensureDir(target);
      cb(null, target);
    },
    filename: (_req, file, cb) => {
      const safeExt = path.extname(file.originalname).toLowerCase();
      const base = path
        .basename(file.originalname, safeExt)
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 40);
      cb(null, `${Date.now()}-${base}${safeExt}`);
    },
  });

const pdfFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (file.mimetype === 'application/pdf' && ext === '.pdf') {
    return cb(null, true);
  }
  return cb(new Error('Only valid PDF (.pdf) files are allowed.'), false);
};

const imageFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
  const allowedExts = ['.jpg', '.jpeg', '.png', '.webp'];
  if (allowedMimes.includes(file.mimetype) && allowedExts.includes(ext)) {
    return cb(null, true);
  }
  return cb(new Error('Only JPG, PNG, and WEBP image files are allowed.'), false);
};

const uploadPdf = multer({
  storage: createStorage('pdfs'),
  fileFilter: pdfFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
});

const uploadAvatar = multer({
  storage: createStorage('avatars'),
  fileFilter: imageFilter,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB max
});

const uploadModuleImage = multer({
  storage: createStorage('modules'),
  fileFilter: imageFilter,
  limits: { fileSize: 4 * 1024 * 1024 }, // 4 MB max
});

module.exports = { uploadPdf, uploadAvatar, uploadModuleImage };
