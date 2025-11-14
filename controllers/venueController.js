const Venue = require('../models/Venue');

// @desc Get all venues
exports.getVenues = async (req, res) => {
  try {
    const venues = await Venue.find();
    res.status(200).json({ success: true, data: venues });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Get venues by category
exports.getVenuesByCategory = async (req, res) => {
  try {
    const venues = await Venue.find({ category: req.params.category });
    res.status(200).json({ success: true, data: venues });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Create a new venue
exports.createVenue = async (req, res) => {
  try {
    const venue = await Venue.create(req.body);
    res.status(201).json({ success: true, data: venue });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc Get single venue by ID
exports.getVenueById = async (req, res) => {
  try {
    const venue = await Venue.findById(req.params.id);
    if (!venue) return res.status(404).json({ success: false, message: 'Venue not found' });
    res.status(200).json({ success: true, data: venue });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc Update venue
exports.updateVenue = async (req, res) => {
  try {
    const venue = await Venue.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!venue) return res.status(404).json({ success: false, message: 'Venue not found' });
    res.status(200).json({ success: true, data: venue });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc Delete venue
exports.deleteVenue = async (req, res) => {
  try {
    const venue = await Venue.findByIdAndDelete(req.params.id);
    if (!venue) return res.status(404).json({ success: false, message: 'Venue not found' });
    res.status(200).json({ success: true, message: 'Venue deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
