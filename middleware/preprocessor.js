// Middleware to preprocess form-data before validation
const preprocessFormData = (req, res, next) => {
  // Helper function to process form-data arrays
  const processFormDataArrays = (data) => {
    const processed = { ...data };
    
    // Convert comma-separated strings to arrays for these fields
    const arrayFields = ['images', 'features', 'requirements', 'tags', 'materials', 'procedures', 'benefits'];
    
    arrayFields.forEach(field => {
      if (processed[field]) {
        if (typeof processed[field] === 'string') {
          // Split by comma and clean up
          processed[field] = processed[field].split(',').map(item => item.trim()).filter(item => item);
        }
      }
    });
    
    // Convert string boolean to actual boolean
    if (processed.availability !== undefined) {
      if (typeof processed.availability === 'string') {
        processed.availability = processed.availability === 'true';
      }
    }
    
    // Convert isPopular string to boolean
    if (processed.isPopular !== undefined) {
      if (typeof processed.isPopular === 'string') {
        processed.isPopular = processed.isPopular === 'true';
      }
    }
    
    // Convert string numbers to numbers
    if (processed.price !== undefined) {
      if (typeof processed.price === 'string') {
        processed.price = parseFloat(processed.price);
      }
    }
    
    // Handle duration object for pujas
    if (processed.durationHours !== undefined || processed.durationMinutes !== undefined) {
      processed.duration = {};
      if (processed.durationHours !== undefined) {
        processed.duration.hours = parseFloat(processed.durationHours);
        delete processed.durationHours;
      }
      if (processed.durationMinutes !== undefined) {
        processed.duration.minutes = parseFloat(processed.durationMinutes);
        delete processed.durationMinutes;
      }
    }
    
    // Convert simple arrays to object arrays for puja model
    if (processed.materials && Array.isArray(processed.materials)) {
      processed.materials = processed.materials.map((item, index) => ({
        name: item,
        quantity: '1 piece',
        isOptional: false
      }));
    }
    
    if (processed.procedures && Array.isArray(processed.procedures)) {
      processed.procedures = processed.procedures.map((item, index) => ({
        step: index + 1,
        description: item,
        duration: '10 minutes'
      }));
    }
    
    // Keep benefits as simple array (model supports it)
    
    // Handle booking-specific nested objects
    if (processed.bookingDate && processed.bookingTime) {
      processed.bookingDetails = {
        date: processed.bookingDate,
        time: processed.bookingTime,
        location: {
          type: processed.locationType || 'home',
          address: {
            city: processed.city,
            state: processed.state,
            pincode: processed.pincode,
            street: processed.street,
            landmark: processed.landmark
          }
        }
      };
      // Clean up flat fields
      delete processed.bookingDate;
      delete processed.bookingTime;
      delete processed.locationType;
      delete processed.city;
      delete processed.state;
      delete processed.pincode;
      delete processed.street;
      delete processed.landmark;
    }
    
    // Handle contact details
    if (processed.phone || processed.email) {
      processed.contactDetails = {
        phone: processed.phone,
        email: processed.email
      };
      delete processed.phone;
      delete processed.email;
    }
    
    // Handle selected samagri
    if (processed.selectedSamagriIds && processed.selectedSamagriQuantities) {
      const ids = processed.selectedSamagriIds.split(',');
      const quantities = processed.selectedSamagriQuantities.split(',');
      processed.selectedSamagri = ids.map((id, index) => ({
        samagriId: id.trim(),
        quantity: parseInt(quantities[index]) || 1
      }));
      delete processed.selectedSamagriIds;
      delete processed.selectedSamagriQuantities;
    }
    
    return processed;
  };

  // Process the request body
  req.body = processFormDataArrays(req.body);
  
  next();
};

module.exports = { preprocessFormData };