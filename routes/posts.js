// routes/posts.js
const express = require("express");
const mongoose = require("mongoose");
const Post = require("../models/Post");
const Comment = require("../models/Comment");
const Category = require("../models/Category");
const buildCommentTree = require("../utils/buildCommentTree");

const router = express.Router();

// GET /api/posts?status=published&author=...&category=...&page=1&limit=10&sort=-createdAt
router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || "10", 10), 1), 100);
    const sort = req.query.sort || "-createdAt";

    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.author && mongoose.isValidObjectId(req.query.author)) filter.author = req.query.author;
    if (req.query.category && mongoose.isValidObjectId(req.query.category)) filter.category = req.query.category;

    const [items, total] = await Promise.all([
      Post.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
      Post.countDocuments(filter),
    ]);

    return res.json({ page, limit, total, totalPages: Math.ceil(total / limit), items });
  } catch (e) {
    return next(e);
  }
});


// GET /api/posts/search?q=...&page=1&limit=10
router.get("/search", async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim();
    if (!q) return res.json({ items: [], total: 0 });

    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || "10", 10), 1), 100);

    const filter = {
      $or: [
        { title: { $regex: q, $options: "i" } },
        { content: { $regex: q, $options: "i" } },
        { tags: { $in: [new RegExp(q, "i")] } },
      ],
    };

    const [items, total] = await Promise.all([
      Post.find(filter).skip((page - 1) * limit).limit(limit),
      Post.countDocuments(filter),
    ]);

    return res.json({ page, limit, total, totalPages: Math.ceil(total / limit), items });
  } catch (e) {
    return next(e);
  }
});

// GET /api/posts/trending
router.get("/trending", async (req, res, next) => {
  try {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const items = await Post.aggregate([
      { $match: { status: "published", createdAt: { $gte: since } } },
      { $addFields: { likesCount: { $size: "$likes" } } },
      {
        $addFields: {
          score: { $add: [{ $multiply: ["$viewCount", 0.3] }, { $multiply: ["$likesCount", 0.7] }] },
        },
      },
      { $sort: { score: -1 } },
      { $limit: 10 },
      { $project: { title: 1, author: 1, category: 1, viewCount: 1, likesCount: 1, score: 1, createdAt: 1 } },
    ]);

    return res.json(items);
  } catch (e) {
    return next(e);
  }
});

// IMPORTANT: /:id/comments avant /:id
router.get("/:id/comments", async (req, res, next) => {
  try {
    const postId = req.params.id;
    if (!mongoose.isValidObjectId(postId)) return res.status(400).json({ error: "ID invalide" });

    const comments = await Comment.find({ post: postId })
      .populate("author", "username avatar")
      .sort("createdAt")
      .lean();

    return res.json(buildCommentTree(comments));
  } catch (e) {
    return next(e);
  }
});

router.post("/:id/comments", async (req, res, next) => {
  try {
    const postId = req.params.id;
    if (!mongoose.isValidObjectId(postId)) return res.status(400).json({ error: "ID invalide" });

    const created = await Comment.create({
      content: req.body.content,
      author: req.body.author,
      post: postId,
      parentComment: req.body.parentComment,
    });

    return res.status(201).json(created);
  } catch (e) {
    return next(e);
  }
});

// GET /api/posts/:id (incrémente viewCount)
router.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "ID invalide" });

    const post = await Post.findByIdAndUpdate(req.params.id, { $inc: { viewCount: 1 } }, { new: true });
    if (!post) return res.status(404).json({ error: "Post introuvable" });

    return res.json(post);
  } catch (e) {
    return next(e);
  }
});

// POST /api/posts
router.post("/", async (req, res, next) => {
  try {
    const created = await Post.create(req.body);
    return res.status(201).json(created);
  } catch (e) {
    return next(e);
  }
});

// PUT /api/posts/:id
router.put("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "ID invalide" });

    const updated = await Post.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ error: "Post introuvable" });

    return res.json(updated);
  } catch (e) {
    return next(e);
  }
});

// PATCH /api/posts/:id/publish
router.patch("/:id/publish", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "ID invalide" });

    const updated = await Post.findByIdAndUpdate(
      req.params.id,
      { $set: { status: "published", publishedAt: new Date() } },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: "Post introuvable" });

    return res.json(updated);
  } catch (e) {
    return next(e);
  }
});

// PATCH /api/posts/:id/like
router.patch("/:id/like", async (req, res, next) => {
  try {
    const postId = req.params.id;
    const { userId } = req.body;

    if (!mongoose.isValidObjectId(postId) || !mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ error: "ID invalide" });
    }

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: "Post introuvable" });

    const exists = post.likes.some((id) => String(id) === String(userId));
    if (exists) post.likes.pull(userId);
    else post.likes.addToSet(userId);

    await post.save();

    return res.json({ postId, liked: !exists, likesCount: post.likes.length });
  } catch (e) {
    return next(e);
  }
});

// DELETE /api/posts/:id
router.delete("/:id", async (req, res, next) => {
  const postId = req.params.id;
  try {
    if (!mongoose.isValidObjectId(postId)) return res.status(400).json({ error: "ID invalide" });

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ error: "Post introuvable" });

    const session = await mongoose.startSession();
    try {
      session.startTransaction();

      await Comment.deleteMany({ post: postId }).session(session);
      await Post.deleteOne({ _id: postId }).session(session);

      if (post.category) {
        await Category.updateOne({ _id: post.category }, { $inc: { postCount: -1 } }).session(session);
      }

      await session.commitTransaction();
      return res.json({ message: "Post supprimé (avec commentaires)" });
    } catch (txErr) {
      await session.abortTransaction();

      await Comment.deleteMany({ post: postId });
      await Post.deleteOne({ _id: postId });
      if (post.category) await Category.updateOne({ _id: post.category }, { $inc: { postCount: -1 } });

      return res.json({ message: "Post supprimé (fallback sans transaction)" });
    } finally {
      session.endSession();
    }
  } catch (e) {
    return next(e);
  }
});

module.exports = router;
