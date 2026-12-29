const express = require("express");
const router = express.Router();

// Test API
router.get("/", (req, res) => {
  res.json({
    message: "Task API is working successfully!"
  });
});

module.exports = router;