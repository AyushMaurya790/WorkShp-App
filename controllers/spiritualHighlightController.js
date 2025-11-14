const SpiritualHighlight = require('../models/spiritualHighlightModel');

// ✅ Create Highlight
exports.createHighlight = async (req, res) => {
  try {
    const { title, shloka, translation, message, image } = req.body;

    if (!image) {
      return res.status(400).json({ success: false, message: 'Image is required' });
    }

    const highlight = await SpiritualHighlight.create({
      title,
      shloka,
      translation,
      message,
      image
    });

    res.status(201).json({
      success: true,
      message: 'Spiritual Highlight created successfully',
      data: highlight
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// ✅ Get All Highlights
exports.getAllHighlights = async (req, res) => {
  try {
    const highlights = await SpiritualHighlight.find().sort({ date: -1 });
    res.status(200).json({
      success: true,
      count: highlights.length,
      data: highlights
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ✅ Get Highlight by ID
exports.getHighlightById = async (req, res) => {
  try {
    const highlight = await SpiritualHighlight.findById(req.params.id);
    if (!highlight) {
      return res.status(404).json({ success: false, message: 'Highlight not found' });
    }
    res.status(200).json({ success: true, data: highlight });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ✅ Like or Unlike Highlight
exports.toggleLike = async (req, res) => {
  try {
    const { userId } = req.body; // frontend se userId aayega
    const highlight = await SpiritualHighlight.findById(req.params.id);

    if (!highlight) {
      return res.status(404).json({ success: false, message: 'Highlight not found' });
    }

    const alreadyLiked = highlight.likes.includes(userId);

    if (alreadyLiked) {
      // Unlike
      highlight.likes = highlight.likes.filter(id => id.toString() !== userId);
      highlight.likeCount -= 1;
    } else {
      // Like
      highlight.likes.push(userId);
      highlight.likeCount += 1;
    }

    await highlight.save();

    res.status(200).json({
      success: true,
      message: alreadyLiked ? 'Unliked successfully' : 'Liked successfully',
      data: highlight
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ✅ Delete Highlight
exports.deleteHighlight = async (req, res) => {
  try {
    const highlight = await SpiritualHighlight.findByIdAndDelete(req.params.id);
    if (!highlight) {
      return res.status(404).json({ success: false, message: 'Highlight not found' });
    }
    res.status(200).json({ success: true, message: 'Highlight deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
