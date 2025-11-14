const multer = require('multer');

// Configure multer for handling multipart/form-data
const storage = multer.memoryStorage(); // Store files in memory (we're not saving files to disk)

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    fieldSize: 2 * 1024 * 1024,  // 2MB limit for text fields
  },
  fileFilter: (req, file, cb) => {
    // Accept any file type for now (can be restricted later)
    cb(null, true);
  }
});

// Middleware to parse multipart/form-data
const parseFormData = upload.none(); // For form-data without files

module.exports = { upload, parseFormData };