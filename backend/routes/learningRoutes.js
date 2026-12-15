const express = require('express');
const router = express.Router();
const learningController = require('../controllers/learningController');
const { protect, optionalAuth, authorize } = require('../middleware/authMiddleware');
const { uploadPdf } = require('../middleware/uploadMiddleware');

router.get('/categories', learningController.getCategories);
router.get('/modules', optionalAuth, learningController.getModules);
router.get('/modules/:id', optionalAuth, learningController.getModuleDetails);
router.post(
  '/modules/:moduleId/lessons/:lessonId/complete',
  protect,
  learningController.toggleLessonCompletion
);

router.get('/resources', protect, learningController.getAllResources);
router.get('/resources/:resourceId/download', protect, learningController.downloadResource);
router.post(
  '/resources/upload',
  protect,
  authorize('admin'),
  uploadPdf.single('pdf'),
  learningController.uploadPdfResource
);

module.exports = router;
