require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const { seedDatabaseIfEmpty } = require('./seed');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    let mongoUri = process.env.MONGO_URI;

    if (process.env.USE_MEMORY_DB === 'true') {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongod = await MongoMemoryServer.create();
      mongoUri = mongod.getUri();
      console.log('Running with in-memory MongoDB instance');
    }

    await connectDB(mongoUri);
    console.log('MongoDB connected successfully');

    if (process.env.USE_MEMORY_DB === 'true') {
      await seedDatabaseIfEmpty();
    }

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
