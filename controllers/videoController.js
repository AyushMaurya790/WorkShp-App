const Video = require('../models/Video');

// 🎥 Start a new video session
exports.startVideo = async (req, res) => {
  try {
    const { participants } = req.body;
    if (!participants || participants.length < 2) {
      return res.status(400).json({ success: false, message: 'At least 2 participants required' });
    }

    const video = await Video.create({ participants, startedAt: new Date() });
    res.status(201).json({ success: true, video });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ⏹️ End a video session
exports.endVideo = async (req, res) => {
  try {
    const { id } = req.params;
    const video = await Video.findById(id);
    if (!video) return res.status(404).json({ success: false, message: 'Video not found' });

    video.endedAt = new Date();
    video.duration = (video.endedAt - video.startedAt) / 1000; // in seconds
    await video.save();

    res.status(200).json({ success: true, video });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// 🧾 Get all video sessions for a user
exports.getUserVideos = async (req, res) => {
  try {
    const { userId } = req.params;
    const videos = await Video.find({ participants: userId }).populate('participants', 'name email');
    res.status(200).json({ success: true, videos });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
