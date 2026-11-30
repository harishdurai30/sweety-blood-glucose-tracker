import dotenv from 'dotenv';
dotenv.config();
import app from './app.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be set and at least 32 characters long.');
  process.exit(1);
}
const port = Number(process.env.PORT || 5000);
app.listen(port, () => console.log(`Sweety API listening on port ${port}`));
