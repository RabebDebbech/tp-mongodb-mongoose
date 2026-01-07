// performance-test.js
require("dotenv").config();
const mongoose = require("mongoose");
const Post = require("./models/Post");

async function testPerformance() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("🔍 Analyse des performances...\n");

  console.time("Recherche tags mongodb");
  const result1 = await Post.find({ tags: "mongodb" }).explain("executionStats");
  console.timeEnd("Recherche tags mongodb");
  console.log("Docs examinés:", result1.executionStats.totalDocsExamined);
  console.log("Docs retournés:", result1.executionStats.nReturned);

  console.time("\nRecherche texte");
  const result2 = await Post.find({ $text: { $search: "mongodb database" } }).explain("executionStats");
  console.timeEnd("\nRecherche texte");
  console.log("Index utilisé:", result2.executionStats.executionStages.indexName);

  console.log("\n📊 Index Post:");
  const indexes = await Post.collection.getIndexes();
  console.table(indexes);

  await mongoose.connection.close();
}

testPerformance().catch((e) => {
  console.error(e);
  process.exit(1);
});
