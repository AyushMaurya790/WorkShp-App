const Pandit = require('../models/Pandit');
const User = require('../models/User');

// Middleware to automatically create a pandit profile if one doesn't exist
const autoCreatePanditProfile = async (req, res, next) => {
  try {
    // Only apply this middleware to pandit routes and for pandit users (not admins)
    if (req.user.role === 'pandit') {
      // Check if pandit profile exists for this user
      let pandit = await Pandit.findOne({ user: req.user.id });
      
      // If no pandit profile exists, create one automatically from user data
      if (!pandit) {
        // Get the user data
        const user = await User.findById(req.user.id);
        if (user) {
          // Create pandit profile with user data
          pandit = await Pandit.create({
            user: req.user.id,
            displayName: user.fullName || 'Pandit',
            specialization: ['all'],
            experience: { years: 0, description: 'New pandit' },
            languages: ['Hindi'],
            location: {
              city: 'Delhi',
              state: 'Delhi',
              serviceAreas: ['Delhi']
            },
            availability: { 
              isAvailable: true, 
              workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] 
            },
            pricing: { baseCharge: 1000, travelCharge: 0, currency: 'INR' },
            bio: 'Experienced pandit ready to serve you',
            isVerified: false,
            isActive: true
          });
          
          console.log(`Auto-created pandit profile for user ${user.fullName || user.email}`);
        }
      }
    }
    
    // Continue to the next middleware/route handler
    next();
  } catch (error) {
    console.error('Auto-create pandit profile error:', error);
    // Even if there's an error creating the profile, we still continue
    // The individual route handlers will handle the case where no profile exists
    next();
  }
};

module.exports = autoCreatePanditProfile;