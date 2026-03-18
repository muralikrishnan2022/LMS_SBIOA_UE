require('dotenv').config();
const knex = require('knex');
const bcrypt = require('bcryptjs');

const db = knex({
  client: 'pg',
  connection: {
    connectionString: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: false,
    },
  },
  pool: {
    min: 0,
    max: 5,
    afterCreate: (conn, done) => {
      conn.query('SET statement_timeout TO 10000;', (err) => {
        done(err, conn);
      });
    },
  },
});

async function initDB() {

  // USERS TABLE
  const hasUsers = await db.schema.hasTable('users');
  if (!hasUsers) {
    await db.schema.createTable('users', t => {
      t.increments('id').primary();
      t.string('name').notNullable();
      t.string('phone').notNullable();
      t.string('block').notNullable();
      t.string('flat').notNullable();
      t.string('user_id').unique().notNullable();
      t.string('password').notNullable();
      t.string('role').defaultTo('member');
      t.string('status').defaultTo('active');
      t.timestamp('created_at').defaultTo(db.fn.now());
    });
  }

  // CATEGORIES TABLE
  const hasCats = await db.schema.hasTable('categories');
  if (!hasCats) {
    await db.schema.createTable('categories', t => {
      t.increments('id').primary();
      t.string('name').unique().notNullable();
      t.string('code').unique().notNullable();
      t.string('description');
      t.timestamp('created_at').defaultTo(db.fn.now());
    });
  }

  // BOOK COUNTER TABLE
  const hasCounter = await db.schema.hasTable('book_counter');
  if (!hasCounter) {
    await db.schema.createTable('book_counter', t => {
      t.integer('category_id')
        .primary()
        .references('id')
        .inTable('categories')
        .onDelete('CASCADE');
      t.integer('counter').defaultTo(0);
    });
  }

  // BOOKS TABLE
  const hasBooks = await db.schema.hasTable('books');
  if (!hasBooks) {
    await db.schema.createTable('books', t => {
      t.increments('id').primary();
      t.string('book_id').unique().notNullable();
      t.string('title').notNullable();
      t.string('author').notNullable();
      t.string('isbn');
      t.integer('category_id')
        .notNullable()
        .references('id')
        .inTable('categories')
        .onDelete('CASCADE');
      t.string('publisher');
      t.integer('year');
      t.integer('total_copies').defaultTo(1);
      t.integer('available_copies').defaultTo(1);
      t.string('shelf_location');
      t.text('description');
      t.timestamp('created_at').defaultTo(db.fn.now());
      t.timestamp('updated_at').defaultTo(db.fn.now());
    });
  }

  // ISSUES TABLE
  const hasIssues = await db.schema.hasTable('issues');
  if (!hasIssues) {
    await db.schema.createTable('issues', t => {
      t.increments('id').primary();
      t.integer('book_id')
        .notNullable()
        .references('id')
        .inTable('books')
        .onDelete('CASCADE');
      t.integer('user_id')
        .notNullable()
        .references('id')
        .inTable('users')
        .onDelete('CASCADE');
      t.timestamp('issue_date').defaultTo(db.fn.now());
      t.timestamp('due_date').notNullable();
      t.timestamp('return_date');
      t.string('status').defaultTo('issued');
      t.integer('issued_by');
      t.integer('returned_to');
      t.decimal('fine_amount', 10, 2).defaultTo(0);
      t.text('notes');
    });
  }

  // Seed categories
  const catCount = await db('categories').count('id as cnt').first();

  if (parseInt(catCount.cnt) === 0) {

    const categories = [
      { name: 'Science & Technology', code: 'SCI' },
      { name: 'Fiction', code: 'FIC' },
      { name: 'History', code: 'HIS' },
      { name: 'Mathematics', code: 'MAT' },
      { name: 'Medicine & Health', code: 'MED' },
      { name: 'Philosophy', code: 'PHI' },
      { name: 'Computer Science', code: 'CSC' },
      { name: 'Arts & Literature', code: 'ART' },
      { name: 'Business & Economics', code: 'BUS' },
      { name: 'Law', code: 'LAW' },
      { name: 'Psychology', code: 'PSY' },
      { name: 'Reference', code: 'REF' }
    ];

    await db('categories').insert(categories);

    const allCats = await db('categories').select('id');

    for (const cat of allCats) {
      await db('book_counter').insert({
        category_id: cat.id,
        counter: 0
      });
    }
  }

  // Seed ADMIN user
  const adminExists = await db('users')
    .where({ user_id: 'ADMIN-001' })
    .first();

  if (!adminExists) {
    const hash = bcrypt.hashSync('Admin@123', 10);

    await db('users').insert({
      name: 'Library Admin',
      phone: '9999999999',
      block: 'ADMIN',
      flat: '001',
      user_id: 'ADMIN-001',
      password: hash,
      role: 'admin'
    });
  }

  // Seed MEMBER user
  const memberExists = await db('users')
    .where({ user_id: 'A-101-MEMBER' })
    .first();

  if (!memberExists) {
    const hash = bcrypt.hashSync('Member@123', 10);

    await db('users').insert({
      name: 'John Member',
      phone: '8888888888',
      block: 'A',
      flat: '101',
      user_id: 'A-101-MEMBER',
      password: hash,
      role: 'member'
    });
  }

  // Seed books
  const bookCount = await db('books').count('id as cnt').first();

  if (parseInt(bookCount.cnt) === 0) {
    await seedSampleBooks();
  }

  console.log('Database initialized successfully');
}

async function seedSampleBooks() {

  const cats = await db('categories').select('id', 'code');

  const catMap = {};
  for (const c of cats) {
    catMap[c.code] = c.id;
  }

  const sampleBooks = [
    { title: 'Clean Code', author: 'Robert C. Martin', code: 'CSC', copies: 5 },
    { title: 'Design Patterns', author: 'Gang of Four', code: 'CSC', copies: 3 },
    { title: '1984', author: 'George Orwell', code: 'FIC', copies: 4 },
    { title: 'Sapiens', author: 'Yuval Noah Harari', code: 'HIS', copies: 3 },
    { title: 'Thinking Fast and Slow', author: 'Daniel Kahneman', code: 'PSY', copies: 3 }
  ];

  for (const b of sampleBooks) {

    const catId = catMap[b.code];

    await db('book_counter')
      .where({ category_id: catId })
      .increment('counter', 1);

    const row = await db('book_counter')
      .where({ category_id: catId })
      .first();

    const bookId = `${b.code}-${String(row.counter).padStart(4, '0')}`;

    await db('books').insert({
      book_id: bookId,
      title: b.title,
      author: b.author,
      category_id: catId,
      total_copies: b.copies,
      available_copies: b.copies
    });
  }

  console.log('Seeded sample books');
}

module.exports = { db, initDB };