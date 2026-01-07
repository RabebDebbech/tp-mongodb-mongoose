// models/Comment.js
const mongoose = require("mongoose");

function countLinks(text) {
  const m = String(text).match(/https?:\/\/|www\./gi);
  return m ? m.length : 0;
}

const commentSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: true,
      maxlength: 1000,
      validate: {
        validator: (v) => countLinks(v) <= 3,
        message: "Spam détecté: trop de liens (max 3).",
      },
    },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
    parentComment: { type: mongoose.Schema.Types.ObjectId, ref: "Comment" },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    isEdited: { type: Boolean, default: false },

    
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date },
  },
  { timestamps: true }
);


commentSchema.pre(/^find/, function () {
  this.where({ isDeleted: { $ne: true } });
});


commentSchema.index({ post: 1, createdAt: -1 });
commentSchema.index({ parentComment: 1 });
commentSchema.index({ author: 1, createdAt: -1 });

module.exports = mongoose.model("Comment", commentSchema);
