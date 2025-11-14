const Call = require('../models/Call');

// 📞 Start a new call
exports.startCall = async (req, res) => {
  try {
    const { caller, receiver } = req.body;

    if (!caller || !receiver) {
      return res.status(400).json({ success: false, message: 'Caller and Receiver are required' });
    }

    const call = await Call.create({ caller, receiver, status: 'missed' });
    res.status(201).json({ success: true, call });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ✅ Update call status (answered, declined, missed)
exports.updateCallStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const updatedCall = await Call.findByIdAndUpdate(id, { status }, { new: true });
    res.status(200).json({ success: true, updatedCall });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// 🧾 Get call history for a user
exports.getUserCalls = async (req, res) => {
  try {
    const { userId } = req.params;
    const calls = await Call.find({
      $or: [{ caller: userId }, { receiver: userId }]
    }).populate('caller receiver', 'name email');

    res.status(200).json({ success: true, calls });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
