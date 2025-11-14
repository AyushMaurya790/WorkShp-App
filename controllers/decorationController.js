const Decoration = require('../models/Decoration');

// @desc Get all decorations
exports.getAllDecorations = async (req, res) => {
  try {
    const decorations = await Decoration.find();
    res.status(200).json({ success: true, data: decorations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get decorations by category
exports.getByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const decorations = await Decoration.find({ category });
    res.status(200).json({ success: true, data: decorations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Add new decoration
exports.createDecoration = async (req, res) => {
  try {
    const decoration = await Decoration.create(req.body);
    res.status(201).json({ success: true, data: decoration });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc Update decoration
exports.updateDecoration = async (req, res) => {
  try {
    const decoration = await Decoration.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    res.status(200).json({ success: true, data: decoration });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc Delete decoration
exports.deleteDecoration = async (req, res) => {
  try {
    await Decoration.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Decoration deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
