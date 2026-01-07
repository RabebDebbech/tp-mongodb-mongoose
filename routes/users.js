// routes/users.js
const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const Post = require("../models/Post");
const Comment = require("../models/Comment");

const router = express.Router();

// GET /api/users?page=1&limit=10&sort=-createdAt&role=user
router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || "10", 10), 1), 100);
    const sort = req.query.sort || "-createdAt";
    const role = req.query.role;

    const filter = {};
    if (role) filter.role = role;

    const [items, total] = await Promise.all([
      User.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
      User.countDocuments(filter),
    ]);

    return res.json({
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      items,
    });
  } catch (e) {
    return next(e);
  }
});

// GET /api/users/:id
router.get("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "ID invalide" });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ error: "Utilisateur introuvable" });
    }

    return res.json(user);
  } catch (e) {
    return next(e);
  }
});

// POST /api/users
router.post("/", async (req, res, next) => {
  try {
    const user = await User.create(req.body);
    return res.status(201).json(user);
  } catch (e) {
    // Duplicate key (email/username déjà existant)
    if (e && e.code === 11000) {
      return res.status(409).json({
        error: "Conflit de duplication",
        message: "Email ou username déjà utilisé.",
        details: e.keyValue, // ex: { email: "..."} ou { username: "..." }
      });
    }
    return next(e);
  }
});

// PUT /api/users/:id
router.put("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "ID invalide" });
    }

    const updated = await User.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({ error: "Utilisateur introuvable" });
    }

    return res.json(updated);
  } catch (e) {
    if (e && e.code === 11000) {
      return res.status(409).json({
        error: "Conflit de duplication",
        message: "Email ou username déjà utilisé.",
        details: e.keyValue,
      });
    }
    return next(e);
  }
});

// DELETE /api/users/:id
router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "ID invalide" });
    }

    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: "Utilisateur introuvable" });
    }

    return res.json({ message: "Utilisateur supprimé" });
  } catch (e) {
    return next(e);
  }
});

// PATCH /api/users/:id/toggle-active
router.patch("/:id/toggle-active", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "ID invalide" });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ error: "Utilisateur introuvable" });
    }

    user.isActive = !user.isActive;
    await user.save();

    return res.json({ id: user._id, isActive: user.isActive });
  } catch (e) {
    return next(e);
  }
});

// GET /api/users/:id/stats 
router.get("/:id/stats", async (req, res, next) => {
  try {
    const userId = req.params.id;
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ error: "ID invalide" });
    }

    const [totalPosts, totalComments, postsAgg] = await Promise.all([
      Post.countDocuments({ author: userId }),
      Comment.countDocuments({ author: userId }),
      Post.aggregate([
        { $match: { author: new mongoose.Types.ObjectId(userId) } },
        {
          $project: {
            viewCount: 1,
            likesCount: { $size: "$likes" },
          },
        },
        {
          $group: {
            _id: null,
            totalViews: { $sum: "$viewCount" },
            totalLikesReceived: { $sum: "$likesCount" },
          },
        },
      ]),
    ]);

    const totals = postsAgg[0] || { totalViews: 0, totalLikesReceived: 0 };

    return res.json({
      userId,
      totalPosts,
      totalComments,
      totalViewsOnPosts: totals.totalViews,
      totalLikesReceived: totals.totalLikesReceived,
    });
  } catch (e) {
    return next(e);
  }
});

module.exports = router;
