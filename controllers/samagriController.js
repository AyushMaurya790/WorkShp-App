// controllers/samagriController.js
const asyncHandler = require('express-async-handler');
const Samagri = require('../models/Samagri');

// Create new samagri
exports.createSamagri = asyncHandler(async (req, res) => {
  const data = req.body;
  const samagri = await Samagri.create(data);
  res.status(201).json({ success: true, data: samagri });
});

// Get single samagri by id
exports.getSamagriById = asyncHandler(async (req, res) => {
  const samagri = await Samagri.findById(req.params.id);
  if (!samagri) {
    res.status(404);
    throw new Error('Samagri not found');
  }
  res.json({ success: true, data: samagri });
});

// Update samagri
exports.updateSamagri = asyncHandler(async (req, res) => {
  const samagri = await Samagri.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });
  if (!samagri) {
    res.status(404);
    throw new Error('Samagri not found');
  }
  res.json({ success: true, data: samagri });
});

// Delete samagri
exports.deleteSamagri = asyncHandler(async (req, res) => {
  const samagri = await Samagri.findById(req.params.id);
  if (!samagri) {
    res.status(404);
    throw new Error('Samagri not found');
  }
  await samagri.remove();
  res.json({ success: true, message: 'Deleted successfully' });
});

// List / search / filter / paginate
// Query params supported: page, limit, category, q (text search on name/tags), favorites, available, minPrice, maxPrice, sort
exports.getSamagris = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.category) filter.category = req.query.category;
  if (req.query.favorites !== undefined) filter.favorites = req.query.favorites === 'true';
  if (req.query.available !== undefined) filter.available = req.query.available === 'true';

  if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
    filter.price = {};
    if (req.query.minPrice !== undefined) filter.price.$gte = Number(req.query.minPrice);
    if (req.query.maxPrice !== undefined) filter.price.$lte = Number(req.query.maxPrice);
  }

  if (req.query.q) {
    const q = req.query.q.trim();
    // simple text search using regex on name & tags
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { tags: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } }
    ];
  }

  let query = Samagri.find(filter);

  // sorting
  if (req.query.sort) {
    // e.g. sort=price:asc or sort=createdAt:desc or sort=price
    const s = req.query.sort.split(':');
    const key = s[0];
    const dir = s[1] === 'asc' ? 1 : -1;
    query = query.sort({ [key]: dir });
  } else {
    query = query.sort({ createdAt: -1 });
  }

  const total = await Samagri.countDocuments(filter);
  const items = await query.skip(skip).limit(limit).exec();

  res.json({
    success: true,
    meta: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    },
    data: items
  });
});

// Toggle favorite (simple endpoint)
exports.toggleFavorite = asyncHandler(async (req, res) => {
  const samagri = await Samagri.findById(req.params.id);
  if (!samagri) {
    res.status(404);
    throw new Error('Samagri not found');
  }
  samagri.favorites = !samagri.favorites;
  await samagri.save();
  res.json({ success: true, data: samagri });
});
