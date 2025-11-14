const SpecialRitual = require('../models/SpecialRitual');
const User = require('../models/User');

// 🧠 Ownership check helper
const checkOwnership = (itemUserId, loggedInUserId) => {
  try {
    if (!itemUserId || !loggedInUserId) return false;
    const ownerId = String(itemUserId._id || itemUserId);
    const loggedId = String(loggedInUserId._id || loggedInUserId);
    return ownerId === loggedId;
  } catch (err) {
    console.error("🔥 checkOwnership error:", err.message);
    return false;
  }
};

/* ============================================================================ 
   ✅ GET ALL SPECIAL RITUALS (Public - with filters)
============================================================================ */
exports.getAllSpecialRituals = async (req, res) => {
  try {
    const { category, minPrice, maxPrice, featured, search, sort } = req.query;

    // Build query
    let query = { available: true };

    if (category) query.category = category;
    if (featured === 'true') query.featured = true;
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }
    if (search) {
      query.$text = { $search: search };
    }

    // Build sort
    let sortQuery = {};
    if (sort === 'price_asc') sortQuery.price = 1;
    else if (sort === 'price_desc') sortQuery.price = -1;
    else if (sort === 'rating') sortQuery['rating.average'] = -1;
    else sortQuery.createdAt = -1;

    const rituals = await SpecialRitual.find(query)
      .populate('user', 'name email phone avatar')
      .sort(sortQuery);

    res.status(200).json({
      success: true,
      message: 'Special rituals fetched successfully',
      count: rituals.length,
      data: rituals,
    });
  } catch (error) {
    console.error('🔥 getAllSpecialRituals error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/* ============================================================================ 
   ✅ GET SINGLE SPECIAL RITUAL BY ID (Public)
============================================================================ */
exports.getSpecialRitualById = async (req, res) => {
  try {
    const ritual = await SpecialRitual.findById(req.params.id)
      .populate('user', 'name email phone avatar bio experience');

    if (!ritual) {
      return res.status(404).json({ success: false, message: 'Special ritual not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Special ritual fetched successfully',
      data: ritual,
    });
  } catch (error) {
    console.error('🔥 getSpecialRitualById error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/* ============================================================================ 
   ✅ GET VENDOR'S SPECIAL RITUALS (Protected - Vendor only)
============================================================================ */
exports.getVendorSpecialRituals = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized user' });
    }

    const rituals = await SpecialRitual.find({ user: userId }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: 'Vendor special rituals fetched successfully',
      count: rituals.length,
      data: rituals,
    });
  } catch (error) {
    console.error('🔥 getVendorSpecialRituals error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/* ============================================================================ 
   ✅ CREATE SPECIAL RITUAL (Protected - Vendor only)
============================================================================ */
exports.createSpecialRitual = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized user' });
    }

    // Add user reference
    const ritualData = {
      ...req.body,
      user: userId,
    };

    const ritual = await SpecialRitual.create(ritualData);

    // Add to user's specialRituals array
    await User.findByIdAndUpdate(userId, { 
      $push: { specialRituals: ritual._id } 
    });

    res.status(201).json({
      success: true,
      message: 'Special ritual created successfully',
      data: ritual,
    });
  } catch (error) {
    console.error('🔥 createSpecialRitual error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/* ============================================================================ 
   ✅ UPDATE SPECIAL RITUAL (Protected - Owner only)
============================================================================ */
exports.updateSpecialRitual = async (req, res) => {
  try {
    const ritual = await SpecialRitual.findById(req.params.id);
    const loggedUserId = req.user?._id;

    if (!ritual) {
      return res.status(404).json({ success: false, message: 'Special ritual not found' });
    }
    if (!loggedUserId) {
      return res.status(401).json({ success: false, message: 'Unauthorized user' });
    }
    if (!checkOwnership(ritual.user, loggedUserId)) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this ritual' });
    }

    const updatedRitual = await SpecialRitual.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Special ritual updated successfully',
      data: updatedRitual,
    });
  } catch (error) {
    console.error('🔥 updateSpecialRitual error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/* ============================================================================ 
   ✅ DELETE SPECIAL RITUAL (Protected - Owner only)
============================================================================ */
exports.deleteSpecialRitual = async (req, res) => {
  try {
    const ritual = await SpecialRitual.findById(req.params.id);
    const loggedUserId = req.user?._id;

    if (!ritual) {
      return res.status(404).json({ success: false, message: 'Special ritual not found' });
    }
    if (!loggedUserId) {
      return res.status(401).json({ success: false, message: 'Unauthorized user' });
    }
    if (!checkOwnership(ritual.user, loggedUserId)) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this ritual' });
    }

    await SpecialRitual.findByIdAndDelete(req.params.id);

    // Remove from user's specialRituals array
    await User.findByIdAndUpdate(loggedUserId, { 
      $pull: { specialRituals: ritual._id } 
    });

    res.status(200).json({
      success: true,
      message: 'Special ritual deleted successfully',
    });
  } catch (error) {
    console.error('🔥 deleteSpecialRitual error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/* ============================================================================ 
   ✅ GET FEATURED SPECIAL RITUALS (Public)
============================================================================ */
exports.getFeaturedSpecialRituals = async (req, res) => {
  try {
    const rituals = await SpecialRitual.findFeatured()
      .populate('user', 'name email phone avatar')
      .limit(10);

    res.status(200).json({
      success: true,
      message: 'Featured special rituals fetched successfully',
      count: rituals.length,
      data: rituals,
    });
  } catch (error) {
    console.error('🔥 getFeaturedSpecialRituals error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/* ============================================================================ 
   ✅ GET SPECIAL RITUALS BY CATEGORY (Public)
============================================================================ */
exports.getSpecialRitualsByCategory = async (req, res) => {
  try {
    const { category } = req.params;

    const rituals = await SpecialRitual.findByCategory(category)
      .populate('user', 'name email phone avatar')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: `Special rituals in category '${category}' fetched successfully`,
      count: rituals.length,
      data: rituals,
    });
  } catch (error) {
    console.error('🔥 getSpecialRitualsByCategory error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
