// Middleware to preprocess form-data for Popular Poojas
const preprocessPopularPoojaFormData = (req, res, next) => {
  try {
    console.log('Original request body:', req.body);
    
    const processed = { ...req.body };
    
    // Handle price object
    if (processed['price.min'] || processed['price.max'] || processed['price.currency']) {
      processed.price = {
        ...(processed['price.min'] && { min: Number(processed['price.min']) }),
        ...(processed['price.max'] && { max: Number(processed['price.max']) }),
        ...(processed['price.currency'] && { currency: processed['price.currency'] })
      };
      
      // Clean up flat fields
      delete processed['price.min'];
      delete processed['price.max'];
      delete processed['price.currency'];
    }
    
    // Handle rating object
    if (processed['rating.average'] || processed['rating.count']) {
      processed.rating = {
        ...(processed['rating.average'] && { average: Number(processed['rating.average']) }),
        ...(processed['rating.count'] && { count: Number(processed['rating.count']) })
      };
      
      // Clean up flat fields
      delete processed['rating.average'];
      delete processed['rating.count'];
    }
    
    // Handle availability object
    if (processed['availability.isAvailable'] || 
        processed['availability.seasonalAvailability[0].season'] || 
        processed['availability.seasonalAvailability[0].months']) {
      
      processed.availability = {};
      
      if (processed['availability.isAvailable']) {
        processed.availability.isAvailable = processed['availability.isAvailable'] === 'true';
        delete processed['availability.isAvailable'];
      }
      
      // Handle seasonal availability (basic implementation)
      if (processed['availability.seasonalAvailability[0].season']) {
        processed.availability.seasonalAvailability = [{
          season: processed['availability.seasonalAvailability[0].season'],
          months: []
        }];
        
        // Collect all months
        Object.keys(processed).forEach(key => {
          if (key.startsWith('availability.seasonalAvailability[0].months')) {
            const month = Number(processed[key]);
            if (!isNaN(month)) {
              processed.availability.seasonalAvailability[0].months.push(month);
            }
            delete processed[key];
          }
        });
        
        delete processed['availability.seasonalAvailability[0].season'];
      }
    }
    
    // Convert numeric fields
    if (processed.popularityScore) {
      processed.popularityScore = Number(processed.popularityScore);
    }
    
    if (processed.bookingCount) {
      processed.bookingCount = Number(processed.bookingCount);
    }
    
    if (processed.displayOrder) {
      processed.displayOrder = Number(processed.displayOrder);
    }
    
    // Convert boolean fields
    if (processed.isActive !== undefined) {
      processed.isActive = processed.isActive === 'true';
    }
    
    if (processed.isFeatured !== undefined) {
      processed.isFeatured = processed.isFeatured === 'true';
    }
    
    // Handle arrays - benefits and tags are already handled by multer as arrays
    
    console.log('Processed request body:', processed);
    req.body = processed;
    next();
    
  } catch (error) {
    console.error('Form data preprocessing error:', error);
    res.status(400).json({
      success: false,
      message: 'Error processing form data',
      error: error.message
    });
  }
};

module.exports = { preprocessPopularPoojaFormData };