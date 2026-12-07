const path = require('path');
const fs = require('fs');
const Category = require('../models/Category');
const Module = require('../models/Module');
const Lesson = require('../models/Lesson');
const Resource = require('../models/Resource');
const LearningProgress = require('../models/LearningProgress');
const StudentProfile = require('../models/StudentProfile');

const slugify = (str) =>
  String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

exports.getCategories = async (_req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ order: 1, name: 1 });
    return res.status(200).json({ success: true, categories });
  } catch (error) {
    return next(error);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { name, description, icon, order } = req.body;
    const category = await Category.create({
      name,
      slug: slugify(name),
      description,
      icon: icon || 'BookOpen',
      order: order || 0,
    });
    return res.status(201).json({ success: true, category });
  } catch (error) {
    return next(error);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (updates.name) updates.slug = slugify(updates.name);
    const category = await Category.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!category) return res.status(404).json({ success: false, message: 'Category not found.' });
    return res.status(200).json({ success: true, category });
  } catch (error) {
    return next(error);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) return res.status(404).json({ success: false, message: 'Category not found.' });
    return res.status(200).json({ success: true, message: 'Category deleted.' });
  } catch (error) {
    return next(error);
  }
};

exports.getModules = async (req, res, next) => {
  try {
    const { category, difficulty, search, includeUnpublished } = req.query;
    const filter = {};

    if (includeUnpublished !== 'true' || req.user?.role !== 'admin') {
      filter.isPublished = true;
    }
    if (category) filter.category = category;
    if (difficulty) filter.difficulty = difficulty;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { shortDescription: { $regex: search, $options: 'i' } },
      ];
    }

    const modules = await Module.find(filter)
      .populate('category', 'name slug icon')
      .sort({ createdAt: -1 });

    // Attach lesson counts and student progress if logged in
    const moduleIds = modules.map((m) => m._id);
    const lessons = await Lesson.aggregate([
      { $match: { module: { $in: moduleIds } } },
      { $group: { _id: '$module', count: { $sum: 1 } } },
    ]);
    const lessonCountMap = Object.fromEntries(lessons.map((l) => [l._id.toString(), l.count]));

    let progressMap = {};
    if (req.user && req.user.role === 'student') {
      const progresses = await LearningProgress.find({
        student: req.user._id,
        module: { $in: moduleIds },
      });
      progressMap = Object.fromEntries(progresses.map((p) => [p.module.toString(), p]));
    }

    const enriched = modules.map((mod) => ({
      ...mod.toObject(),
      lessonCount: lessonCountMap[mod._id.toString()] || 0,
      progress: progressMap[mod._id.toString()] || null,
    }));

    return res.status(200).json({ success: true, modules: enriched });
  } catch (error) {
    return next(error);
  }
};

exports.getModuleDetails = async (req, res, next) => {
  try {
    const mod = await Module.findById(req.params.id).populate('category', 'name slug icon');
    if (!mod) {
      return res.status(404).json({ success: false, message: 'Learning module not found.' });
    }
    if (!mod.isPublished && req.user?.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'This module is not currently published.' });
    }

    let hasAccess = !mod.isPremium || req.user?.role === 'admin';
    if (mod.isPremium && req.user?.role === 'student') {
      const profile = await StudentProfile.findOne({ user: req.user._id });
      if (profile && profile.unlockedPremiumModules.some((id) => id.toString() === mod._id.toString())) {
        hasAccess = true;
      }
    }

    const resources = await Resource.find({ module: mod._id }).sort({ createdAt: -1 });
    let lessons = [];
    let progress = null;

    if (hasAccess) {
      lessons = await Lesson.find({ module: mod._id }).sort({ order: 1, createdAt: 1 });
      if (req.user?.role === 'student') {
        progress = await LearningProgress.findOne({ student: req.user._id, module: mod._id });
      }
    }

    return res.status(200).json({
      success: true,
      module: mod,
      hasAccess,
      lessons,
      resources,
      progress,
    });
  } catch (error) {
    return next(error);
  }
};

exports.createModule = async (req, res, next) => {
  try {
    const {
      category,
      title,
      shortDescription,
      learningObjectives,
      difficulty,
      estimatedDuration,
      isPremium,
      price,
      isPublished,
    } = req.body;

    const mod = await Module.create({
      category,
      title,
      slug: `${slugify(title)}-${Date.now().toString().slice(-4)}`,
      shortDescription,
      learningObjectives: Array.isArray(learningObjectives) ? learningObjectives : [],
      difficulty: difficulty || 'Beginner',
      estimatedDuration: estimatedDuration || '45 mins',
      isPremium: Boolean(isPremium),
      price: isPremium ? Number(price || 0) : 0,
      isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
      thumbnailUrl: req.file ? `/uploads/modules/${req.file.filename}` : req.body.thumbnailUrl || '',
      createdBy: req.user._id,
    });

    return res.status(201).json({ success: true, module: mod });
  } catch (error) {
    return next(error);
  }
};

exports.updateModule = async (req, res, next) => {
  try {
    const updates = { ...req.body };
    if (req.file) {
      updates.thumbnailUrl = `/uploads/modules/${req.file.filename}`;
    }
    const mod = await Module.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!mod) return res.status(404).json({ success: false, message: 'Module not found.' });
    return res.status(200).json({ success: true, module: mod });
  } catch (error) {
    return next(error);
  }
};

exports.deleteModule = async (req, res, next) => {
  try {
    const mod = await Module.findByIdAndDelete(req.params.id);
    if (!mod) return res.status(404).json({ success: false, message: 'Module not found.' });
    await Lesson.deleteMany({ module: mod._id });
    return res.status(200).json({ success: true, message: 'Module and its lessons deleted.' });
  } catch (error) {
    return next(error);
  }
};

exports.addLesson = async (req, res, next) => {
  try {
    const mod = await Module.findById(req.params.moduleId);
    if (!mod) return res.status(404).json({ success: false, message: 'Module not found.' });

    const existingCount = await Lesson.countDocuments({ module: mod._id });
    const lesson = await Lesson.create({
      module: mod._id,
      title: req.body.title,
      order: req.body.order || existingCount + 1,
      explanation: req.body.explanation,
      examples: req.body.examples || [],
      formulas: req.body.formulas || [],
      importantPoints: req.body.importantPoints || [],
      summary: req.body.summary || '',
      practiceQuestions: req.body.practiceQuestions || [],
      images: req.body.images || [],
    });

    return res.status(201).json({ success: true, lesson });
  } catch (error) {
    return next(error);
  }
};

exports.updateLesson = async (req, res, next) => {
  try {
    const lesson = await Lesson.findByIdAndUpdate(req.params.lessonId, req.body, {
      new: true,
      runValidators: true,
    });
    if (!lesson) return res.status(404).json({ success: false, message: 'Lesson not found.' });
    return res.status(200).json({ success: true, lesson });
  } catch (error) {
    return next(error);
  }
};

exports.deleteLesson = async (req, res, next) => {
  try {
    const lesson = await Lesson.findByIdAndDelete(req.params.lessonId);
    if (!lesson) return res.status(404).json({ success: false, message: 'Lesson not found.' });
    return res.status(200).json({ success: true, message: 'Lesson deleted.' });
  } catch (error) {
    return next(error);
  }
};

exports.markLessonComplete = async (req, res, next) => {
  try {
    const { moduleId, lessonId } = req.params;
    const totalLessons = await Lesson.countDocuments({ module: moduleId });
    if (totalLessons === 0) {
      return res.status(404).json({ success: false, message: 'No lessons found in this module.' });
    }

    let progress = await LearningProgress.findOne({ student: req.user._id, module: moduleId });
    if (!progress) {
      progress = new LearningProgress({
        student: req.user._id,
        module: moduleId,
        completedLessons: [],
        totalLessons,
      });
    }

    const alreadyCompleted = progress.completedLessons.some((id) => id.toString() === lessonId);
    if (!alreadyCompleted) {
      progress.completedLessons.push(lessonId);
    }

    progress.totalLessons = totalLessons;
    progress.completionPercentage = Math.min(
      100,
      Math.round((progress.completedLessons.length / totalLessons) * 100)
    );
    progress.isCompleted = progress.completionPercentage === 100;
    if (progress.isCompleted && !progress.completedAt) {
      progress.completedAt = new Date();
      // Award First Module badge if student completed their first module
      const profile = await StudentProfile.findOne({ user: req.user._id });
      if (profile && !profile.badges.some((b) => b.name === 'Module Finisher')) {
        profile.badges.push({
          name: 'Module Finisher',
          description: 'Completed your first Learning Academy module!',
        });
        await profile.save();
      }
    }
    progress.lastAccessedAt = new Date();
    await progress.save();

    return res.status(200).json({
      success: true,
      message: 'Lesson marked as completed.',
      progress,
    });
  } catch (error) {
    return next(error);
  }
};

exports.uploadResourcePdf = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach a valid PDF file.' });
    }
    const { moduleId, title, description } = req.body;
    const mod = await Module.findById(moduleId);
    if (!mod) {
      fs.unlink(req.file.path, () => {});
      return res.status(404).json({ success: false, message: 'Target learning module not found.' });
    }

    const resource = await Resource.create({
      module: moduleId,
      title: title || req.file.originalname,
      description: description || '',
      fileName: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      uploadedBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: 'PDF resource uploaded successfully.',
      resource,
    });
  } catch (error) {
    return next(error);
  }
};

exports.getResources = async (req, res, next) => {
  try {
    const filter = req.query.moduleId ? { module: req.query.moduleId } : {};
    const resources = await Resource.find(filter)
      .populate('module', 'title isPremium')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, resources });
  } catch (error) {
    return next(error);
  }
};

exports.deleteResource = async (req, res, next) => {
  try {
    const resource = await Resource.findByIdAndDelete(req.params.id);
    if (!resource) return res.status(404).json({ success: false, message: 'Resource not found.' });
    const filePath = path.join(__dirname, '..', 'uploads', 'pdfs', resource.fileName);
    if (fs.existsSync(filePath)) {
      fs.unlink(filePath, () => {});
    }
    return res.status(200).json({ success: true, message: 'PDF resource deleted.' });
  } catch (error) {
    return next(error);
  }
};

exports.downloadResourcePdf = async (req, res, next) => {
  try {
    const resource = await Resource.findById(req.params.id).populate('module');
    if (!resource) {
      return res.status(404).json({ success: false, message: 'PDF resource not found.' });
    }

    if (resource.module?.isPremium && req.user.role === 'student') {
      const profile = await StudentProfile.findOne({ user: req.user._id });
      const unlocked = profile?.unlockedPremiumModules.some(
        (id) => id.toString() === resource.module._id.toString()
      );
      if (!unlocked) {
        return res.status(403).json({
          success: false,
          message: 'Please unlock this premium module to download its PDF notes.',
        });
      }
    }

    const filePath = path.join(__dirname, '..', 'uploads', 'pdfs', path.basename(resource.fileName));
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: 'PDF file is missing on the server.',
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

    return res.download(filePath, resource.originalName);
  } catch (error) {
    return next(error);
  }
};

exports.getMyDownloads = async (req, res, next) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user._id }).populate({
      path: 'downloadedResources.resource',
      populate: { path: 'module', select: 'title' },
    });

    const downloads = (profile?.downloadedResources || [])
      .filter((d) => d.resource)
      .sort((a, b) => new Date(b.downloadedAt) - new Date(a.downloadedAt));

    return res.status(200).json({ success: true, downloads });
  } catch (error) {
    return next(error);
  }
};
