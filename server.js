require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
const multer = require("multer");
const jwt = require("jsonwebtoken");
const Task = require("./Models/Task");
const User = require("./Models/User");
const authMiddleware = require("./middleware/authMiddleware");
const authorizeRoles = require("./middleware/roleMiddleware");
const upload = require("./middleware/uploadMiddleware");
const authRoutes = require("./routes/authRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = [
  "http://localhost:5173",
  "https://mern-task-frontend-ashy.vercel.app",
];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json());

// Serve uploaded files publicly for Task 22
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Home route (fix for Cannot GET /)
app.get("/", (req, res) => {
  res.send("API is running");
});

// Auth routes for Task 20 (register & login)
app.use("/api/auth", authRoutes);

// Test JWT token route for Task 19
app.post("/api/auth/token", (req, res) => {
  const payload = { id: "intern-demo-1", role: "intern" };
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "1h" });
  res.json({ token });
});

// Admin-only route for Task 21 verification
app.get(
  "/api/admin/users",
  authMiddleware,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const users = await User.find().select("-password");
      res.json({ count: users.length, users });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

// Image/file upload route for Task 22
app.post(
  "/api/tasks/upload",
  authMiddleware,
  (req, res, next) => {
    upload.single("file")(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        return res.status(400).json({ message: err.message });
      }
      if (err) {
        return res.status(400).json({ message: err.message });
      }
      next();
    });
  },
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Please select a file to upload" });
      }

      const fileUrl = `/uploads/${req.file.filename}`;

      // Optional: attach to an existing task if taskId is sent in body/query
      const taskId = req.body.taskId || req.query.taskId;
      let updatedTask = null;
      if (taskId) {
        updatedTask = await Task.findByIdAndUpdate(
          taskId,
          { attachmentUrl: fileUrl },
          { new: true, runValidators: true }
        );
      }

      res.status(201).json({
        message: "File uploaded successfully",
        filename: req.file.filename,
        fileUrl,
        fullUrl: `${req.protocol}://${req.get("host")}${fileUrl}`,
        task: updatedTask,
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

app.post("/api/tasks", authMiddleware, async (req, res) => {
  try {
    const newTask = new Task(req.body);
    const savedTask = await newTask.save();
    res.status(201).json(savedTask);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.get("/api/tasks", authMiddleware, async (req, res) => {
  try {
    const tasks = await Task.find();
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get("/api/tasks/:id", authMiddleware, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }
    res.json(task);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.put("/api/tasks/:id", authMiddleware, async (req, res) => {
  try {
    const updatedTask = await Task.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!updatedTask) {
      return res.status(404).json({ message: "Task not found" });
    }
    res.json(updatedTask);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Restrict delete to admin role
app.delete(
  "/api/tasks/:id",
  authMiddleware,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const deletedTask = await Task.findByIdAndDelete(req.params.id);
      if (!deletedTask) {
        return res.status(404).json({ message: "Task not found" });
      }
      res.json({ message: "Task deleted successfully" });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  }
);

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URL);

    console.log("Connected to MongoDB Atlas");

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("MongoDB connection error:", err.message);
  }
}

startServer();