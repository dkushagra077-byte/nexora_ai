import 'dotenv/config';
import { createApp } from './app.js';

export default createApp({
  origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173',
  url: process.env.SUPABASE_URL,
  key: process.env.SUPABASE_PUBLISHABLE_KEY,
  geminiKey: process.env.GEMINI_API_KEY,
});
