// routes/servicesRoutes.js

const express = require("express");
const router = express.Router()

const {
  getAllServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
  searchServices,
  getServicesByCategory,
  seedServices,
} = require("../controllers/serviceController");

const { protect, authorize } = require("../middleware/auth");
const {
  validateCreateService,
  validateUpdateService,
} = require("../middleware/validation");
const { parseFormData } = require("../middleware/upload");
const { preprocessFormData } = require("../middleware/preprocessor");

/**
 * @route   GET /api/services/search
 * @desc    Search services by keyword
 * @access  Public
 */
router.get("/search", searchServices);

/**
 * @route   GET /api/services/category/:category
 * @desc    Get services by category
 * @access  Public
 */
router.get("/category/:category", getServicesByCategory);

/**
 * @route   GET /api/services/all
 * @desc    Get all services without pagination
 * @access  Public
 */
router.get("/all", getAllServices);

/**
 * @route   GET /api/services
 * @desc    Get all services with filtering, pagination, sorting
 * @access  Public
 */
router.get("/", getAllServices);

/**
 * @route   GET /api/services/:id
 * @desc    Get single service by ID
 * @access  Public
 */
router.get("/:id", getServiceById);

/**
 * @route   POST /api/services
 * @desc    Create a new service
 * @access  Private (Admin / Pandit)
 */
router.post(
  "/",
  parseFormData,
  preprocessFormData,
  protect,
  authorize("admin", "pandit"),
  validateCreateService,
  createService
);

/**
 * @route   PUT /api/services/:id
 * @desc    Update a service
 * @access  Private (Admin / Owner)
 */
router.put(
  "/:id",
  parseFormData,
  preprocessFormData,
  protect,
  validateUpdateService,
  updateService
);

/**
 * @route   DELETE /api/services/:id
 * @desc    Delete (soft delete) a service
 * @access  Private (Admin / Owner)
 */
router.delete(
  "/:id",
  protect,
  deleteService
);

/**
 * @route   POST /api/services/seed
 * @desc    Seed sample service data (for testing or initial setup)
 * @access  Private (Admin only)
 */
router.post(
  "/seed",
  protect,
  authorize("admin"),
  seedServices
);




module.exports = router;
