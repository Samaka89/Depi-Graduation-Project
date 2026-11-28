import dotenv from 'dotenv';
dotenv.config();
export const config = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/gaya_loop',
  jwtSecret: process.env.JWT_SECRET,
  clientOrigin: process.env.CLIENT_ORIGIN || '*'
};
if (!config.jwtSecret) throw new Error('JWT_SECRET is required. Copy .env.example to .env and set a secret.');
