const User = require('../models/User');
const Puja = require('../models/Puja');
const PopularPooja = require('../models/PopularPooja');
const Service = require('../models/Service');
const Catering = require('../models/Catering');
const Decoration = require('../models/Decoration');
const Venue = require('../models/Venue');
const Samagri = require('../models/Samagri'); // ✅ Added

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
   ✅ GET VENDOR PROFILE (with all related data)
============================================================================ */
exports.getVendorData = async (req, res) => {
  try {
    const userId = req.user?._id;

    if (!userId)
      return res.status(401).json({ success: false, message: "Unauthorized user" });

    // 🧠 Fetch vendor + all his related collections
    const user = await User.findById(userId)
      .select("-password")
      .populate("popularPoojas")
      .populate("pujas")
      .populate("services")
      .populate("caterings")
      .populate("decorations")
      .populate("venues")
      .populate("samagris")
      .populate("specialRituals"); // ✅ Added specialRituals

    if (!user)
      return res.status(404).json({ success: false, message: "Vendor not found" });

    res.status(200).json({
      success: true,
      message: "Vendor profile fetched successfully",
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        bio: user.bio,
        address: user.address,
        experience: user.experience,
        specialization: user.specialization,
        availability: user.availability,
        verified: user.verified || false,

        // 🧩 Include all vendor-created collections
        popularPoojas: user.popularPoojas || [],
        pujas: user.pujas || [],
        services: user.services || [],
        caterings: user.caterings || [],
        decorations: user.decorations || [],
        venues: user.venues || [],
        samagris: user.samagris || [],
        specialRituals: user.specialRituals || [] // ✅ include Special Rituals
      },
    });
  } catch (error) {
    console.error("🔥 getVendorData error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/* ============================================================================ 
   ✅ UPDATE VENDOR PROFILE
============================================================================ */
exports.updateVendorProfile = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId)
      return res.status(401).json({ success: false, message: "Unauthorized user" });

    const allowedFields = [
      "name",
      "email",
      "phone",
      "address",
      "bio",
      "avatar",
      "experience",
      "specialization",
      "availability",
    ];

    const updateData = {};
    for (let key of allowedFields) {
      if (req.body[key] !== undefined) updateData[key] = req.body[key];
    }

    const updatedUser = await User.findByIdAndUpdate(userId, updateData, {
      new: true,
      runValidators: true,
    })
      .select("-password")
      .populate("popularPoojas")
      .populate("pujas")
      .populate("services")
      .populate("caterings")
      .populate("decorations")
      .populate("venues")
      .populate("samagris")
      .populate("specialRituals"); // ✅ Added populate for specialRituals

    res.status(200).json({
      success: true,
      message: "Vendor profile updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    console.error("🔥 updateVendorProfile error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/* ============================================================================ 
   ✅ GENERIC CREATE / UPDATE / DELETE HANDLERS
============================================================================ */
const createItem = (Model, arrayField) => async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId)
      return res.status(401).json({ success: false, message: "Unauthorized user" });

    const schemaFields = Object.keys(Model.schema.obj);
    
    // Build data object from request body
    const dataToCreate = { ...req.body };
    
    // Set default values only if not provided
    if (!dataToCreate.name && !dataToCreate.title) {
      dataToCreate.name = dataToCreate.title = "Untitled";
    }
    if (!dataToCreate.description) {
      dataToCreate.description = "No description provided.";
    }
    if (!dataToCreate.category) {
      dataToCreate.category = "General";
    }
    if (!dataToCreate.image) {
      dataToCreate.image = "https://via.placeholder.com/400";
    }

    // Set user reference based on schema
    if (schemaFields.includes("user")) {
      dataToCreate.user = userId;
    }
    if (schemaFields.includes("createdBy")) {
      dataToCreate.createdBy = userId;
    }
    if (schemaFields.includes("provider")) {
      dataToCreate.provider = userId;
    }

    const item = await Model.create(dataToCreate);
    await User.findByIdAndUpdate(userId, { $push: { [arrayField]: item._id } });

    res.status(201).json({
      success: true,
      message: `${Model.modelName} created successfully`,
      data: item,
    });
  } catch (error) {
    console.error("🔥 createItem error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateItem = (Model) => async (req, res) => {
  try {
    const item = await Model.findById(req.params.id);
    const loggedUserId = req.user?._id;

    if (!item)
      return res.status(404).json({ success: false, message: "Item not found" });
    if (!loggedUserId)
      return res.status(401).json({ success: false, message: "Unauthorized user" });
    if (item.user && !checkOwnership(item.user, loggedUserId))
      return res.status(403).json({ success: false, message: "Not Authorized" });

    const updatedItem = await Model.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: `${Model.modelName} updated successfully`,
      data: updatedItem,
    });
  } catch (error) {
    console.error("🔥 updateItem error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteItem = (Model, arrayField) => async (req, res) => {
  try {
    const item = await Model.findById(req.params.id);
    const loggedUserId = req.user?._id;

    if (!item)
      return res.status(404).json({ success: false, message: "Item not found" });
    if (!loggedUserId)
      return res.status(401).json({ success: false, message: "Unauthorized user" });
    if (item.user && !checkOwnership(item.user, loggedUserId))
      return res.status(403).json({ success: false, message: "Not Authorized" });

    await Model.findByIdAndDelete(req.params.id);
    await User.findByIdAndUpdate(loggedUserId, { $pull: { [arrayField]: item._id } });

    res.status(200).json({
      success: true,
      message: `${Model.modelName} deleted successfully`,
    });
  } catch (error) {
    console.error("🔥 deleteItem error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/* ============================================================================ 
   ✅ GENERIC GET HANDLER FOR VENDOR ITEMS
============================================================================ */
const getVendorItems = (Model, arrayField) => async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId)
      return res.status(401).json({ success: false, message: "Unauthorized user" });

    // Build query based on model schema
    const schemaFields = Object.keys(Model.schema.obj);
    let query = {};
    
    if (schemaFields.includes('user')) {
      query.user = userId;
    } else if (schemaFields.includes('createdBy')) {
      query.createdBy = userId;
    } else if (schemaFields.includes('provider')) {
      query.provider = userId;
    } else {
      // Fallback: try all possible fields
      query = { 
        $or: [
          { createdBy: userId },
          { user: userId },
          { provider: userId }
        ]
      };
    }

    // Find items created by this vendor
    const items = await Model.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: `${Model.modelName} list fetched successfully`,
      count: items.length,
      data: items,
    });
  } catch (error) {
    console.error(`🔥 get${Model.modelName} error:`, error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/* ============================================================================ 
   ✅ EXPORT ALL HANDLERS
============================================================================ */
// Popular Poojas
exports.getPopularPoojas = getVendorItems(PopularPooja, "popularPoojas");
exports.createPopularPooja = createItem(PopularPooja, "popularPoojas");
exports.updatePopularPooja = updateItem(PopularPooja);
exports.deletePopularPooja = deleteItem(PopularPooja, "popularPoojas");

// Pujas
exports.getPujas = getVendorItems(Puja, "pujas");
exports.createPuja = createItem(Puja, "pujas");
exports.updatePuja = updateItem(Puja);
exports.deletePuja = deleteItem(Puja, "pujas");

// Services
exports.getServices = getVendorItems(Service, "services");
exports.createService = createItem(Service, "services");
exports.updateService = updateItem(Service);
exports.deleteService = deleteItem(Service, "services");

// Catering
exports.getCaterings = getVendorItems(Catering, "caterings");
exports.createCatering = createItem(Catering, "caterings");
exports.updateCatering = updateItem(Catering);
exports.deleteCatering = deleteItem(Catering, "caterings");

// Decorations
exports.getDecorations = getVendorItems(Decoration, "decorations");
exports.createDecoration = createItem(Decoration, "decorations");
exports.updateDecoration = updateItem(Decoration);
exports.deleteDecoration = deleteItem(Decoration, "decorations");

// Venues
exports.getVenues = getVendorItems(Venue, "venues");
exports.createVenue = createItem(Venue, "venues");
exports.updateVenue = updateItem(Venue);
exports.deleteVenue = deleteItem(Venue, "venues");

// Samagri
exports.getSamagris = getVendorItems(Samagri, "samagris");
exports.createSamagri = createItem(Samagri, "samagris");
exports.updateSamagri = updateItem(Samagri);
exports.deleteSamagri = deleteItem(Samagri, "samagris");
