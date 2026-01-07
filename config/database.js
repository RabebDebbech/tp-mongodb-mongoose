// config/database.js
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI;

    if (!uri || typeof uri !== "string") {
      throw new Error(
        "MONGODB_URI manquant ou invalide. Vérifiez votre fichier .env à la racine du projet."
      );
    }

    await mongoose.connect(uri);

    console.log("✅ MongoDB connecté avec succès");

    mongoose.connection.on("error", (err) => {
      console.error("❌ Erreur MongoDB:", err);
    });

    mongoose.connection.on("disconnected", () => {
      console.log("⚠️ MongoDB déconnecté");
    });
  } catch (error) {
    console.error("❌ Erreur de connexion:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
