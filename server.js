require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose
  .connect(process.env.MONGO_URI || "mongodb://localhost:27017/gradedb")
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB error:", err));

// Schema & Model
const gradeSchema = new mongoose.Schema(
  {
    studentName: { type: String, required: true, trim: true },
    topic: { type: String, required: true, trim: true },
    quizName: { type: String, required: true, trim: true },
    score: { type: Number, required: true, min: 0, max: 100 },
    totalMarks: { type: Number, required: true, default: 100 },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Virtual: percentage
gradeSchema.virtual("percentage").get(function () {
  return ((this.score / this.totalMarks) * 100).toFixed(1);
});

// Virtual: passed (>= 50%)
gradeSchema.virtual("passed").get(function () {
  return (this.score / this.totalMarks) * 100 >= 50;
});

gradeSchema.set("toJSON", { virtuals: true });

const Grade = mongoose.model("Grade", gradeSchema);

// Helpers (array methods as required) 
const computeStats = (grades) => {
  if (!grades.length) return null;

  const percentages = grades.map((g) => (g.score / g.totalMarks) * 100); // map
  const passed = grades.filter((g) => (g.score / g.totalMarks) * 100 >= 50); // filter
  const failed = grades.filter((g) => (g.score / g.totalMarks) * 100 < 50); // filter
  const avg = percentages.reduce((sum, p) => sum + p, 0) / percentages.length; // reduce

  // Topic struggle analysis: group by topic, average percentage per topic
  const topicMap = grades.reduce((acc, g) => {
    const pct = (g.score / g.totalMarks) * 100;
    if (!acc[g.topic]) acc[g.topic] = { total: 0, count: 0 };
    acc[g.topic].total += pct;
    acc[g.topic].count += 1;
    return acc;
  }, {});

  const topicAverages = Object.entries(topicMap).map(([topic, data]) => ({
    topic,
    average: (data.total / data.count).toFixed(1),
    count: data.count,
  }));

  // Find the most struggling topic
  const strugglingTopic = topicAverages.find(
    (t) => t.average === Math.min(...topicAverages.map((x) => parseFloat(x.average))).toFixed(1)
  );

  return {
    total: grades.length,
    passedCount: passed.length,
    failedCount: failed.length,
    passRate: ((passed.length / grades.length) * 100).toFixed(1),
    averageScore: avg.toFixed(1),
    topicAverages: topicAverages.sort((a, b) => a.average - b.average),
    strugglingTopic,
  };
};

// CRUD Endpoints

// GET /api/grades — all grades + stats
app.get("/api/grades", async (req, res) => {
  try {
    const grades = await Grade.find().sort({ createdAt: -1 });
    const stats = computeStats(grades);
    res.json({ grades, stats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/grades/:id — single grade
app.get("/api/grades/:id", async (req, res) => {
  try {
    const grade = await Grade.findById(req.params.id);
    if (!grade) return res.status(404).json({ error: "Grade not found" });
    res.json(grade);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/grades — create grade
app.post("/api/grades", async (req, res) => {
  try {
    const grade = new Grade(req.body);
    await grade.save();
    res.status(201).json(grade);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/grades/:id — update grade
app.put("/api/grades/:id", async (req, res) => {
  try {
    const grade = await Grade.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!grade) return res.status(404).json({ error: "Grade not found" });
    res.json(grade);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/grades/:id — delete grade
app.delete("/api/grades/:id", async (req, res) => {
  try {
    const grade = await Grade.findByIdAndDelete(req.params.id);
    if (!grade) return res.status(404).json({ error: "Grade not found" });
    res.json({ message: "Grade deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/stats — analytics only
app.get("/api/stats", async (req, res) => {
  try {
    const grades = await Grade.find();
    res.json(computeStats(grades));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/grades/filter/failed — students below 50%
app.get("/api/grades/filter/failed", async (req, res) => {
  try {
    const all = await Grade.find();
    const failed = all.filter((g) => (g.score / g.totalMarks) * 100 < 50);
    res.json(failed);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
