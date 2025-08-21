require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const multer = require("multer");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 5000;

// ================== Middleware ==================
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads"))); 

// ================== Serve frontend ==================
// Serve admin explicitly
app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "../admin/admin.html"));
});

app.get("/admin.html", (req, res) => {
  res.sendFile(path.join(__dirname, "../admin/admin.html"));
});

// Serve admin static assets (CSS/JS for admin)
app.use("/admin", express.static(path.join(__dirname, "../admin")));

// Serve frontend (after admin so it doesn't override)
app.use(express.static(path.join(__dirname, "../frontend")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/index.html"));
});


// ================== MongoDB Connection ==================
const MONGO_URI = process.env.MONGO_URI;

mongoose
  .connect(MONGO_URI)
  .then(() => console.log("✅ MongoDB Atlas connected"))
  .catch((err) => console.error("❌ MongoDB Atlas connection error:", err));

// ================== Schemas ==================
// Review Schema
const reviewSchema = new mongoose.Schema({
  name: { type: String, required: true },
  text: { type: String, required: true },
  images: [{ type: String }],
  createdAt: { type: Date, default: Date.now },
});
const Review = mongoose.model("Review", reviewSchema);

// Poster Schema
const posterSchema = new mongoose.Schema({
  url: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});
const Poster = mongoose.model("Poster", posterSchema);

// ================== Multer Setup ==================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, "uploads");
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath);
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  },
});
const upload = multer({ storage });

// ================== API Routes ==================

// Get all reviews
app.get("/api/reviews", async (req, res) => {
  try {
    const reviews = await Review.find().sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch reviews" });
  }
});

// Post a new review (with multiple images)
app.post("/api/reviews", upload.array("images", 5), async (req, res) => {
  try {
    const { name, text } = req.body;
    const images = req.files ? req.files.map((file) => `/uploads/${file.filename}`) : [];

    if (!name || !text) {
      return res.status(400).json({ error: "Name and text are required" });
    }

    const newReview = new Review({ name, text, images });
    await newReview.save();
    res.status(201).json(newReview);
  } catch (err) {
    console.error("Error saving review:", err);
    res.status(500).json({ error: "Failed to save review" });
  }
});

// Delete review
app.delete("/api/reviews/:id", async (req, res) => {
  try {
    await Review.findByIdAndDelete(req.params.id);
    res.json({ message: "Review deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete review" });
  }
});

// Get posters
app.get("/api/posters", async (req, res) => {
  try {
    const posters = await Poster.find().sort({ createdAt: -1 });
    res.json(posters);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch posters" });
  }
});

// Post a new poster
app.post("/api/posters", async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ error: "Poster URL is required" });
    }
    const newPoster = new Poster({ url });
    await newPoster.save();
    res.status(201).json(newPoster);
  } catch (err) {
    res.status(500).json({ error: "Failed to save poster" });
  }
});

// Delete poster
app.delete("/api/posters/:id", async (req, res) => {
  try {
    await Poster.findByIdAndDelete(req.params.id);
    res.json({ message: "Poster deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete poster" });
  }
});

// ================== Start Server ==================
app.listen(PORT, () =>
  console.log(`🚀 Server running on http://localhost:${PORT}`)
);
