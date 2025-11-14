const Report = require('../models/Report');

// 🧾 Create a new report
exports.createReport = async (req, res) => {
  try {
    const { reporter, reportedUser, reason } = req.body;

    if (!reporter || !reportedUser || !reason) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const report = await Report.create({ reporter, reportedUser, reason });
    res.status(201).json({ success: true, report });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// 📋 Get all reports
exports.getAllReports = async (req, res) => {
  try {
    const reports = await Report.find().populate('reporter reportedUser', 'name email');
    res.status(200).json({ success: true, reports });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// 🚫 Delete a report
exports.deleteReport = async (req, res) => {
  try {
    const { id } = req.params;
    await Report.findByIdAndDelete(id);
    res.status(200).json({ success: true, message: 'Report deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
