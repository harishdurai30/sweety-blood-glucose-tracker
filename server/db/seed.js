import bcrypt from 'bcrypt';
import { pool } from './pool.js';

const demoEmail = 'demo@sweety.test';
const passwordHash = await bcrypt.hash('SweetyDemo123!', 12);

try {
  const userResult = await pool.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    ['Sweety Demo', demoEmail, passwordHash]
  );
  const userId = userResult.rows[0].id;
  await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);

  const today = new Date();
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const examples = [
    ['morning', 108],
    ['after_breakfast', 142],
    ['after_lunch', 136],
    ['after_dinner', 121]
  ];
  for (const [slot, value] of examples) {
    await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)`,
      [userId, date, slot, value]
    );
  }
  console.log(`Seed complete. Login: ${demoEmail} / SweetyDemo123!`);
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
