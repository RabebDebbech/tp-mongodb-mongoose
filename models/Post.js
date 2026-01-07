// models/Post.js
const mongoose = require("mongoose");

const titleRegex = /^[a-zA-Z0-9À-ÿ\s'’-]+$/;

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      maxlength: 200,
      trim: true,
      validate: {
        validator: (v) => titleRegex.test(v),
        message: "Titre invalide: caractères spéciaux non autorisés.",
      },
    },
    content: { type: String, required: true, minlength: 10 },
    excerpt: { type: String, maxlength: 300 },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    tags: {
      type: [String],
      default: [],
      validate: [
        {
          validator: (arr) => arr.length <= 10,
          message: "Max 10 tags.",
        },
        {
          validator: (arr) => arr.every((t) => String(t).length <= 20),
          message: "Chaque tag doit faire max 20 caractères.",
        },
      ],
    },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
    },
    viewCount: { type: Number, default: 0 },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    publishedAt: { type: Date },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);


postSchema.pre("save", async function () {
  this._wasNew = this.isNew;

  if (!this.excerpt && this.content) {
    this.excerpt = String(this.content).slice(0, 100);
  }

  if (this.status === "published" && !this.publishedAt) {
    this.publishedAt = new Date();
  }
});


postSchema.pre(/^find/, function () {
  this.populate("author", "username email avatar");
  this.populate("category", "name color slug");
});


postSchema.post("save", async function (doc) {
  try {
    if (doc._wasNew && doc.category) {
      const Category = require("./Category");
      await Category.findByIdAndUpdate(doc.category, { $inc: { postCount: 1 } });
    }
  } catch (e) {
    
    console.error("post save hook error:", e.message);
  }
});

postSchema.index({ title: "text", content: "text", tags: "text" });
postSchema.index({ author: 1, status: 1, createdAt: -1 });
postSchema.index({ category: 1, status: 1, viewCount: -1 });
postSchema.index(
  { featured: 1, viewCount: -1 },
  { partialFilterExpression: { status: "published" } }
);

module.exports = mongoose.model("Post", postSchema);
