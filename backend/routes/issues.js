const express = require('express');
const { authenticate, requireAdmin } = require('../middleware');

const FINE_PER_DAY = 1.00;

module.exports = (db) => {

  const router = express.Router();

  /* =====================================================
     USER BORROW HISTORY
  ===================================================== */

  router.get('/user/:id/history', authenticate, requireAdmin, async (req, res) => {

    try {

      const history = await db('issues as i')
        .join('books as b', 'i.book_id', 'b.id')
        .leftJoin('users as u', 'i.user_id', 'u.id')
        .select(
          'i.id',
          'b.book_id',
          'b.title',
          'b.author',
          'u.name as member_name',
          'u.user_id as member_user_id',
          'i.issue_date',
          'i.due_date',
          'i.return_date',
          'i.status'
        )
        .where('i.user_id', req.params.id)
        .orderBy('i.issue_date', 'desc');

      res.json(history);

    } catch (e) {

      res.status(500).json({ error: e.message });

    }

  });


  /* =====================================================
     DASHBOARD
  ===================================================== */

  router.get('/stats/dashboard', authenticate, requireAdmin, async (req, res) => {

    try {

      const totalBooks = (await db('books').count('id as cnt').first()).cnt;

      const totalCopies = (await db('books').sum('total_copies as cnt').first()).cnt || 0;

      const availableCopies = (await db('books').sum('available_copies as cnt').first()).cnt || 0;

      const activeIssues = (await db('issues')
        .where({ status: 'issued' })
        .count('id as cnt')
        .first()).cnt;

      const overdueIssues = (await db('issues')
        .where({ status: 'issued' })
        .where('due_date', '<', new Date().toISOString())
        .count('id as cnt')
        .first()).cnt;

      const totalMembers = (await db('users')
        .where({ role: 'member' })
        .count('id as cnt')
        .first()).cnt;

      const totalFines = (await db('issues')
        .where({ status: 'returned' })
        .sum('fine_amount as total')
        .first()).total || 0;

      const recentIssues = await db('issues as i')
        .join('books as b', 'i.book_id', 'b.id')
        .leftJoin('users as u', 'i.user_id', 'u.id')
        .select(
          'i.id',
          'b.title',
          'b.book_id as book_code',
          'u.name as member_name',
          'u.user_id as member_user_id',
          'i.issue_date',
          'i.due_date',
          'i.status'
        )
        .orderBy('i.issue_date', 'desc')
        .limit(5);

      const categoryStats = await db('categories as c')
        .leftJoin('books as b', 'c.id', 'b.category_id')
        .select(
          'c.name',
          'c.code',
          db.raw('COUNT(b.id) as book_count'),
          db.raw('SUM(b.available_copies) as available')
        )
        .groupBy('c.id')
        .orderBy('book_count', 'desc');

      res.json({
        totalBooks,
        totalCopies,
        availableCopies,
        activeIssues,
        overdueIssues,
        totalMembers,
        totalFines,
        recentIssues,
        categoryStats
      });

    } catch (e) {

      res.status(500).json({ error: e.message });

    }

  });


  /* =====================================================
     ISSUE BOOK
  ===================================================== */

  router.post('/issue', authenticate, requireAdmin, async (req, res) => {

    try {

      const { book_id, user_id, due_days = 14, notes } = req.body;

      if (!book_id || !user_id)
        return res.status(400).json({ error: 'book_id and user_id required' });

      const book = await db('books')
        .where('id', book_id)
        .orWhere('book_id', book_id)
        .first();

      if (!book)
        return res.status(404).json({ error: 'Book not found' });

      if (book.available_copies < 1)
        return res.status(400).json({ error: 'No copies available' });

      const user = await db('users')
        .where('user_id', user_id)
        .orWhere('id', user_id)
        .first();

      if (!user)
        return res.status(404).json({ error: 'User not found' });

      if (user.status !== 'active')
        return res.status(400).json({ error: 'User account is inactive' });

      const alreadyIssued = await db('issues')
        .where({
          book_id: book.id,
          user_id: user.id,
          status: 'issued'
        })
        .first();

      if (alreadyIssued)
        return res.status(400).json({ error: 'User already has this book issued' });

      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + parseInt(due_days));

      const [id] = await db('issues').insert({
        book_id: book.id,
        user_id: user.id,
        due_date: dueDate.toISOString(),
        status: 'issued',
        issued_by: req.user.id,
        notes: notes || null
      });

      await db('books')
        .where({ id: book.id })
        .decrement('available_copies', 1);

      const issue = await db('issues as i')
        .join('books as b', 'i.book_id', 'b.id')
        .leftJoin('users as u', 'i.user_id', 'u.id')
        .select(
          'i.*',
          'b.title',
          'b.book_id as book_code',
          'u.name as member_name',
          'u.user_id as member_user_id'
        )
        .where('i.id', id)
        .first();

      res.status(201).json(issue);

    } catch (e) {

      res.status(500).json({ error: e.message });

    }

  });


  /* =====================================================
     RETURN BOOK
  ===================================================== */

  router.post('/return/:issueId', authenticate, requireAdmin, async (req, res) => {

    try {

      const issue = await db('issues')
        .where({
          id: req.params.issueId,
          status: 'issued'
        })
        .first();

      if (!issue)
        return res.status(404).json({ error: 'Active issue not found' });

      const now = new Date();
      const due = new Date(issue.due_date);

      let fine = 0;

      if (now > due) {

        const daysLate = Math.ceil((now - due) / (1000 * 60 * 60 * 24));
        fine = daysLate * FINE_PER_DAY;

      }

      await db('issues')
        .where({ id: issue.id })
        .update({
          status: 'returned',
          return_date: now.toISOString(),
          returned_to: req.user.id,
          fine_amount: fine
        });

      await db('books')
        .where({ id: issue.book_id })
        .increment('available_copies', 1);

      const updated = await db('issues as i')
        .join('books as b', 'i.book_id', 'b.id')
        .leftJoin('users as u', 'i.user_id', 'u.id')
        .select(
          'i.*',
          'b.title',
          'b.book_id as book_code',
          'u.name as member_name',
          'u.user_id as member_user_id'
        )
        .where('i.id', issue.id)
        .first();

      res.json({
        ...updated,
        days_late: fine > 0 ? Math.round(fine / FINE_PER_DAY) : 0
      });

    } catch (e) {

      res.status(500).json({ error: e.message });

    }

  });


  /* =====================================================
     LIST ISSUES
  ===================================================== */

  router.get('/', authenticate, async (req, res) => {

    try {

      const { status = '', user_id, page = 1, limit = 20 } = req.query;

      const offset = (parseInt(page) - 1) * parseInt(limit);

      let query = db('issues as i')
        .join('books as b', 'i.book_id', 'b.id')
        .leftJoin('users as u', 'i.user_id', 'u.id')
        .leftJoin('users as ab', 'i.issued_by', 'ab.id')
        .select(
          'i.*',
          'b.title',
          'b.book_id as book_code',
          'b.author',
          'u.name as member_name',
          'u.user_id as member_user_id',
          'ab.name as issued_by_name'
        );

      let countQuery = db('issues as i')
        .join('books as b', 'i.book_id', 'b.id')
        .leftJoin('users as u', 'i.user_id', 'u.id')
        .count('i.id as total');

      if (req.user.role !== 'admin') {

        query = query.where('i.user_id', req.user.id);
        countQuery = countQuery.where('i.user_id', req.user.id);

      } else if (user_id) {

        query = query.where('i.user_id', parseInt(user_id));
        countQuery = countQuery.where('i.user_id', parseInt(user_id));

      }

      if (status) {

        query = query.where('i.status', status);
        countQuery = countQuery.where('i.status', status);

      }

      const [{ total }] = await countQuery;

      const issues = await query
        .orderBy('i.issue_date', 'desc')
        .limit(parseInt(limit))
        .offset(offset);

      res.json({
        issues,
        total: parseInt(total),
        page: parseInt(page),
        limit: parseInt(limit)
      });

    } catch (e) {

      res.status(500).json({ error: e.message });

    }

  });

  return router;

};
