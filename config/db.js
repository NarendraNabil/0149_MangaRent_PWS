const db = require('../models');

async function connectDatabase() {
  try {
    await db.sequelize.authenticate();
    console.log('Database PostgreSQL connected successfully.');

    const syncOptions =
      process.env.DB_SYNC_ALTER === 'true' ? { alter: true } : {};
    await db.sequelize.sync(syncOptions);
    console.log('Database synchronized.');
  } catch (err) {
    console.error('Database connection failed:', err.message);
    throw err;
  }
}

module.exports = connectDatabase;
