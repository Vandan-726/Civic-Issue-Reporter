const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { db } = require('../config/firebase');

const router = express.Router();

// User registration
router.post('/register',
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('name').isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    if (!db) return res.status(500).json({ error: 'Firebase not configured properly. Missing service account.' });

    const { email, password, name } = req.body;

    try {
      // Check if user already exists
      const usersRef = db.collection('users');
      const snapshot = await usersRef.where('email', '==', email).limit(1).get();

      if (!snapshot.empty) {
        return res.status(400).json({ error: 'User already exists with this email' });
      }

      // Hash password and create user
      const hashedPassword = bcrypt.hashSync(password, 10);
      const newUser = {
        email,
        password: hashedPassword,
        name,
        role: 'citizen',
        createdAt: new Date().toISOString()
      };

      const docRef = await usersRef.add(newUser);

      // Generate token for the new user
      const token = jwt.sign(
        { id: docRef.id, role: 'citizen', name: name },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
      );

      res.status(201).json({
        token,
        user: {
          id: docRef.id,
          name: name,
          email: email,
          role: 'citizen'
        },
        message: 'User registered successfully'
      });
    } catch (err) {
      console.error('Registration error:', err);
      res.status(500).json({ error: 'Failed to create user' });
    }
  }
);

// User/Admin login
router.post('/login',
  body('email').isEmail(),
  body('password').isLength({ min: 6 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    if (!db) return res.status(500).json({ error: 'Firebase not configured properly. Missing service account.' });

    const { email, password } = req.body;

    try {
      const usersRef = db.collection('users');
      const snapshot = await usersRef.where('email', '==', email).limit(1).get();

      if (snapshot.empty) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const userDoc = snapshot.docs[0];
      const user = userDoc.data();
      user.id = userDoc.id;

      const isMatch = bcrypt.compareSync(password, user.password);
      if (!isMatch) return res.status(401).json({ error: 'Invalid credentials' });

      const token = jwt.sign(
        { id: user.id, role: user.role, name: user.name }, 
        process.env.JWT_SECRET, 
        { expiresIn: '8h' }
      );
      
      res.json({ 
        token, 
        user: { id: user.id, name: user.name, role: user.role, email: user.email } 
      });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Database error' });
    }
  }
);

module.exports = router;
