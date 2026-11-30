import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { slotLabel, isValidDateString } from '../utils/validation.js';

const router = Router();
router.use(requireAuth);

async function stats(userId, start, end) {
  const result = await pool.query(
    `SELECT COUNT(*)::int AS count, MIN(value)::int AS lowest, MAX(value)::int AS highest,
            ROUND(AVG(value)::numeric, 1)::float AS average
     FROM readings WHERE user_id = $1 AND reading_date >= $2 AND reading_date <= $3`,
    [userId, start, end]
  );
  const row = result.rows[0];
  return {
    count: row.count,
    lowest: row.lowest,
    highest: row.highest,
    average: row.average
  };
}

router.get('/', async (req, res, next) => {
  try {
    const now = new Date();
    const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const date = req.query.date || localToday;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ message: 'Please provide a valid date in YYYY-MM-DD format.' });
    if (!isValidDateString(date)) return res.status(400).json({ message: 'Please provide a valid date.' });
    // Parse as a local calendar date, not a UTC timestamp.
    const [year, month, day] = date.split('-').map(Number);
    const d = new Date(year, month - 1, day);

    const monthStart = `${date.slice(0, 7)}-01`;
    const prev = new Date(d.getFullYear(), d.getMonth() - 1, 1);
    const previousStart = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}-01`;
    const previousEnd = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}-${String(new Date(prev.getFullYear(), prev.getMonth() + 1, 0).getDate()).padStart(2, '0')}`;

    const [daily, monthToDate, previousMonth, readings] = await Promise.all([
      stats(req.user.id, date, date),
      stats(req.user.id, monthStart, date),
      stats(req.user.id, previousStart, previousEnd),
      pool.query(
        `SELECT id, reading_date::text AS date, slot, value
         FROM readings WHERE user_id = $1 AND reading_date = $2
         ORDER BY CASE slot WHEN 'morning' THEN 1 WHEN 'after_breakfast' THEN 2
           WHEN 'after_lunch' THEN 3 ELSE 4 END`,
        [req.user.id, date]
      )
    ]);
    res.json({
      selectedDate: date,
      daily,
      monthToDate: { ...monthToDate, start: monthStart, end: date },
      previousMonth: { ...previousMonth, start: previousStart, end: previousEnd },
      readings: readings.rows.map(row => ({ ...row, value: Number(row.value), slot_label: slotLabel(row.slot) }))
    });
  } catch (err) { next(err); }
});

export default router;
