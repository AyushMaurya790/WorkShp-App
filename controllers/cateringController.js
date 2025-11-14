const Catering = require('../models/Catering');

// @desc Get all catering services
exports.getAllCatering = async (req, res) => {
  try {
    const caterings = await Catering.find();
    res.status(200).json({ success: true, data: caterings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get catering by category
exports.getCateringByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const caterings = await Catering.find({ category });
    res.status(200).json({ success: true, data: caterings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Create a new catering service
exports.createCatering = async (req, res) => {
  try {
    const catering = await Catering.create(req.body);
    res.status(201).json({ success: true, data: catering });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc Update catering
exports.updateCatering = async (req, res) => {
  try {
    const catering = await Catering.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!catering) return res.status(404).json({ success: false, message: 'Catering not found' });
    res.status(200).json({ success: true, data: catering });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc Delete catering
exports.deleteCatering = async (req, res) => {
  try {
    const catering = await Catering.findByIdAndDelete(req.params.id);
    if (!catering) return res.status(404).json({ success: false, message: 'Catering not found' });
    res.status(200).json({ success: true, message: 'Catering deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
