const mongoose = require("mongoose");

const emailRegex = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/;
const usernameRegex = /^[a-zA-Z0-9_]+$/; 

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      unique: true,
      required: true,
      minlength: 3,
      maxlength: 30,
      trim: true,
      match: [usernameRegex, "Username invalide (alphanum + _ uniquement)"],
    },
    email: {
      type: String,
      unique: true,
      required: true,
      lowercase: true,
      trim: true,
      validate: {
        validator: (v) => emailRegex.test(v),
        message: "Email invalide",
      },
    },
    password: { type: String, required: true, minlength: 6 },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    age: { type: Number, min: 13, max: 120 },
    bio: { type: String, maxlength: 500 },
    avatar: { type: String }, // URL
    role: {
      type: String,
      enum: ["user", "moderator", "admin"],
      default: "user",
    },
    isActive: { type: Boolean, default: true },
    lastLogin: { type: Date },
  },
  { timestamps: true } // createdAt, updatedAt automatiques
);


userSchema.virtual("fullName").get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// Instance method updateLastLogin
userSchema.methods.updateLastLogin = async function () {
  this.lastLogin = new Date();
  return this.save();
};


userSchema.pre("save", async function () {
  this.firstName = (this.firstName || "").trim();
  this.lastName = (this.lastName || "").trim();

  if (!this.avatar) {
    const fn = encodeURIComponent(this.firstName || "User");
    const ln = encodeURIComponent(this.lastName || "");
    this.avatar = `https://ui-avatars.com/api/?name=${fn}+${ln}`;
  }


  if (this.isModified("password")) {
    if (!String(this.password).startsWith("HASHED_")) {
      this.password = `HASHED_${this.password}`;
    }
  }
});


userSchema.index({ role: 1, isActive: 1, createdAt: -1 });
userSchema.index({ firstName: 1, lastName: 1 });

module.exports = mongoose.model("User", userSchema);
