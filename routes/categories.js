// routes/categories.js
const express = require("express");
const mongoose = require("mongoose");
const Category = require("../models/Category");
const Post = require("../models/Post");

const router = express.Router();

router.post("/", async (req, res, next) => {
  try {
    const created = await Category.create(req.body);
    res.status(201).json(created);
  } catch (e) {
    next(e);
  }
});

// GET /api/categories/:id/posts
router.get("/:id/posts", async (req, res, next) => {
  try {
    const categoryId = req.params.id;
    if (!mongoose.isValidObjectId(categoryId)) return res.status(400).json({ error: "ID invalide" });

    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || "10", 10), 1), 100);

    const filter = { category: categoryId };
    const [items, total] = await Promise.all([
      Post.find(filter).sort("-createdAt").skip((page - 1) * limit).limit(limit),
      Post.countDocuments(filter),
    ]);

    res.json({ page, limit, total, totalPages: Math.ceil(total / limit), items });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
