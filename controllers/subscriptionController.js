// controllers/subscriptionController.js
const Subscription = require('../models/Subscription');

// ====================================
// 🔓 USER CONTROLLERS
// ====================================

// 1. Subscribe to a plan
exports.userSubscribe = async (req, res) => {
  try {
    const { planName, paymentMethod } = req.body;
    if (!planName) return res.status(400).json({ success: false, message: 'Plan name required' });

    // Find master plan (admin-created)
    const masterPlan = await Subscription.findOne({ planName, user: { $exists: false } });
    if (!masterPlan) return res.status(404).json({ success: false, message: 'Plan not found' });

    // Prevent duplicate active subscription
    const alreadyActive = await Subscription.findOne({
      user: req.user._id,
      planName,
      status: 'Active'
    });
    if (alreadyActive) return res.status(400).json({ success: false, message: 'Already subscribed' });

    // Create user's subscription
    const sub = await Subscription.create({
      user: req.user._id,
      planName: masterPlan.planName,
      price: masterPlan.price,
      description: masterPlan.description,
      paymentMethod: paymentMethod || 'card',
      status: 'Active',
      startDate: new Date()
    });

    await sub.populate('user', 'fullName email phone');

    res.status(201).json({
      success: true,
      message: `Subscribed to ${planName}`,
      data: sub
    });
  } catch (error) {
    console.error('Subscribe Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// 2. Get my subscriptions
exports.getMySubscriptions = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = { user: req.user._id };
    if (status) filter.status = status;

    const subs = await Subscription.find(filter)
      .sort({ createdAt: -1 })
      .populate('user', 'fullName email');

    res.json({ success: true, count: subs.length, data: subs });
  } catch (error) {
    console.error('Get My Subs Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// 3. Cancel my subscription
exports.userCancelSubscription = async (req, res) => {
  try {
    const sub = await Subscription.findOne({ _id: req.params.id, user: req.user._id });
    if (!sub) return res.status(404).json({ success: false, message: 'Not found' });
    if (sub.status === 'Cancelled') return res.status(400).json({ success: false, message: 'Already cancelled' });

    sub.status = 'Cancelled';
    sub.endDate = new Date();
    await sub.save();

    res.json({ success: true, message: 'Cancelled successfully', data: sub });
  } catch (error) {
    console.error('Cancel Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// 4. Renew / Reactivate subscription
exports.userUpdateSubscription = async (req, res) => {
  try {
    const { paymentMethod } = req.body;
    const sub = await Subscription.findOne({ _id: req.params.id, user: req.user._id });
    if (!sub) return res.status(404).json({ success: false, message: 'Not found' });

    if (sub.status === 'Active') {
      return res.status(400).json({ success: false, message: 'Already active' });
    }

    sub.status = 'Active';
    sub.startDate = new Date();
    sub.endDate = null;
    if (paymentMethod) sub.paymentMethod = paymentMethod;

    await sub.save();
    await sub.populate('user', 'fullName email');

    res.json({ success: true, message: 'Renewed successfully', data: sub });
  } catch (error) {
    console.error('Renew Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// 5. Delete my cancelled subscription
exports.userDeleteSubscription = async (req, res) => {
  try {
    const sub = await Subscription.findOne({ _id: req.params.id, user: req.user._id });
    if (!sub) return res.status(404).json({ success: false, message: 'Not found' });
    if (sub.status !== 'Cancelled') {
      return res.status(400).json({ success: false, message: 'Cancel first' });
    }

    await Subscription.deleteOne({ _id: req.params.id });
    res.json({ success: true, message: 'Deleted', data: { deletedId: req.params.id } });
  } catch (error) {
    console.error('Delete Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// 6. Browse all plans
exports.getAvailablePlans = async (req, res) => {
  try {
    const plans = await Subscription.find({ user: { $exists: false } })
      .select('planName price description')
      .sort({ price: 1 });

    res.json({ success: true, count: plans.length, data: plans });
  } catch (error) {
    console.error('Plans Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// ====================================
// 🔐 ADMIN CONTROLLERS (admin middleware already applied)
// ====================================

// 1. Create new plan
exports.createSubscription = async (req, res) => {
  try {
    const { planName, price, description, paymentMethod } = req.body;

    if (!planName || !price || !description) {
      return res.status(400).json({ success: false, message: 'planName, price, description required' });
    }

    const plan = await Subscription.create({
      planName,
      price: Number(price),
      description,
      paymentMethod: paymentMethod || 'card'
    });

    res.status(201).json({
      success: true,
      message: `${planName} created`,
      data: plan
    });
  } catch (error) {
    console.error('Create Plan Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// 2. Get ALL subscriptions (admin dashboard)
exports.getUserSubscriptions = async (req, res) => {
  try {
    const { status, planName, userId } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (planName) filter.planName = planName;
    if (userId) filter.user = userId;

    const subs = await Subscription.find(filter)
      .populate('user', 'fullName email phone')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: subs.length, data: subs });
  } catch (error) {
    console.error('Admin Get Subs Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// 3. Cancel any subscription
exports.cancelSubscription = async (req, res) => {
  try {
    const sub = await Subscription.findById(req.params.id);
    if (!sub) return res.status(404).json({ success: false, message: 'Not found' });
    if (sub.status === 'Cancelled') return res.status(400).json({ success: false, message: 'Already cancelled' });

    sub.status = 'Cancelled';
    sub.endDate = new Date();
    await sub.save();

    res.json({ success: true, message: 'Cancelled by admin', data: sub });
  } catch (error) {
    console.error('Admin Cancel Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// 4. Delete any subscription
exports.deleteSubscription = async (req, res) => {
  try {
    const sub = await Subscription.findById(req.params.id);
    if (!sub) return res.status(404).json({ success: false, message: 'Not found' });

    await Subscription.deleteOne({ _id: req.params.id });
    res.json({ success: true, message: 'Deleted by admin', data: { deletedId: req.params.id } });
  } catch (error) {
    console.error('Admin Delete Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// 5. Update any subscription
exports.userUpdateSubscription = async (req, res) => {
  try {
    const { planName, price, description } = req.body;

    const sub = await Subscription.findById(req.params.id);
    if (!sub) return res.status(404).json({ success: false, message: 'Not found' });

    sub.planName = planName || sub.planName;
    sub.price = price || sub.price;
    sub.description = description || sub.description;

    await sub.save();

    res.json({ success: true, message: 'Updated by admin', data: sub });
  } catch (error) {
    console.error('Admin Update Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

