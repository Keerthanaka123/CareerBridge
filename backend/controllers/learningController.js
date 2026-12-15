const fs = require('fs');
const path = require('path');
const Category = require('../models/Category');
const Module = require('../models/Module');
const Lesson = require('../models/Lesson');
const Resource = require('../models/Resource');
const Question = require('../models/Question');
const LearningProgress = require('../models/LearningProgress');
const StudentProfile = require('../models/StudentProfile');

function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/**
 * GET /api/learning/categories
 * Public list of active learning categories with module counts.
 */
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ order: 1, name: 1 }).lean();
    const moduleCounts = await Module.aggregate([
      { $match: { isPublished: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    const countMap = {};
    moduleCounts.forEach((m) => {
      countMap[String(m._id)] = m.count;
    });

    const data = categories.map((cat) => ({
      ...cat,
      moduleCount: countMap[String(cat._id)] || 0,
    }));

    res.status(200).json({ success: true, categories: data });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/learning/modules
 * Public/student list of published modules with optional category, difficulty, search filters.
 */
exports.getModules = async (req, res, next) => {
  try {
    const { category, difficulty, search } = req.query;
    const filter = { isPublished: true };

    if (category) {
      filter.category = category;
    }
    if (difficulty && ['Beginner', 'Intermediate', 'Advanced'].includes(difficulty)) {
      filter.difficulty = difficulty;
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { shortDescription: { $regex: search, $options: 'i' } },
      ];
    }

    const modules = await Module.find(filter)
      .populate('category', 'name slug icon')
      .sort({ createdAt: -1 })
      .lean();

    let progressMap = {};
    if (req.user) {
      const progressList = await LearningProgress.find({ user: req.user._id }).lean();
      progressList.forEach((p) => {
        progressMap[String(p.module)] = p;
      });
    }

    const lessonCounts = await Lesson.aggregate([
      { $group: { _id: '$module', count: { $sum: 1 } } },
    ]);
    const lessonCountMap = {};
    lessonCounts.forEach((l) => {
      lessonCountMap[String(l._id)] = l.count;
    });

    const data = modules.map((mod) => ({
      ...mod,
      lessonCount: lessonCountMap[String(mod._id)] || 0,
      userProgress: progressMap[String(mod._id)] || null,
    }));

    res.status(200).json({ success: true, modules: data });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/learning/modules/:id
 * Returns full module details, ordered lessons, downloadable PDF resources, and related MCQs (sanitized).
 */
exports.getModuleDetails = async (req, res, next) => {
  try {
    const mod = await Module.findById(req.params.id).populate('category', 'name slug').lean();
    if (!mod || (!mod.isPublished && req.user?.role !== 'admin')) {
      return res.status(404).json({ success: false, message: 'Learning module not found.' });
    }

    // Check premium access if module is premium
    let hasAccess = !mod.isPremium;
    if (mod.isPremium && req.user) {
      if (req.user.role === 'admin' || req.user.role === 'mentor') {
        hasAccess = true;
      } else {
        const sp = await StudentProfile.findOne({ user: req.user._id }).lean();
        if (
          sp?.premiumAccess?.hasPremiumPass ||
          sp?.premiumAccess?.unlockedModules?.some((id) => String(id) === String(mod._id))
        ) {
          hasAccess = true;
        }
      }
    }

    const lessons = await Lesson.find({ module: mod._id }).sort({ order: 1 }).lean();
    const resources = await Resource.find({ module: mod._id })
      .select('title description fileName fileSizeBytes downloadCount createdAt')
      .lean();

    // Related practice MCQs without exposing correctOptionIndex
    const relatedMcqs = await Question.find({ module: mod._id })
      .select('topic difficulty questionText options marks')
      .limit(5)
      .lean();

    let progress = null;
    if (req.user) {
      progress = await LearningProgress.findOne({ user: req.user._id, module: mod._id }).lean();
    }

    res.status(200).json({
      success: true,
      module: mod,
      hasAccess,
      lessons: hasAccess ? lessons : lessons.map((l) => ({ _id: l._id, title: l.title, order: l.order, estimatedMinutes: l.estimatedMinutes, locked: true })),
      resources: hasAccess ? resources : [],
      relatedMcqs: hasAccess ? relatedMcqs : [],
      progress,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/learning/modules/:moduleId/lessons/:lessonId/complete
 * Toggle or mark a lesson completed for the logged-in student.
 */
exports.toggleLessonCompletion = async (req, res, next) => {
  try {
    const { moduleId, lessonId } = req.params;
    const mod = await Module.findById(moduleId);
    if (!mod) {
      return res.status(404).json({ success: false, message: 'Module not found.' });
    }

    const totalLessons = await Lesson.countDocuments({ module: moduleId });
    let progress = await LearningProgress.findOne({ user: req.user._id, module: moduleId });

    if (!progress) {
      progress = new LearningProgress({
        user: req.user._id,
        module: moduleId,
        completedLessons: [],
      });
    }

    const idx = progress.completedLessons.findIndex((id) => String(id) === String(lessonId));
    if (idx === -1) {
      progress.completedLessons.push(lessonId);
    } else if (req.body.action === 'uncomplete') {
      progress.completedLessons.splice(idx, 1);
    }

    progress.lastAccessedLesson = lessonId;
    progress.progressPercent =
      totalLessons > 0 ? Math.min(100, Math.round((progress.completedLessons.length / totalLessons) * 100)) : 100;
    const wasCompleted = progress.isCompleted;
    progress.isCompleted = totalLessons > 0 && progress.completedLessons.length >= totalLessons;
    if (progress.isCompleted && !progress.completedAt) {
      progress.completedAt = new Date();
    }

    await progress.save();

    // Award student badge & points upon first module completion
    if (progress.isCompleted && !wasCompleted && req.user.role === 'student') {
      const completedCount = await LearningProgress.countDocuments({
        user: req.user._id,
        isCompleted: true,
      });
      const updateOps = { $inc: { points: 50 } };
      if (completedCount === 1) {
        updateOps.$push = {
          badges: {
            name: 'First Module Mastered',
            description: 'Completed your first Learning Academy module.',
          },
        };
      }
      await StudentProfile.findOneAndUpdate({ user: req.user._id }, updateOps);
    }

    res.status(200).json({
      success: true,
      message: 'Learning progress updated.',
      progress,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/learning/resources/:resourceId/download
 * Streams the actual PDF file securely and logs the student's download history.
 */
exports.downloadResource = async (req, res, next) => {
  try {
    const resource = await Resource.findById(req.params.resourceId).populate('module', 'isPremium');
    if (!resource) {
      return res.status(404).json({ success: false, message: 'PDF resource not found.' });
    }

    // Check premium module access if applicable
    if (resource.module?.isPremium && req.user.role === 'student') {
      const sp = await StudentProfile.findOne({ user: req.user._id });
      const unlocked =
        sp?.premiumAccess?.hasPremiumPass ||
        sp?.premiumAccess?.unlockedModules?.some((id) => String(id) === String(resource.module._id));
      if (!unlocked) {
        return res.status(403).json({
          success: false,
          message: 'Please unlock this premium module before downloading its PDF notes.',
        });
      }
    }

    const absolutePath = path.resolve(resource.filePath);
    if (!fs.existsSync(absolutePath)) {
      return res.status(404).json({
        success: false,
        message: 'PDF file is missing on server storage. Please contact an administrator.',
      });
    }

    resource.downloadCount += 1;
    await resource.save();

    if (req.user.role === 'student') {
      await StudentProfile.findOneAndUpdate(
        { user: req.user._id },
        {
          $push: {
            downloadedResources: {
              resource: resource._id,
              downloadedAt: new Date(),
            },
          },
        }
      );
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${resource.fileName}"`);
    return res.sendFile(absolutePath);
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/learning/resources/upload (Admin)
 */
exports.uploadPdfResource = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach a valid PDF file.' });
    }
    const { moduleId, title, description } = req.body;
    const mod = await Module.findById(moduleId);
    if (!mod) {
      fs.unlinkSync(req.file.path);
      return res.status(404).json({ success: false, message: 'Target learning module not found.' });
    }

    const resource = await Resource.create({
      module: mod._id,
      title: title || req.file.originalname.replace(/\.pdf$/i, ''),
      description: description || '',
      fileName: req.file.originalname,
      storedFileName: req.file.filename,
      filePath: req.file.path,
      mimeType: req.file.mimetype,
      fileSizeBytes: req.file.size,
      uploadedBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'PDF resource uploaded and linked to module.',
      resource,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/learning/resources (Admin or authenticated listing)
 */
exports.getAllResources = async (req, res, next) => {
  try {
    const resources = await Resource.find()
      .populate('module', 'title')
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({ success: true, resources });
  } catch (error) {
    next(error);
  }
};

exports.slugify = slugify;
