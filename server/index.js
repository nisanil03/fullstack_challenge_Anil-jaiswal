import mongoose from 'mongoose';
import dotenv from 'dotenv';
import app from './app.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    if (err.message.includes('auth')) {
      console.error(
        'MongoDB login failed. Check MONGO_URI username/password in server/.env and Atlas Database Access.'
      );
    }
    process.exit(1);
  }
};

start();
