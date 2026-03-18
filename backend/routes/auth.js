const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { authenticate, requireAdmin, JWT_SECRET } = require('../middleware');

/* Generate User ID like: A-203-MURAL */
function generateUserId(name, block, flat) {

  const cleanName = name
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .slice(0, 5);

  return `${block.toUpperCase()}-${flat}-${cleanName}`;
}

module.exports = (db) => {

  const router = express.Router();

  /* =====================================================
     PUBLIC SIGNUP
  ===================================================== */

  router.post('/signup', async (req, res) => {

    try {

      const { name, phone, block, flat, password } = req.body;

      if (!name || !phone || !block || !flat || !password) {
        return res.status(400).json({
          error: 'Name, phone, block, flat and password required'
        });
      }

      if (!/^[0-9]{10}$/.test(phone)) {
        return res.status(400).json({
          error: 'Valid 10 digit phone number required'
        });
      }

      if (password.length < 6) {
        return res.status(400).json({
          error: 'Password must be at least 6 characters'
        });
      }

      const userId = generateUserId(name, block, flat);

      const exists = await db('users')
        .where({ user_id: userId })
        .first();

      if (exists) {
        return res.status(409).json({
          error: 'User already exists for this flat'
        });
      }

      const hash = bcrypt.hashSync(password, 10);

      await db('users').insert({
        name,
        phone,
        block,
        flat,
        user_id: userId,
        password: hash,
        role: 'member',
        status: 'active'
      });

      res.status(201).json({
        message: 'Account created successfully',
        userId
      });

    } catch (e) {

      res.status(500).json({ error: e.message });

    }

  });


  /* =====================================================
     LOGIN
  ===================================================== */

  router.post('/login', async (req, res) => {

    try {

      const { userId, password } = req.body;

      if (!userId || !password) {
        return res.status(400).json({
          error: 'User ID and password required'
        });
      }

      const user = await db('users')
        .where({ user_id: userId })
        .first();

      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      if (user.status === 'inactive') {
        return res.status(403).json({
          error: 'User account is inactive'
        });
      }

      const valid = bcrypt.compareSync(password, user.password);

      if (!valid) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = jwt.sign(
        {
          id: user.id,
          name: user.name,
          userId: user.user_id,
          role: user.role
        },
        JWT_SECRET,
        { expiresIn: '8h' }
      );

      res.json({
        token,
        user: {
          id: user.id,
          name: user.name,
          phone: user.phone,
          userId: user.user_id,
          block: user.block,
          flat: user.flat,
          role: user.role
        }
      });

    } catch (e) {

      res.status(500).json({ error: e.message });

    }

  });


  /* =====================================================
     ADMIN REGISTER USER
  ===================================================== */

  router.post('/register', authenticate, requireAdmin, async (req, res) => {

    try {

      const { name, phone, block, flat, password, role = 'member' } = req.body;

      if (!name || !phone || !block || !flat || !password) {
        return res.status(400).json({
          error: 'Name, phone, block, flat, password required'
        });
      }

      if (!/^[0-9]{10}$/.test(phone)) {
        return res.status(400).json({
          error: 'Valid 10 digit phone number required'
        });
      }

      if (!['admin', 'member'].includes(role)) {
        return res.status(400).json({ error: 'Invalid role' });
      }

      const userId = generateUserId(name, block, flat);

      const exists = await db('users')
        .where({ user_id: userId })
        .first();

      if (exists) {
        return res.status(409).json({ error: 'User already exists' });
      }

      const hash = bcrypt.hashSync(password, 10);

      await db('users').insert({
        name,
        phone,
        block,
        flat,
        user_id: userId,
        password: hash,
        role,
        status: 'active'
      });

      res.status(201).json({
        message: 'User created',
        userId
      });

    } catch (e) {

      res.status(500).json({ error: e.message });

    }

  });


  /* =====================================================
     LIST USERS
  ===================================================== */

  router.get('/users', authenticate, requireAdmin, async (req, res) => {

    try {

      const users = await db('users')
        .where(function () {
          this.where({ status: 'active' }).orWhereNull('status');
        })
        .select(
          'id',
          'name',
          'user_id',
          'phone',
          'block',
          'flat',
          'role',
          'status',
          'created_at'
        )
        .orderBy('created_at', 'desc');

      res.json(users);

    } catch (e) {

      res.status(500).json({ error: e.message });

    }

  });


  /* =====================================================
     UPDATE USER
  ===================================================== */

  router.put('/users/:id', authenticate, requireAdmin, async (req, res) => {

    try {

      const { name, phone, block, flat, role, password } = req.body;

      const user = await db('users')
        .where({ id: req.params.id })
        .first();

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const update = {
        name: name || user.name,
        phone: phone || user.phone,
        block: block || user.block,
        flat: flat || user.flat,
        role: role || user.role,
        password: password ? bcrypt.hashSync(password, 10) : user.password
      };

      await db('users')
        .where({ id: req.params.id })
        .update(update);

      res.json({ message: 'User updated' });

    } catch (e) {

      res.status(500).json({ error: e.message });

    }

  });


  /* =====================================================
     DELETE USER (SOFT DELETE)
  ===================================================== */

  router.delete('/users/:id', authenticate, requireAdmin, async (req, res) => {

    try {

      if (parseInt(req.params.id) === req.user.id) {
        return res.status(400).json({
          error: 'Cannot delete yourself'
        });
      }

      await db('users')
        .where({ id: req.params.id })
        .update({ status: 'inactive' });

      res.json({
        message: 'User is not currently a resident of SBIOA UE!'
      });

    } catch (e) {

      res.status(500).json({ error: e.message });

    }

  });


  /* =====================================================
     RESET PASSWORD
  ===================================================== */

  router.put('/reset-password/:id', authenticate, requireAdmin, async (req, res) => {

    try {

      const { newPassword } = req.body;

      if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({
          error: 'Password must be at least 6 characters'
        });
      }

      const user = await db('users')
        .where({ id: req.params.id })
        .first();

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const hash = bcrypt.hashSync(newPassword, 10);

      await db('users')
        .where({ id: req.params.id })
        .update({ password: hash });

      res.json({ message: 'Password reset successfully' });

    } catch (e) {

      res.status(500).json({ error: e.message });

    }

  });


  /* =====================================================
     GET OWN PROFILE
  ===================================================== */

  router.get('/me', authenticate, async (req, res) => {

    try {

      const user = await db('users')
        .select(
          'id',
          'name',
          'phone',
          'user_id',
          'block',
          'flat',
          'role',
          'created_at'
        )
        .where({ id: req.user.id })
        .first();

      res.json(user);

    } catch (e) {

      res.status(500).json({ error: e.message });

    }

  });

  return router;

};
