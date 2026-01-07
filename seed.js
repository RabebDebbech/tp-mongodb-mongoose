// seed.js
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("./models/User");
const Post = require("./models/Post");
const Category = require("./models/Category");
const Comment = require("./models/Comment");

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    await Promise.all([
      User.deleteMany({}),
      Post.deleteMany({}),
      Category.deleteMany({}),
      Comment.deleteMany({}),
    ]);

    const categories = await Category.create([
      { name: "Technology", slug: "technology", color: "#3B82F6" },
      { name: "Design", slug: "design", color: "#8B5CF6" },
      { name: "Business", slug: "business", color: "#10B981" },
    ]);

    const users = await User.create([
      {
        username: "john_doe",
        email: "john@example.com",
        password: "password123",
        firstName: "John",
        lastName: "Doe",
        role: "admin",
      },
      {
        username: "jane_smith",
        email: "jane@example.com",
        password: "password123",
        firstName: "Jane",
        lastName: "Smith",
      },
    ]);

    const posts = await Post.create([
      {
        title: "Getting Started with MongoDB",
        content: "MongoDB is a powerful NoSQL database used in many modern applications...",
        author: users[0]._id,
        category: categories[0]._id,
        status: "published",
        tags: ["mongodb", "database", "nosql"],
      },
      {
        title: "Modern Web Design Trends",
        content: "In 2024, web design continues to evolve with new UI/UX patterns and systems...",
        author: users[1]._id,
        category: categories[1]._id,
        status: "published",
        tags: ["design", "ui", "ux"],
      },
    ]);

    await Comment.create([
      { content: "Great article! Very helpful.", author: users[1]._id, post: posts[0]._id },
      { content: "Thanks for sharing!", author: users[0]._id, post: posts[1]._id },
    ]);

    console.log("✅ Seed terminé");
    process.exit(0);
  } catch (e) {
    console.error("❌ Seed error:", e);
    process.exit(1);
  }
}

seed();
