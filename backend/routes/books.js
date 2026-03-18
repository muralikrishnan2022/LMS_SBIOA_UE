const express = require('express');
const { authenticate, requireAdmin } = require('../middleware');

module.exports = (db) => {
  const router = express.Router();

  // IMPORTANT: specific routes must come before /:id
  router.get('/meta/categories', authenticate, async (req, res) => {
    try {
      const cats = await db('categories as c')
        .leftJoin('books as b', 'c.id', 'b.category_id')
        .select('c.*', db.raw('COUNT(b.id) as book_count'), db.raw('SUM(b.available_copies) as available'))
        .groupBy('c.id')
        .orderBy('c.name');
      res.json(cats);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  router.post('/meta/categories', authenticate, requireAdmin, async (req, res) => {
    try {
      const { name, code, description } = req.body;
      if (!name || !code) return res.status(400).json({ error: 'Name and code required' });
      const upperCode = code.toUpperCase();
      const [id] = await db('categories').insert({ name, code: upperCode, description: description || null });
      await db('book_counter').insert({ category_id: id, counter: 0 });
      res.status(201).json({ id, name, code: upperCode, description });
    } catch (e) {
      if (e.message.includes('UNIQUE')) return res.status(409).json({ error: 'Category name or code already exists' });
      res.status(500).json({ error: e.message });
    }
  });

  router.get('/', authenticate, async (req, res) => {
    try {
      const { search = '', category = '', page = 1, limit = 20, available } = req.query;
      const offset = (parseInt(page) - 1) * parseInt(limit);

      let query = db('books as b').join('categories as c', 'b.category_id', 'c.id')
        .select('b.*', 'c.name as category_name', 'c.code as category_code');
      let countQuery = db('books as b').join('categories as c', 'b.category_id', 'c.id').count('b.id as total');

      if (search) {
        const s = `%${search}%`;
        query = query.where(function() {
          this.where('b.title', 'like', s).orWhere('b.author', 'like', s).orWhere('b.book_id', 'like', s).orWhere('b.isbn', 'like', s);
        });
        countQuery = countQuery.where(function() {
          this.where('b.title', 'like', s).orWhere('b.author', 'like', s).orWhere('b.book_id', 'like', s).orWhere('b.isbn', 'like', s);
        });
      }
      if (category) { query = query.where('b.category_id', parseInt(category)); countQuery = countQuery.where('b.category_id', parseInt(category)); }
      if (available === 'true') { query = query.where('b.available_copies', '>', 0); countQuery = countQuery.where('b.available_copies', '>', 0); }

      const [{ total }] = await countQuery;
      const books = await query.orderBy('b.created_at', 'desc').limit(parseInt(limit)).offset(offset);
      res.json({ books, total: parseInt(total), page: parseInt(page), limit: parseInt(limit) });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  router.get('/:id', authenticate, async (req, res) => {
    try {
      const book = await db('books as b').join('categories as c', 'b.category_id', 'c.id')
        .select('b.*', 'c.name as category_name', 'c.code as category_code')
        .where('b.id', req.params.id).orWhere('b.book_id', req.params.id).first();
      if (!book) return res.status(404).json({ error: 'Book not found' });
      res.json(book);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  router.post('/', authenticate, requireAdmin, async (req, res) => {
    try {
      const { title, author, isbn, category_id, publisher, year, total_copies = 1, shelf_location, description } = req.body;
      if (!title || !author || !category_id) return res.status(400).json({ error: 'Title, author, category required' });
      const cat = await db('categories').where({ id: parseInt(category_id) }).first();
      if (!cat) return res.status(400).json({ error: 'Invalid category' });

      await db('book_counter').where({ category_id: cat.id }).increment('counter', 1);
      const row = await db('book_counter').where({ category_id: cat.id }).first();
      const bookId = `${cat.code}-${String(row.counter).padStart(4, '0')}`;

      const [id] = await db('books').insert({
        book_id: bookId, title, author, isbn: isbn || null, category_id: cat.id,
        publisher: publisher || null, year: year || null,
        total_copies: parseInt(total_copies), available_copies: parseInt(total_copies),
        shelf_location: shelf_location || null, description: description || null
      });
      const book = await db('books as b').join('categories as c', 'b.category_id', 'c.id')
        .select('b.*', 'c.name as category_name').where('b.id', id).first();
      res.status(201).json(book);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  router.put('/:id', authenticate, requireAdmin, async (req, res) => {
    try {
      const book = await db('books').where('id', req.params.id).orWhere('book_id', req.params.id).first();
      if (!book) return res.status(404).json({ error: 'Book not found' });
      const { title, author, isbn, category_id, publisher, year, total_copies, shelf_location, description } = req.body;

      let newAvailable = book.available_copies;
      if (total_copies !== undefined) {
        newAvailable = Math.max(0, book.available_copies + (parseInt(total_copies) - book.total_copies));
      }

      await db('books').where({ id: book.id }).update({
        title: title || book.title, author: author || book.author,
        isbn: isbn !== undefined ? isbn : book.isbn,
        category_id: category_id || book.category_id,
        publisher: publisher !== undefined ? publisher : book.publisher,
        year: year !== undefined ? year : book.year,
        total_copies: total_copies !== undefined ? parseInt(total_copies) : book.total_copies,
        available_copies: newAvailable,
        shelf_location: shelf_location !== undefined ? shelf_location : book.shelf_location,
        description: description !== undefined ? description : book.description,
        updated_at: new Date().toISOString()
      });

      const updated = await db('books as b').join('categories as c', 'b.category_id', 'c.id')
        .select('b.*', 'c.name as category_name').where('b.id', book.id).first();
      res.json(updated);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
    try {
      const book = await db('books').where('id', req.params.id).orWhere('book_id', req.params.id).first();
      if (!book) return res.status(404).json({ error: 'Book not found' });
      const activeIssues = await db('issues').where({ book_id: book.id, status: 'issued' }).count('id as cnt').first();
      if (parseInt(activeIssues.cnt) > 0) return res.status(400).json({ error: 'Cannot delete book with active issues' });
      await db('books').where({ id: book.id }).delete();
      res.json({ message: 'Book deleted' });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  return router;
};
