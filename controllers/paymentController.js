const mongoose = require('mongoose');
const Razorpay = require('razorpay');
const Booking = require('../models/Booking');
const Payment = require('../models/payment'); // Using lowercase filename
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');
const crypto = require('crypto');

// Initialize Razorpay instance
const getRazorpayInstance = () => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error('Razorpay credentials not configured');
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

// Cancel payment (Razorpay)
const cancelPayment = asyncHandler(async (req, res, next) => {
  const { orderId } = req.body;

  if (!orderId) {
    return next(new ErrorResponse('Order ID is required', 400));
  }

  try {
    const razorpay = getRazorpayInstance();
    const response = await razorpay.orders.cancel(orderId);

    res.status(200).json({
      success: true,
      message: 'Payment cancelled successfully',
      data: response,
    });
  } catch (error) {
    return next(new ErrorResponse('Failed to cancel payment', 500));
  }
});
  

// @desc    Create a new order
// @route   POST /api/payments/order
// @access  Private
const createOrder = asyncHandler(async (req, res, next) => {
  const { bookingId } = req.body;

  // Validate input
  if (!bookingId) {
    return next(new ErrorResponse('Booking ID is required', 400));
  }
  if (!mongoose.isValidObjectId(bookingId)) {
    return next(new ErrorResponse('Invalid booking ID format', 400));
  }

  // Find the booking
  const booking = await Booking.findById(bookingId).populate('user', 'fullName email');
  if (!booking) {
    return next(new ErrorResponse('Booking not found', 404));
  }

  // Validate pricing data
  if (!booking.pricing || !booking.pricing.totalAmount || !booking.pricing.currency) {
    return next(new ErrorResponse('Invalid booking pricing data', 400));
  }
  if (booking.pricing.totalAmount <= 0) {
    return next(new ErrorResponse('Booking amount must be greater than zero', 400));
  }

  // Check if booking is already paid
  if (booking.payment.status === 'paid') {
    return next(new ErrorResponse('Booking is already paid', 400));
  }

  // Check for existing pending payment
  const existingPayment = await Payment.findOne({ booking: bookingId, status: 'Pending' });
  if (existingPayment && existingPayment.razorpayOrderId) {
    return res.status(200).json({
      success: true,
      message: 'Order already exists',
      data: {
        orderId: existingPayment.razorpayOrderId,
        amount: existingPayment.amount,
        currency: booking.pricing.currency,
        bookingId: booking._id,
        paymentId: existingPayment._id,
        totalAmount: booking.pricing.totalAmount,
      },
    });
  }

  try {
    const razorpay = getRazorpayInstance();
    const options = {
      amount: Math.round(booking.pricing.totalAmount * 100), // Convert to paise, ensure integer
      currency: booking.pricing.currency || 'INR',
      receipt: `receipt_order_${booking._id}`,
      payment_capture: 1,
    };

    // Validate minimum amount for Razorpay
    if (options.amount < 100) {
      return next(new ErrorResponse('Amount must be at least 1 INR (100 paise)', 400));
    }

    const order = await razorpay.orders.create(options);

    // Create a new Payment document
    const payment = new Payment({
      transactionId: `TXN${Date.now()}${Math.floor(Math.random() * 1000)}`,
      user: booking.user._id,
      booking: booking._id,
      amount: booking.pricing.totalAmount,
      method: 'Razorpay',
      razorpayOrderId: order.id,
      status: 'Pending',
    });

    await payment.save();

    // Update booking with payment reference
    booking.payment.razorpayOrderId = order.id;
    booking.payment.paymentGateway = 'razorpay';
    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Order created successfully',
      data: {
        orderId: order.id,
        amount: order.amount / 100, // Convert back to rupees
        currency: order.currency,
        bookingId: booking._id,
        paymentId: payment._id,
        totalAmount: booking.pricing.totalAmount,
      },
    });
  } catch (error) {
    console.error('Razorpay Order Creation Error:', error);
    if (error.message === 'Razorpay credentials not configured') {
      return next(new ErrorResponse('Payment gateway not properly configured', 500));
    }
    if (error.error && error.error.description) {
      return next(new ErrorResponse(`Razorpay error: ${error.error.description}`, 400));
    }
    if (error.code === 11000) {
      return next(new ErrorResponse('Duplicate transaction ID', 400));
    }
    return next(new ErrorResponse('Error creating payment order', 500));
  }
});

// @desc    Verify payment
// @route   POST /api/payments/verify
// @access  Private
const verifyPayment = asyncHandler(async (req, res, next) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return next(new ErrorResponse('Missing required payment details', 400));
  }

  const payment = await Payment.findOne({ razorpayOrderId }).populate('booking');
  
  // Check if payment exists
  if (!payment) {
    return next(new ErrorResponse('Payment not found', 404));
  }

  // Check if user is authorized to verify this payment
  if (
    req.user.role !== 'admin' &&
    payment.user && 
    payment.user.toString() !== req.user.id.toString()
  ) {
    return next(new ErrorResponse('Not authorized to verify this payment', 403));
  }

  try {
    const razorpay = getRazorpayInstance();
    const shasum = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET);
    shasum.update(`${razorpayOrderId}|${razorpayPaymentId}`);
    const digest = shasum.digest('hex');

    if (digest !== razorpaySignature) {
      return next(new ErrorResponse('Payment verification failed', 400));
    }

    payment.razorpayPaymentId = razorpayPaymentId;
    payment.razorpaySignature = razorpaySignature;
    payment.status = 'Success';
    payment.date = Date.now();

    // Only update booking if it exists
    if (payment.booking) {
      const booking = payment.booking;
      booking.payment.razorpayPaymentId = razorpayPaymentId;
      booking.payment.razorpaySignature = razorpaySignature;
      booking.payment.status = 'paid';
      booking.payment.paidAmount = booking.pricing.totalAmount;
      booking.payment.paidAt = Date.now();
      booking.payment.method = 'card';
      booking.payment.transactionId = payment.transactionId;
      await booking.save();
    }

    await payment.save();

    res.status(200).json({
      success: true,
      message: 'Payment verified successfully',
      data: {
        bookingId: payment.booking ? payment.booking._id : null,
        paymentId: payment._id,
        paymentStatus: payment.status,
        paidAmount: payment.amount,
        paidAt: payment.date,
      },
    });
  } catch (error) {
    console.error('Payment Verification Error:', error);
    if (error.message === 'Razorpay credentials not configured') {
      return next(new ErrorResponse('Payment gateway not properly configured', 500));
    }
    if (error.error && error.error.description) {
      return next(new ErrorResponse(`Razorpay error: ${error.error.description}`, 400));
    }
    return next(new ErrorResponse('Error verifying payment', 500));
  }
});

// @desc    Get payment by order ID
// @route   GET /api/payments/:orderId
// @access  Private
const getPaymentById = asyncHandler(async (req, res, next) => {
  const { orderId } = req.params;

  if (!orderId) {
    return next(new ErrorResponse('Order ID is required', 400));
  }

  const payment = await Payment.findOne({ razorpayOrderId: orderId })
    .populate('user', 'fullName email')
    .populate({
      path: 'booking',
      populate: { path: 'puja', select: 'name' },
    });
    
  // Check if payment exists
  if (!payment) {
    // Provide more helpful error message with available order IDs
    return next(new ErrorResponse(`Payment with order ID '${orderId}' not found. Please check the order ID and try again.`, 404));
  }

  // Check if user is authorized to access this payment
  if (
    req.user.role !== 'admin' &&
    payment.user && 
    payment.user.toString() !== req.user.id.toString()
  ) {
    return next(new ErrorResponse('Not authorized to access this payment', 403));
  }

  try {
    // Only try to fetch from Razorpay if we have credentials and payment ID
    let razorpayPayment = null;
    if (payment.razorpayPaymentId) {
      try {
        const razorpay = getRazorpayInstance();
        razorpayPayment = await razorpay.payments.fetch(payment.razorpayPaymentId);
      } catch (razorpayError) {
        console.warn('Could not fetch payment details from Razorpay:', razorpayError.message);
        // Continue without Razorpay details
      }
    }

    const responseData = {
      bookingId: payment.booking ? payment.booking._id : null,
      orderId: payment.razorpayOrderId,
      paymentId: payment._id,
      amount: payment.amount,
      currency: payment.booking && payment.booking.pricing ? payment.booking.pricing.currency : 'INR',
      status: payment.status,
      method: payment.method,
      paidAmount: payment.amount,
      paidAt: payment.date,
      pujaName: payment.booking && payment.booking.puja ? payment.booking.puja.name : 'N/A',
      // Include user info if available
      userId: payment.user ? payment.user._id : null,
      userName: payment.user ? payment.user.fullName : 'N/A',
      userEmail: payment.user ? payment.user.email : 'N/A',
    };

    if (razorpayPayment) {
      responseData.razorpayDetails = {
        razorpayPaymentId: razorpayPayment.id,
        amount: razorpayPayment.amount / 100,
        currency: razorpayPayment.currency,
        status: razorpayPayment.status,
        method: razorpayPayment.method,
        captured: razorpayPayment.captured,
        createdAt: razorpayPayment.created_at,
      };
    }

    res.status(200).json({
      success: true,
      message: 'Payment details retrieved successfully',
      data: responseData,
    });
  } catch (error) {
    console.error('Fetch Payment Error:', error);
    res.status(200).json({
      success: true,
      message: 'Payment information retrieved',
      data: {
        bookingId: payment.booking ? payment.booking._id : null,
        orderId: payment.razorpayOrderId,
        paymentId: payment._id,
        amount: payment.amount,
        currency: payment.booking && payment.booking.pricing ? payment.booking.pricing.currency : 'INR',
        status: payment.status,
        method: payment.method,
        paidAmount: payment.amount,
        paidAt: payment.date,
        pujaName: payment.booking && payment.booking.puja ? payment.booking.puja.name : 'N/A',
        userId: payment.user ? payment.user._id : null,
        userName: payment.user ? payment.user.fullName : 'N/A',
        userEmail: payment.user ? payment.user.email : 'N/A',
      },
    });
  }
});

// @desc    Process refund
// @route   POST /api/payments/refund
// @access  Private (Admin)
const processRefund = asyncHandler(async (req, res, next) => {
  const { bookingId, amount } = req.body;

  if (!bookingId) {
    return next(new ErrorResponse('Booking ID is required', 400));
  }
  if (!mongoose.isValidObjectId(bookingId)) {
    return next(new ErrorResponse('Invalid booking ID format', 400));
  }
  if (amount && amount <= 0) {
    return next(new ErrorResponse('Refund amount must be greater than zero', 400));
  }

  const payment = await Payment.findOne({ booking: bookingId }).populate('booking');
  
  // Check if payment exists
  if (!payment) {
    return next(new ErrorResponse('Payment not found', 404));
  }

  // Check authorization
  if (req.user.role !== 'admin') {
    return next(new ErrorResponse('Not authorized to refund this payment', 403));
  }

  // Check if payment was made through Razorpay
  if (!payment.razorpayPaymentId) {
    return next(new ErrorResponse('Payment was not made through Razorpay', 400));
  }

  // Check if payment is already refunded
  if (payment.status === 'Refunded') {
    return next(new ErrorResponse('Payment is already refunded', 400));
  }

  try {
    const razorpay = getRazorpayInstance();
    const options = {
      payment_id: payment.razorpayPaymentId,
    };
    if (amount) {
      options.amount = Math.round(amount * 100); // Convert to paise
      if (options.amount > payment.amount * 100) {
        return next(new ErrorResponse('Refund amount exceeds paid amount', 400));
      }
    }

    const refund = await razorpay.payments.refund(options);

    payment.status = 'Refunded';
    
    // Only update booking if it exists
    if (payment.booking) {
      payment.booking.payment.status = 'refunded';
      payment.booking.status = 'refunded';
      await payment.booking.save();
    }
    
    await payment.save();

    res.status(200).json({
      success: true,
      message: 'Refund processed successfully',
      data: {
        refundId: refund.id,
        refundStatus: refund.status,
        refundAmount: refund.amount / 100,
        bookingId: payment.booking ? payment.booking._id : null,
        paymentId: payment._id,
      },
    });
  } catch (error) {
    console.error('Refund Error:', error);
    if (error.message === 'Razorpay credentials not configured') {
      return next(new ErrorResponse('Payment gateway not properly configured', 500));
    }
    if (error.error && error.error.description) {
      return next(new ErrorResponse(`Razorpay error: ${error.error.description}`, 400));
    }
    return next(new ErrorResponse('Error processing refund', 500));
  }
});

// @desc    Get all payments
// @route   GET /api/payments
// @access  Private (Admin)
const getAllPayments = asyncHandler(async function(req, res, next) {
  if (req.user.role !== 'admin') {
    return next(new ErrorResponse('Not authorized to access this route', 403));
  }

  const { search } = req.query;
  // Changed from filtering out pending payments to showing all payments
  let query = {};

  if (search) {
    query.$or = [
      { transactionId: { $regex: search, $options: 'i' } },
      { razorpayOrderId: { $regex: search, $options: 'i' } },
    ];
  }

  try {
    const payments = await Payment.find(query)
      .populate('user', 'fullName email')
      .populate({
        path: 'booking',
        populate: { path: 'puja', select: 'name' },
      })
      .sort({ date: -1 });

    const formattedPayments = payments.map((payment) => ({
      paymentId: payment._id,
      transactionId: payment.transactionId,
      orderId: payment.razorpayOrderId,
      paymentId: payment.razorpayPaymentId,
      userId: payment.user ? payment.user._id : null,
      userName: payment.user ? payment.user.fullName : 'N/A',
      pujaName: payment.booking && payment.booking.puja ? payment.booking.puja.name : 'N/A',
      amount: payment.amount,
      currency: payment.booking && payment.booking.pricing ? payment.booking.pricing.currency : 'INR',
      status: payment.status,
      method: payment.method,
      paidAt: payment.date,
      createdAt: payment.createdAt,
      // Add booking ID if it exists
      bookingId: payment.booking ? payment.booking._id : null,
    }));

    res.status(200).json({
      success: true,
      count: formattedPayments.length,
      message: 'Payments retrieved successfully',
      data: formattedPayments,
    });
  } catch (error) {
    console.error('Get All Payments Error:', error);
    return next(new ErrorResponse('Error retrieving payments', 500));
  }
});

// @desc    Get all payments including pending
// @route   GET /api/payments/all
// @access  Private (Admin)
const getAllPaymentsIncludingPending = asyncHandler(async function(req, res, next) {
  if (req.user.role !== 'admin') {
    return next(new ErrorResponse('Not authorized to access this route', 403));
  }

  const { search } = req.query;
  let query = {};

  if (search) {
    query.$or = [
      { transactionId: { $regex: search, $options: 'i' } },
      { razorpayOrderId: { $regex: search, $options: 'i' } },
    ];
  }

  try {
    const payments = await Payment.find(query)
      .populate('user', 'fullName email')
      .populate({
        path: 'booking',
        populate: { path: 'puja', select: 'name' },
      })
      .sort({ date: -1 });

    const formattedPayments = payments.map((payment) => ({
      paymentId: payment._id,
      transactionId: payment.transactionId,
      orderId: payment.razorpayOrderId,
      paymentId: payment.razorpayPaymentId,
      userId: payment.user ? payment.user._id : null,
      userName: payment.user ? payment.user.fullName : 'N/A',
      pujaName: payment.booking && payment.booking.puja ? payment.booking.puja.name : 'N/A',
      amount: payment.amount,
      currency: payment.booking && payment.booking.pricing ? payment.booking.pricing.currency : 'INR',
      status: payment.status,
      method: payment.method,
      paidAt: payment.date,
      createdAt: payment.createdAt,
      // Add booking ID if it exists
      bookingId: payment.booking ? payment.booking._id : null,
    }));

    res.status(200).json({
      success: true,
      count: formattedPayments.length,
      message: 'All payments retrieved successfully (including pending)',
      data: formattedPayments,
    });
  } catch (error) {
    console.error('Get All Payments Error:', error);
    return next(new ErrorResponse('Error retrieving payments', 500));
  }
});

// @desc    Get payment statistics
// @route   GET /api/payments/stats
// @access  Private (Admin)
const getPaymentStats = asyncHandler(async (req, res, next) => {
  if (req.user.role !== 'admin') {
    return next(new ErrorResponse('Not authorized to access this route', 403));
  }

  try {
    const paymentStats = await Payment.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
        },
      },
    ]);

    let stats = {
      totalRevenue: 0,
      totalPayments: 0,
      successRate: 0,
      pending: 0,
      failed: 0,
      successful: 0,
      refunded: 0,
    };

    paymentStats.forEach((status) => {
      stats.totalPayments += status.count;
      switch (status._id) {
        case 'Success':
          stats.successful = status.count;
          stats.totalRevenue = status.totalAmount;
          break;
        case 'Pending':
          stats.pending = status.count;
          break;
        case 'Failed':
          stats.failed = status.count;
          break;
        case 'Refunded':
          stats.refunded = status.count;
          break;
      }
    });

    stats.successRate =
      stats.totalPayments > 0
        ? ((stats.successful / stats.totalPayments) * 100).toFixed(2)
        : 0;

    // Optional chart for stats
    if (req.query.chart) {
      stats.chart = {
        type: 'pie',
        data: {
          labels: ['Successful', 'Pending', 'Failed', 'Refunded'],
          datasets: [
            {
              label: 'Payment Status',
              data: [stats.successful, stats.pending, stats.failed, stats.refunded],
              backgroundColor: ['#4CAF50', '#FFC107', '#F44336', '#2196F3'],
            },
          ],
        },
        options: {
          responsive: true,
        },
      };
    }

    res.status(200).json({
      success: true,
      message: 'Payment statistics retrieved successfully',
      data: stats,
    });
  } catch (error) {
    console.error('Payment Statistics Error:', error);
    return next(new ErrorResponse('Error retrieving payment statistics', 500));
  }
});

// @desc    Get revenue trend
// @route   GET /api/payments/stats/revenue
// @access  Private (Admin)
const getRevenueTrend = asyncHandler(async (req, res, next) => {
  if (req.user.role !== 'admin') {
    return next(new ErrorResponse('Not authorized to access this route', 403));
  }

  try {
    const revenueData = await Payment.aggregate([
      {
        $match: { status: 'Success' },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m', date: '$date' },
          },
          revenue: { $sum: '$amount' },
        },
      },
      {
        $sort: { _id: 1 },
      },
      {
        $project: {
          month: {
            $arrayElemAt: [
              ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
              { $subtract: [{ $toInt: { $substr: ['$_id', 5, 2] } }, 1] },
            ],
          },
          year: { $substr: ['$_id', 0, 4] },
          revenue: 1,
        },
      },
    ]);

    let response = {
      success: true,
      message: 'Revenue trend retrieved successfully',
      data: revenueData,
    };

    if (req.query.chart) {
      response.chart = {
        type: 'line',
        data: {
          labels: revenueData.map((d) => `${d.month} ${d.year}`),
          datasets: [
            {
              label: 'Revenue (INR)',
              data: revenueData.map((d) => d.revenue),
              borderColor: '#4B0082',
              backgroundColor: 'rgba(75, 0, 130, 0.2)',
              fill: true,
            },
          ],
        },
        options: {
          responsive: true,
          scales: { y: { beginAtZero: true } },
        },
      };
    }

    res.status(200).json(response);
  } catch (error) {
    console.error('Revenue Trend Error:', error);
    return next(new ErrorResponse('Error fetching revenue trend', 500));
  }
});

// @desc    Get payment methods distribution
// @route   GET /api/payments/stats/methods
// @access  Private (Admin)
const getPaymentMethods = asyncHandler(async (req, res, next) => {
  if (req.user.role !== 'admin') {
    return next(new ErrorResponse('Not authorized to access this route', 403));
  }

  try {
    const methodData = await Payment.aggregate([
      {
        $group: {
          _id: '$method',
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          method: '$_id',
          count: 1,
          _id: 0,
        },
      },
    ]);

    let response = {
      success: true,
      message: 'Payment methods retrieved successfully',
      data: methodData,
    };

    if (req.query.chart) {
      response.chart = {
        type: 'doughnut',
        data: {
          labels: methodData.map((m) => m.method),
          datasets: [
            {
              label: 'Payment Methods',
              data: methodData.map((m) => m.count),
              backgroundColor: ['#4CAF50', '#FFC107', '#F44336', '#2196F3', '#FF9800'],
            },
          ],
        },
        options: {
          responsive: true,
        },
      };
    }

    res.status(200).json(response);
  } catch (error) {
    console.error('Payment Methods Error:', error);
    return next(new ErrorResponse('Error fetching payment methods', 500));
  }
});

// @desc    Create a manual payment (non-Razorpay)
// @route   POST /api/payments
// @access  Private (Admin)
const createPayment = asyncHandler(async (req, res, next) => {
  if (req.user.role !== 'admin') {
    return next(new ErrorResponse('Not authorized to access this route', 403));
  }

  const { user, amount, method, bookingId } = req.body;

  if (!user || !amount || !method) {
    return next(new ErrorResponse('User, amount, and method are required', 400));
  }
  if (!mongoose.isValidObjectId(user)) {
    return next(new ErrorResponse('Invalid user ID format', 400));
  }
  if (!['UPI', 'Credit Card', 'Debit Card', 'Net Banking'].includes(method)) {
    return next(new ErrorResponse('Invalid payment method', 400));
  }
  if (amount <= 0) {
    return next(new ErrorResponse('Amount must be greater than zero', 400));
  }

  try {
    let booking;
    if (bookingId) {
      if (!mongoose.isValidObjectId(bookingId)) {
        return next(new ErrorResponse('Invalid booking ID format', 400));
      }
      booking = await Booking.findById(bookingId);
      if (!booking) {
        return next(new ErrorResponse('Booking not found', 404));
      }
    }

    const payment = new Payment({
      transactionId: `TXN${Date.now()}${Math.floor(Math.random() * 1000)}`,
      user,
      booking: bookingId,
      amount,
      method,
      status: 'Pending',
    });

    await payment.save();

    if (booking) {
      booking.payment.status = 'pending';
      booking.payment.method = method.toLowerCase();
      booking.payment.transactionId = payment.transactionId;
      await booking.save();
    }

    res.status(201).json({
      success: true,
      message: 'Payment created successfully',
      data: payment,
    });
  } catch (error) {
    console.error('Create Payment Error:', error);
    if (error.code === 11000) {
      return next(new ErrorResponse('Duplicate transaction ID', 400));
    }
    return next(new ErrorResponse('Error creating payment', 500));
  }
});

// @desc    Update payment status
// @route   PUT /api/payments/:id/status
// @access  Private (Admin)
const updatePaymentStatus = asyncHandler(async (req, res, next) => {
  if (req.user.role !== 'admin') {
    return next(new ErrorResponse('Not authorized to access this route', 403));
  }

  const { status } = req.body;
  const validStatuses = ['Success', 'Pending', 'Failed', 'Refunded'];

  if (!status || !validStatuses.includes(status)) {
    return next(new ErrorResponse('Invalid or missing status', 400));
  }
  if (!mongoose.isValidObjectId(req.params.id)) {
    return next(new ErrorResponse('Invalid payment ID format', 400));
  }

  try {
    const payment = await Payment.findByIdAndUpdate(
      req.params.id,
      { status, updatedAt: Date.now() },
      { new: true }
    ).populate('booking');

    if (!payment) {
      return next(new ErrorResponse('Payment not found', 404));
    }

    // Only update booking if it exists
    if (payment.booking) {
      payment.booking.payment.status = status.toLowerCase();
      await payment.booking.save();
    }

    res.status(200).json({
      success: true,
      message: 'Payment status updated successfully',
      data: {
        paymentId: payment._id,
        status: payment.status,
        bookingId: payment.booking ? payment.booking._id : null,
      },
    });
  } catch (error) {
    console.error('Update Payment Status Error:', error);
    return next(new ErrorResponse('Error updating payment status', 500));
  }
});

module.exports = {
  createOrder,
  verifyPayment,
  cancelPayment,
  getPaymentById,
  processRefund,
  getAllPayments,
  getPaymentStats,
  createPayment,
  updatePaymentStatus,
  getRevenueTrend,
  getPaymentMethods,
  getAllPaymentsIncludingPending,
};