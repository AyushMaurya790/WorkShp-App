// utils/fixIndexes.js
const mongoose = require('mongoose');

async function fixUserIndexes() {
  try {
    const db = mongoose.connection.db;
    const indexes = await db.collection('users').indexes();

    console.log('\n📋 Existing Indexes:');
    console.table(indexes.map(i => ({ name: i.name, key: JSON.stringify(i.key) })));

    // Step 1: Find old email_1 index
    const emailIndex = indexes.find(i => i.name === 'email_1');
    if (emailIndex) {
      console.log('⚠️  Found old email_1 index, dropping...');
      await db.collection('users').dropIndex('email_1');
      console.log('✅ Dropped old email_1 index.');
    } else {
      console.log('ℹ️  No old email_1 index found.');
    }

    // Step 2: Create sparse unique index on email
    console.log('🔧 Creating new sparse unique index on email...');
    await db.collection('users').createIndex(
      { email: 1 },
      { unique: true, sparse: true }
    );
    console.log('✅ Sparse unique index created successfully.');

    // Step 3: Show final indexes
    const updatedIndexes = await db.collection('users').indexes();
    console.log('\n📋 Updated Indexes:');
    console.table(updatedIndexes.map(i => ({ name: i.name, key: JSON.stringify(i.key) })));

    console.log('\n🎉 Index fix completed successfully!');
  } catch (err) {
    console.error('❌ Index fix error:', err.message);
  }
}

module.exports = fixUserIndexes;
