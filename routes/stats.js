// routes/stats.js
const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const Post = require("../models/Post");

const router = express.Router();

router.get("/dashboard", async (req, res, next) => {
  try {
    const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const activeUsersPromise = User.countDocuments({ isActive: true });

    const postStatsPromise = Post.aggregate([
      {
        $facet: {
          postsByStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],

          topCategories: [
            { $match: { category: { $ne: null } } },
            { $group: { _id: "$category", posts: { $sum: 1 }, totalViews: { $sum: "$viewCount" } } },
            {
              $lookup: {
                from: "categories",
                localField: "_id",
                foreignField: "_id",
                as: "cat",
              },
            },
            { $unwind: "$cat" },
            { $project: { category: "$cat.name", slug: "$cat.slug", posts: 1, totalViews: 1 } },
            { $sort: { posts: -1 } },
            { $limit: 5 },
          ],

          mostCommentedPosts: [
            {
              $lookup: {
                from: "comments",
                localField: "_id",
                foreignField: "post",
                as: "comments",
              },
            },
            { $addFields: { commentCount: { $size: "$comments" } } },
            { $sort: { commentCount: -1 } },
            { $limit: 5 },
            { $project: { title: 1, commentCount: 1, viewCount: 1, createdAt: 1 } },
          ],

          activityLast30Days: [
            { $match: { createdAt: { $gte: since30 } } },
            {
              $group: {
                _id: {
                  $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
                },
                posts: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ],
        },
      },
    ]);

    const [activeUsers, postStats] = await Promise.all([activeUsersPromise, postStatsPromise]);

    res.json({
      activeUsers,
      postsByStatus: postStats[0].postsByStatus,
      topCategories: postStats[0].topCategories,
      mostCommentedPosts: postStats[0].mostCommentedPosts,
      activityLast30Days: postStats[0].activityLast30Days,
    });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
