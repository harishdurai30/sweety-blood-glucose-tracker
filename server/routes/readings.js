import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { validateReading, slotLabel } from '../utils/validation.js';

const router = Router();
router.use(requireAuth);

function formatReading(row) {
  return { ...row, slot_label: slotLabel(row.slot), value: Number(row.value) };
}

router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10) || 20));
    const offset = (page - 1) * limit;
    const params = [req.user.id];
    let dateClause = '';
    if (req.query.date) {
      params.push(req.query.date);
      dateClause = ` AND reading_date = $${params.length}`;
    }
    const count = await pool.query(`SELECT COUNT(*) FROM readings WHERE user_id = $1${dateClause}`, params);
    params.push(limit, offset);
    const result = await pool.query(
      `SELECT id, reading_date::text AS date, slot, value
       FROM readings WHERE user_id = $1${dateClause}
       ORDER BY reading_date DESC, slot ASC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    res.json({
      readings: result.rows.map(formatReading),
      pagination: { page, limit, total: Number(count.rows[0].count), pages: Math.ceil(Number(count.rows[0].count) / limit) }
    });
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const error = validateReading(req.body);
    if (error) return res.status(400).json({ message: error });
    const value = Number(req.body.value);
    const duplicate = await pool.query(
      'SELECT 1 FROM readings WHERE user_id = $1 AND reading_date = $2 AND slot = $3',
      [req.user.id, req.body.date, req.body.slot]
    );
    if (duplicate.rowCount) return res.status(409).json({ message: `You already have a ${slotLabel(req.body.slot)} reading for this date.` });
    const total = await pool.query(
      'SELECT COUNT(*) FROM readings WHERE user_id = $1 AND reading_date = $2',
      [req.user.id, req.body.date]
    );
    if (Number(total.rows[0].count) >= 4) return res.status(409).json({ message: 'You can add only 4 readings per day.' });

    const result = await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, reading_date::text AS date, slot, value`,
      [req.user.id, req.body.date, req.body.slot, value]
    );
    res.status(201).json({ reading: formatReading(result.rows[0]) });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'A reading already exists for this time slot and date.' });
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const error = validateReading(req.body);
    if (error) return res.status(400).json({ message: error });
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return res.status(400).json({ message: 'Invalid reading ID.' });

    const existing = await pool.query('SELECT id FROM readings WHERE id = $1 AND user_id = $2', [id, req.user.id]);
    if (!existing.rowCount) return res.status(404).json({ message: 'Reading not found.' });

    const duplicate = await pool.query(
      'SELECT 1 FROM readings WHERE user_id = $1 AND reading_date = $2 AND slot = $3 AND id <> $4',
      [req.user.id, req.body.date, req.body.slot, id]
    );
    if (duplicate.rowCount) return res.status(409).json({ message: `You already have a ${slotLabel(req.body.slot)} reading for this date.` });

    const total = await pool.query(
      'SELECT COUNT(*) FROM readings WHERE user_id = $1 AND reading_date = $2 AND id <> $3',
      [req.user.id, req.body.date, id]
    );
    if (Number(total.rows[0].count) >= 4) return res.status(409).json({ message: 'You can add only 4 readings per day.' });

    const result = await pool.query(
      `UPDATE readings SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
       WHERE id = $4 AND user_id = $5
       RETURNING id, reading_date::text AS date, slot, value`,
      [req.body.date, req.body.slot, Number(req.body.value), id, req.user.id]
    );
    res.json({ reading: formatReading(result.rows[0]) });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'A reading already exists for this time slot and date.' });
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const result = await pool.query('DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id', [Number(req.params.id), req.user.id]);
    if (!result.rowCount) return res.status(404).json({ message: 'Reading not found.' });
    res.json({ message: 'Reading deleted successfully.' });
  } catch (err) { next(err); }
});

export default router;
