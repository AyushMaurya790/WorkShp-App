const { body } = require('express-validator');

// Validation rules for send-otp
const validateSendOtp = [
  body('phone')
    .notEmpty()
    .withMessage('Phone number is required')
    .matches(/^\+?[1-9]\d{9,14}$/)
    .withMessage('Please enter a valid phone number (E.164 format, e.g., +919876543210)')
];

// Validation rules for verify-otp
const validateVerifyOtp = [
  body('phone')
    .notEmpty()
    .withMessage('Phone number is required')
    .matches(/^\+?[1-9]\d{9,14}$/)
    .withMessage('Please enter a valid phone number (E.164 format, e.g., +919876543210)'),
  body('otp')
    .notEmpty()
    .withMessage('OTP is required')
    .isNumeric()
    .withMessage('OTP must be a number')
    .isLength({ min: 6, max: 6 })
    .withMessage('OTP must be 6 digits')
];

// Validation rules for user signup
const validateSignup = [
  body('fullName')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Full name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Full name should only contain letters and spaces'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('phone')
    .notEmpty()
    .withMessage('Phone number is required')
    .matches(/^\+?[1-9]\d{9,14}$/)
    .withMessage('Please enter a valid phone number (E.164 format, e.g., +919876543210)'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  body('confirmPassword')
    .notEmpty()
    .withMessage('Confirm password is required')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Passwords do not match');
      }
      return true;
    }),
  body('role')
    .optional()
    .isIn(['user', 'pandit', 'admin', 'vendor'])
    .withMessage('Role must be one of: user, pandit, admin, vendor')
];

// Validation rules for user login
const validateLogin = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

// Validation rules for creating a service
const validateCreateService = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Service title is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Service title must be between 2 and 100 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Service description is required')
    .isLength({ min: 10, max: 1000 })
    .withMessage('Service description must be between 10 and 1000 characters'),
  body('category')
    .notEmpty()
    .withMessage('Service category is required')
    .isIn(['book-pandit', 'decoration', 'catering', 'other'])
    .withMessage('Category must be one of: book-pandit, decoration, catering, other'),
  body('price')
    .notEmpty()
    .withMessage('Service price is required')
    .isNumeric()
    .withMessage('Price must be a number')
    .custom((value) => {
      if (parseFloat(value) < 0) {
        throw new Error('Price cannot be negative');
      }
      return true;
    }),
  body('duration')
    .trim()
    .notEmpty()
    .withMessage('Service duration is required'),
  body('location')
    .trim()
    .notEmpty()
    .withMessage('Service location is required'),
  body('currency')
    .optional()
    .isIn(['INR', 'USD', 'EUR'])
    .withMessage('Currency must be one of: INR, USD, EUR'),
  body('image')
    .optional()
    .trim()
    .isURL()
    .withMessage('Image must be a valid URL'),
  body('images')
    .optional()
    .isArray()
    .withMessage('Images must be an array'),
  body('images.*')
    .optional()
    .isURL()
    .withMessage('Each image must be a valid URL'),
  body('features')
    .optional()
    .isArray()
    .withMessage('Features must be an array'),
  body('requirements')
    .optional()
    .isArray()
    .withMessage('Requirements must be an array'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('availability')
    .optional()
    .isBoolean()
    .withMessage('Availability must be a boolean')
];

// Validation rules for updating a service
const validateUpdateService = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Service title must be between 2 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Service description must be between 10 and 1000 characters'),
  body('category')
    .optional()
    .isIn(['book-pandit', 'decoration', 'catering', 'other'])
    .withMessage('Category must be one of: book-pandit, decoration, catering, other'),
  body('price')
    .optional()
    .isNumeric()
    .withMessage('Price must be a number')
    .custom((value) => {
      if (parseFloat(value) < 0) {
        throw new Error('Price cannot be negative');
      }
      return true;
    }),
  body('duration')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Service duration cannot be empty'),
  body('location')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Service location cannot be empty'),
  body('currency')
    .optional()
    .isIn(['INR', 'USD', 'EUR'])
    .withMessage('Currency must be one of: INR, USD, EUR'),
  body('image')
    .optional()
    .trim()
    .isURL()
    .withMessage('Image must be a valid URL'),
  body('images')
    .optional()
    .isArray()
    .withMessage('Images must be an array'),
  body('images.*')
    .optional()
    .isURL()
    .withMessage('Each image must be a valid URL'),
  body('features')
    .optional()
    .isArray()
    .withMessage('Features must be an array'),
  body('requirements')
    .optional()
    .isArray()
    .withMessage('Requirements must be an array'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('availability')
    .optional()
    .isBoolean()
    .withMessage('Availability must be a boolean')
];

// Validation rules for creating a puja
const validateCreatePuja = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Puja name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Puja name must be between 2 and 100 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Puja description is required')
    .isLength({ min: 10, max: 2000 })
    .withMessage('Puja description must be between 10 and 2000 characters'),
  body('category')
    .notEmpty()
    .withMessage('Puja category is required')
    .isIn(['daily', 'festival', 'season', 'special'])
    .withMessage('Category must be one of: daily, festival, season, special'),
  body('type')
    .notEmpty()
    .withMessage('Puja type is required')
    .isIn(['narayan', 'grih-pravesh', 'ganesh', 'lakshmi', 'durga', 'shiva', 'hanuman', 'saraswati', 'other'])
    .withMessage('Puja type must be valid'),
  body('price')
    .notEmpty()
    .withMessage('Puja price is required')
    .isNumeric()
    .withMessage('Price must be a number')
    .custom((value) => {
      if (parseFloat(value) < 0) {
        throw new Error('Price cannot be negative');
      }
      return true;
    }),
  body('duration.hours')
    .notEmpty()
    .withMessage('Duration hours is required')
    .isNumeric()
    .withMessage('Duration hours must be a number')
    .custom((value) => {
      if (parseFloat(value) < 0) {
        throw new Error('Duration hours cannot be negative');
      }
      return true;
    }),
  body('duration.minutes')
    .optional()
    .isNumeric()
    .withMessage('Duration minutes must be a number')
    .custom((value) => {
      if (value && (parseFloat(value) < 0 || parseFloat(value) > 59)) {
        throw new Error('Duration minutes must be between 0 and 59');
      }
      return true;
    }),
  body('image')
    .notEmpty()
    .withMessage('Puja image is required')
    .trim()
    .isURL()
    .withMessage('Image must be a valid URL'),
  body('currency')
    .optional()
    .isIn(['INR', 'USD', 'EUR'])
    .withMessage('Currency must be one of: INR, USD, EUR'),
  body('materials')
    .optional()
    .isArray()
    .withMessage('Materials must be an array'),
  body('procedures')
    .optional()
    .isArray()
    .withMessage('Procedures must be an array'),
  body('benefits')
    .optional()
    .isArray()
    .withMessage('Benefits must be an array'),
  body('bestTime')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Best time cannot be empty'),
  body('frequency')
    .optional()
    .isIn(['daily', 'weekly', 'monthly', 'yearly', 'on-demand'])
    .withMessage('Frequency must be one of: daily, weekly, monthly, yearly, on-demand'),
  body('difficulty')
    .optional()
    .isIn(['easy', 'medium', 'hard'])
    .withMessage('Difficulty must be one of: easy, medium, hard'),
  body('panditRequired')
    .optional()
    .isBoolean()
    .withMessage('Pandit required must be a boolean'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array')
];

// Validation rules for updating a puja
const validateUpdatePuja = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Puja name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Puja description must be between 10 and 2000 characters'),
  body('category')
    .optional()
    .isIn(['daily', 'festival', 'season', 'special'])
    .withMessage('Category must be one of: daily, festival, season, special'),
  body('type')
    .optional()
    .isIn(['narayan', 'grih-pravesh', 'ganesh', 'lakshmi', 'durga', 'shiva', 'hanuman', 'saraswati', 'other'])
    .withMessage('Puja type must be valid'),
  body('price')
    .optional()
    .isNumeric()
    .withMessage('Price must be a number')
    .custom((value) => {
      if (parseFloat(value) < 0) {
        throw new Error('Price cannot be negative');
      }
      return true;
    }),
  body('duration.hours')
    .optional()
    .isNumeric()
    .withMessage('Duration hours must be a number')
    .custom((value) => {
      if (parseFloat(value) < 0) {
        throw new Error('Duration hours cannot be negative');
      }
      return true;
    }),
  body('duration.minutes')
    .optional()
    .isNumeric()
    .withMessage('Duration minutes must be a number')
    .custom((value) => {
      if (value && (parseFloat(value) < 0 || parseFloat(value) > 59)) {
        throw new Error('Duration minutes must be between 0 and 59');
      }
      return true;
    }),
  body('image')
    .optional()
    .trim()
    .isURL()
    .withMessage('Image must be a valid URL'),
  body('currency')
    .optional()
    .isIn(['INR', 'USD', 'EUR'])
    .withMessage('Currency must be one of: INR, USD, EUR'),
  body('materials')
    .optional()
    .isArray()
    .withMessage('Materials must be an array'),
  body('procedures')
    .optional()
    .isArray()
    .withMessage('Procedures must be an array'),
  body('benefits')
    .optional()
    .isArray()
    .withMessage('Benefits must be an array'),
  body('frequency')
    .optional()
    .isIn(['daily', 'weekly', 'monthly', 'yearly', 'on-demand'])
    .withMessage('Frequency must be one of: daily, weekly, monthly, yearly, on-demand'),
  body('difficulty')
    .optional()
    .isIn(['easy', 'medium', 'hard'])
    .withMessage('Difficulty must be one of: easy, medium, hard'),
  body('panditRequired')
    .optional()
    .isBoolean()
    .withMessage('Pandit required must be a boolean'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array')
];

// Validation rules for creating a booking
const validateCreateBooking = [
  body('userId')
    .notEmpty()
    .withMessage('User ID is required')
    .isMongoId()
    .withMessage('Invalid User ID'),
  body('pujaId')
    .notEmpty()
    .withMessage('Puja ID is required')
    .isMongoId()
    .withMessage('Invalid Puja ID'),
  body('panditId')
    .optional()
    .isMongoId()
    .withMessage('Invalid Pandit ID'),
  body('bookingDetails.date')
    .notEmpty()
    .withMessage('Booking date is required')
    .isISO8601()
    .withMessage('Invalid date format')
    .custom((value) => {
      const bookingDate = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (bookingDate < today) {
        throw new Error('Booking date cannot be in the past');
      }
      return true;
    }),
  body('bookingDetails.time')
    .notEmpty()
    .withMessage('Booking time is required')
    .matches(/^([01]?[0-9]|2[0-3]):[0-5][0-9](\s?(AM|PM|am|pm))?$/)
    .withMessage('Time must be in HH:MM or HH:MM AM/PM format'),
  body('bookingDetails.location.type')
    .notEmpty()
    .withMessage('Location type is required')
    .isIn(['home', 'temple', 'other'])
    .withMessage('Location type must be home, temple, or other'),
  body('bookingDetails.location.address.city')
    .notEmpty()
    .withMessage('City is required')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('City must be between 2 and 50 characters'),
  body('bookingDetails.location.address.state')
    .notEmpty()
    .withMessage('State is required')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('State must be between 2 and 50 characters'),
  body('bookingDetails.location.address.pincode')
    .notEmpty()
    .withMessage('Pincode is required')
    .matches(/^[1-9][0-9]{5}$/)
    .withMessage('Invalid pincode format'),
  body('contactDetails.phone')
    .notEmpty()
    .withMessage('Phone number is required')
    .matches(/^(\+91)?[6-9]\d{9}$/)
    .withMessage('Invalid phone number format (use format: +919876543210 or 9876543210)'),
  body('contactDetails.email')
    .optional()
    .isEmail()
    .withMessage('Invalid email format')
    .normalizeEmail(),
  body('specialInstructions')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Special instructions cannot exceed 1000 characters')
];

// Validation rules for creating popular pooja
const validateCreatePopularPooja = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Title must be between 2 and 100 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ min: 10, max: 500 })
    .withMessage('Description must be between 10 and 500 characters'),
  body('image')
    .trim()
    .notEmpty()
    .withMessage('Image URL is required')
    .isURL()
    .withMessage('Please provide a valid image URL'),
  body('category')
    .notEmpty()
    .withMessage('Category is required')
    .isIn(['festival', 'daily', 'special', 'seasonal', 'wedding', 'griha-pravesh', 'navratri', 'diwali', 'karva-chauth'])
    .withMessage('Invalid category'),
  body('duration')
    .trim()
    .notEmpty()
    .withMessage('Duration is required')
    .isLength({ min: 1, max: 50 })
    .withMessage('Duration must be between 1 and 50 characters'),
  body('price.min')
    .notEmpty()
    .withMessage('Minimum price is required')
    .isNumeric()
    .withMessage('Minimum price must be a number')
    .custom((value) => {
      if (value < 0) {
        throw new Error('Minimum price cannot be negative');
      }
      return true;
    }),
  body('price.max')
    .notEmpty()
    .withMessage('Maximum price is required')
    .isNumeric()
    .withMessage('Maximum price must be a number')
    .custom((value, { req }) => {
      if (value < 0) {
        throw new Error('Maximum price cannot be negative');
      }
      if (req.body.price && value < req.body.price.min) {
        throw new Error('Maximum price cannot be less than minimum price');
      }
      return true;
    }),
  body('relatedPuja')
    .optional()
    .isMongoId()
    .withMessage('Related puja must be a valid ID'),
  body('benefits')
    .optional()
    .isArray()
    .withMessage('Benefits must be an array'),
  body('benefits.*')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Each benefit cannot exceed 200 characters'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('tags.*')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Each tag cannot exceed 50 characters'),
  body('occasion')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Occasion cannot exceed 100 characters'),
  body('isFeatured')
    .optional()
    .isBoolean()
    .withMessage('isFeatured must be a boolean'),
  body('displayOrder')
    .optional()
    .isNumeric()
    .withMessage('Display order must be a number'),
  body('availability.isAvailable')
    .optional()
    .isBoolean()
    .withMessage('Availability status must be a boolean')
];

// Validation rules for updating popular pooja
const validateUpdatePopularPooja = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Title must be between 2 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('Description must be between 10 and 500 characters'),
  body('image')
    .optional()
    .trim()
    .isURL()
    .withMessage('Please provide a valid image URL'),
  body('category')
    .optional()
    .isIn(['festival', 'daily', 'special', 'seasonal', 'wedding', 'griha-pravesh', 'navratri', 'diwali', 'karva-chauth'])
    .withMessage('Invalid category'),
  body('duration')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Duration must be between 1 and 50 characters'),
  body('price.min')
    .optional()
    .isNumeric()
    .withMessage('Minimum price must be a number')
    .custom((value) => {
      if (value < 0) {
        throw new Error('Minimum price cannot be negative');
      }
      return true;
    }),
  body('price.max')
    .optional()
    .isNumeric()
    .withMessage('Maximum price must be a number')
    .custom((value, { req }) => {
      if (value < 0) {
        throw new Error('Maximum price cannot be negative');
      }
      if (req.body.price && req.body.price.min && value < req.body.price.min) {
        throw new Error('Maximum price cannot be less than minimum price');
      }
      return true;
    }),
  body('relatedPuja')
    .optional()
    .isMongoId()
    .withMessage('Related puja must be a valid ID'),
  body('benefits')
    .optional()
    .isArray()
    .withMessage('Benefits must be an array'),
  body('benefits.*')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Each benefit cannot exceed 200 characters'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('tags.*')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Each tag cannot exceed 50 characters'),
  body('occasion')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Occasion cannot exceed 100 characters'),
  body('isFeatured')
    .optional()
    .isBoolean()
    .withMessage('isFeatured must be a boolean'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
  body('displayOrder')
    .optional()
    .isNumeric()
    .withMessage('Display order must be a number'),
  body('availability.isAvailable')
    .optional()
    .isBoolean()
    .withMessage('Availability status must be a boolean')
];

// Validation rules for creating featured post
const validateCreateFeaturedPost = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Title must be between 2 and 100 characters'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ min: 10, max: 500 })
    .withMessage('Description must be between 10 and 500 characters'),
  body('image')
    .trim()
    .notEmpty()
    .withMessage('Image URL is required')
    .isURL()
    .withMessage('Please provide a valid image URL'),
  body('category')
    .notEmpty()
    .withMessage('Category is required')
    .isIn(['puja', 'service', 'event', 'ritual', 'ceremony', 'festival', 'marriage', 'griha-pravesh', 'other'])
    .withMessage('Invalid category'),
  body('type')
    .optional()
    .isIn(['featured', 'trending', 'popular', 'seasonal', 'special'])
    .withMessage('Invalid type'),
  body('price.min')
    .notEmpty()
    .withMessage('Minimum price is required')
    .isNumeric()
    .withMessage('Minimum price must be a number')
    .custom((value) => {
      if (value < 0) {
        throw new Error('Minimum price cannot be negative');
      }
      return true;
    }),
  body('price.max')
    .notEmpty()
    .withMessage('Maximum price is required')
    .isNumeric()
    .withMessage('Maximum price must be a number')
    .custom((value, { req }) => {
      if (value < 0) {
        throw new Error('Maximum price cannot be negative');
      }
      if (req.body.price && value < req.body.price.min) {
        throw new Error('Maximum price cannot be less than minimum price');
      }
      return true;
    }),
  body('relatedService')
    .optional()
    .isMongoId()
    .withMessage('Related service must be a valid ID'),
  body('relatedPuja')
    .optional()
    .isMongoId()
    .withMessage('Related puja must be a valid ID'),
  body('highlights')
    .optional()
    .isArray()
    .withMessage('Highlights must be an array'),
  body('highlights.*')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Each highlight cannot exceed 100 characters'),
  body('benefits')
    .optional()
    .isArray()
    .withMessage('Benefits must be an array'),
  body('benefits.*')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Each benefit cannot exceed 200 characters'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('tags.*')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Each tag cannot exceed 50 characters'),
  body('duration')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Duration cannot exceed 50 characters'),
  body('location')
    .optional()
    .isIn(['home', 'temple', 'both'])
    .withMessage('Location must be home, temple, or both'),
  body('isFeatured')
    .optional()
    .isBoolean()
    .withMessage('isFeatured must be a boolean'),
  body('isPromoted')
    .optional()
    .isBoolean()
    .withMessage('isPromoted must be a boolean'),
  body('displayOrder')
    .optional()
    .isNumeric()
    .withMessage('Display order must be a number')
];

// Validation rules for updating featured post
const validateUpdateFeaturedPost = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Title must be between 2 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('Description must be between 10 and 500 characters'),
  body('image')
    .optional()
    .trim()
    .isURL()
    .withMessage('Please provide a valid image URL'),
  body('category')
    .optional()
    .isIn(['puja', 'service', 'event', 'ritual', 'ceremony', 'festival', 'marriage', 'griha-pravesh', 'other'])
    .withMessage('Invalid category'),
  body('type')
    .optional()
    .isIn(['featured', 'trending', 'popular', 'seasonal', 'special'])
    .withMessage('Invalid type'),
  body('price.min')
    .optional()
    .isNumeric()
    .withMessage('Minimum price must be a number')
    .custom((value) => {
      if (value < 0) {
        throw new Error('Minimum price cannot be negative');
      }
      return true;
    }),
  body('price.max')
    .optional()
    .isNumeric()
    .withMessage('Maximum price must be a number')
    .custom((value, { req }) => {
      if (value < 0) {
        throw new Error('Maximum price cannot be negative');
      }
      if (req.body.price && req.body.price.min && value < req.body.price.min) {
        throw new Error('Maximum price cannot be less than minimum price');
      }
      return true;
    }),
  body('relatedService')
    .optional()
    .isMongoId()
    .withMessage('Related service must be a valid ID'),
  body('relatedPuja')
    .optional()
    .isMongoId()
    .withMessage('Related puja must be a valid ID'),
  body('highlights')
    .optional()
    .isArray()
    .withMessage('Highlights must be an array'),
  body('benefits')
    .optional()
    .isArray()
    .withMessage('Benefits must be an array'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('location')
    .optional()
    .isIn(['home', 'temple', 'both'])
    .withMessage('Location must be home, temple, or both'),
  body('isFeatured')
    .optional()
    .isBoolean()
    .withMessage('isFeatured must be a boolean'),
  body('isPromoted')
    .optional()
    .isBoolean()
    .withMessage('isPromoted must be a boolean'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean'),
  body('displayOrder')
    .optional()
    .isNumeric()
    .withMessage('Display order must be a number')
];

// Validation rules for updating profile
const validateUpdateProfile = [
  body('fullName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Full name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Full name should only contain letters and spaces'),
  body('email')
    .optional()
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('phone')
    .optional()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Please enter a valid 10-digit phone number'),
  body('password')
    .optional()
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  body('currentPassword')
    .if(body('password').exists())
    .notEmpty()
    .withMessage('Current password is required when updating password')
];

module.exports = {
  validateSendOtp,
  validateVerifyOtp,
  validateSignup,
  validateLogin,
  validateCreateService,
  validateUpdateService,
  validateCreatePuja,
  validateUpdatePuja,
  validateCreateBooking,
  validateCreatePopularPooja,
  validateUpdatePopularPooja,
  validateCreateFeaturedPost,
  validateUpdateFeaturedPost,
  validateUpdateProfile
};