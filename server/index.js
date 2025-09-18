#!/usr/bin/env node

// Load environment variables from .env file
require('dotenv').config();

// Main server entry point
const app = require('./api');
const db = require('./database');

async function startServer() {
  try {
    // Initialize MongoDB database
    await db.initializeDatabase();
    console.log('Database initialized successfully');

    // Start the API server
    const PORT = process.env.PORT || 3001;
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 API server running on port ${PORT}`);
      console.log(`🍃 Database connected to: ${process.env.MONGODB_URI ? 'MongoDB' : 'Local MongoDB'}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Shutting down server...');
  try {
    await db.closeConnection();
    console.log('MongoDB connection closed');
    process.exit(0);
  } catch (error) {
    console.error('Error during shutdown:', error);
    process.exit(1);
  }
});

process.on('SIGTERM', async () => {
  console.log('\n🛑 SIGTERM received, shutting down server...');
  try {
    await db.closeConnection();
    console.log('MongoDB connection closed');
    process.exit(0);
  } catch (error) {
    console.error('Error during shutdown:', error);
    process.exit(1);
  }
});

if (require.main === module) {
  startServer();
}