const express = require('express');
const academyController = require('../controllers/academyController');
const { protect, authorize, optionalAuth } = require('../middleware/authMiddleware');
const { uploadPdf, uploadModuleImage } = require('../middleware/uploadMiddleware');

const router = express.Router();

// Categories
router.get('/categories', academyController.getCategories);
router.post('/categories', protect, authorize('admin'), academyController.createCategory);
router.put('/categories/:id', protect, authorize('admin'), academyController.updateCategory);
router.delete('/categories/:id', protect, authorize('admin'), academyController.deleteCategory);

// Modules
router.get('/modules', optionalAuth, academyController.getModules);
router.get('/modules/:id', optionalAuth, academyController.getModuleDetails);
router.post(
  '/modules',
  protect,
  authorize('admin'),
  uploadModuleImage.single('thumbnail'),
  academyController.createModule
);
router.put(
  '/modules/:id',
  protect,
  authorize('admin'),
  uploadModuleImage.single('thumbnail'),
  academyController.updateModule
);
router.delete('/modules/:id', protect, authorize('admin'), academyController.deleteModule);

// Lessons & Progress
router.post('/modules/:moduleId/lessons', protect, authorize('admin'), academyController.addLesson);
router.put('/lessons/:lessonId', protect, authorize('admin'), academyController.updateLesson);
router.delete('/lessons/:lessonId', protect, authorize('admin'), academyController.deleteLesson);
router.post(
  '/modules/:moduleId/lessons/:lessonId/complete',
  protect,
  authorize('student'),
  academyController.markLessonComplete
);

// PDF Resources
router.get('/resources', protect, academyController.getResources);
router.post(
  '/resources/upload',
  protect,
  authorize('admin'),
  uploadPdf.single('pdf'),
  academyController.uploadResourcePdf
);
router.delete('/resources/:id', protect, authorize('admin'), academyController.deleteResource);
router.get('/resources/:id/download', protect, academyController.downloadResourcePdf);
router.get('/my-downloads', protect, authorize('student'), academyController.getMyDownloads);

module.exports = router;
