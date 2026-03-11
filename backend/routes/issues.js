const express = require('express');
const multer = require('multer');
const path = require('path');
const { body, validationResult } = require('express-validator');
const { db } = require('../config/firebase');
const { authMiddleware, adminMiddleware, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb('Error: Images Only!');
    }
  }
});

// Create new issue
router.post('/', 
  upload.single('image'),
  [
    body('title').notEmpty().withMessage('Title is required'),
    body('description').notEmpty().withMessage('Description is required'),
    body('category_id').notEmpty().withMessage('Category is required'),
  ],
  optionalAuth,
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    if (!db) return res.status(500).json({ error: 'Firebase not configured properly' });

    const { title, description, category_id, latitude, longitude, address } = req.body;
    const image_path = req.file ? req.file.filename : null;
    const user_id = req.user ? req.user.id : null;
    let reporter_name = 'Anonymous';

    if (user_id) {
        try {
            const userDoc = await db.collection('users').doc(user_id).get();
            if (userDoc.exists) {
                reporter_name = userDoc.data().name;
            }
        } catch (err) {
            console.error(err);
        }
    }

    try {
      // Get category and department info to denormalize
      const categoryDoc = await db.collection('issue_categories').doc(category_id).get();
      if (!categoryDoc.exists) {
        return res.status(400).json({ error: 'Invalid category' });
      }

      const categoryData = categoryDoc.data();

      // Ensure proper numeric parsing for lat/long if provided
      const parsedLat = latitude ? parseFloat(latitude) : null;
      const parsedLng = longitude ? parseFloat(longitude) : null;

      const newIssue = {
        title,
        description,
        category_id,
        category_name: categoryData.name,
        department_id: categoryData.department_id,
        department_name: categoryData.department_name || '',
        user_id,
        reporter_name,
        latitude: parsedLat,
        longitude: parsedLng,
        address: address || null,
        image_path,
        status: 'pending',
        priority: 'normal',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        resolved_at: null
      };

      const docRef = await db.collection('issues').add(newIssue);

      // Add initial status update
      await db.collection('status_updates').add({
        issue_id: docRef.id,
        status: 'pending',
        notes: 'Issue reported',
        updated_by: user_id || null,
        created_at: new Date().toISOString()
      });

      res.status(201).json({ 
        id: docRef.id, 
        message: 'Issue reported successfully',
        trackingId: `ISS-${docRef.id}`
      });
    } catch (err) {
      console.error('Create issue error:', err);
      res.status(500).json({ error: 'Failed to create issue' });
    }
  }
);

// Get all issues with filters
router.get('/', optionalAuth, async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Firebase not configured properly' });
  
  const { status, category_id, department_id, priority, limit = 100 } = req.query;
  const user_id = req.user ? req.user.id : null;
  const isAdmin = req.user && req.user.role === 'admin';

  try {
    const snapshot = await db.collection('issues').get();
    let issues = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // In-memory filtering (to avoid requiring complex composite indexes in Firestore)
    if (!isAdmin && user_id) {
      issues = issues.filter(i => i.user_id === user_id || !i.user_id);
    }
    if (status) issues = issues.filter(i => i.status === status);
    if (category_id) issues = issues.filter(i => i.category_id === category_id);
    if (department_id) issues = issues.filter(i => i.department_id === department_id);
    if (priority) issues = issues.filter(i => i.priority === priority);

    // Sort by created_at DESC
    issues.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    
    // Limit
    issues = issues.slice(0, parseInt(limit));

    res.json(issues);
  } catch (err) {
    console.error('Error fetching issues:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// Get single issue
router.get('/:id', optionalAuth, async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Firebase not configured properly' });

  const { id } = req.params;
  const user_id = req.user ? req.user.id : null;
  const isAdmin = req.user && req.user.role === 'admin';

  try {
    const docRef = await db.collection('issues').doc(id).get();
    if (!docRef.exists) {
      return res.status(404).json({ error: 'Issue not found' });
    }

    const issue = { id: docRef.id, ...docRef.data() };

    // Check authorization
    if (!isAdmin && issue.user_id && issue.user_id !== user_id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get status history
    const updatesSnapshot = await db.collection('status_updates')
      .where('issue_id', '==', id)
      .get();
      
    let updates = updatesSnapshot.docs.map(updateDoc => ({ id: updateDoc.id, ...updateDoc.data() }));
    updates.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    // Get user names for the status updates
    for (let update of updates) {
      if (update.updated_by) {
        try {
          const userDoc = await db.collection('users').doc(update.updated_by).get();
          if (userDoc.exists) {
            update.updated_by_name = userDoc.data().name;
          }
        } catch(e) {}
      } else {
        update.updated_by_name = 'System/Anonymous';
      }
    }

    issue.statusHistory = updates;
    res.json(issue);
  } catch (err) {
    console.error('Error fetching issue:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// Update issue status (admin only)
router.put('/:id/status', authMiddleware, adminMiddleware, 
  upload.single('resolution_image'),
  [
    body('status').isIn(['pending', 'acknowledged', 'in-progress', 'resolved', 'closed'])
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.error('Validation errors:', errors.array());
      return res.status(400).json({ error: 'Validation failed: ' + errors.array().map(e => e.msg).join(', ') });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'A working image is required to update the status.' });
    }

    if (!db) return res.status(500).json({ error: 'Firebase not configured properly' });

    const { id } = req.params;
    const { status, notes } = req.body;
    const resolution_image_path = req.file.filename;

    try {
      const issueRef = db.collection('issues').doc(id);
      const issueDoc = await issueRef.get();
      if (!issueDoc.exists) return res.status(404).json({ error: 'Issue not found' });

      const updateData = {
        status,
        resolution_image_path,
        updated_at: new Date().toISOString()
      };

      if (['resolved', 'closed'].includes(status)) {
        updateData.resolved_at = new Date().toISOString();
      }

      await issueRef.update(updateData);

      await db.collection('status_updates').add({
        issue_id: id,
        status,
        notes: notes || '',
        resolution_image_path,
        updated_by: req.user.id,
        created_at: new Date().toISOString()
      });

      res.json({ message: 'Status updated successfully' });
    } catch (err) {
      console.error('Error updating status:', err);
      res.status(500).json({ error: 'Failed to update issue: ' + err.message });
    }
  }
);

// Update issue priority (admin only)
router.put('/:id/priority', authMiddleware, adminMiddleware, 
  body('priority').isIn(['low', 'normal', 'high', 'urgent']),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    if (!db) return res.status(500).json({ error: 'Firebase not configured properly' });

    const { id } = req.params;
    const { priority } = req.body;

    try {
      const issueRef = db.collection('issues').doc(id);
      const issueDoc = await issueRef.get();
      if (!issueDoc.exists) return res.status(404).json({ error: 'Issue not found' });

      await issueRef.update({
        priority,
        updated_at: new Date().toISOString()
      });

      res.json({ message: 'Priority updated successfully' });
    } catch (err) {
      console.error('Error updating priority:', err);
      res.status(500).json({ error: 'Failed to update priority' });
    }
  }
);

// Assign issue to department (admin only)
router.put('/:id/assign', authMiddleware, adminMiddleware,
  body('department_id').notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    if (!db) return res.status(500).json({ error: 'Firebase not configured properly' });

    const { id } = req.params;
    const { department_id } = req.body;

    try {
      const issueRef = db.collection('issues').doc(id);
      const issueDoc = await issueRef.get();
      if (!issueDoc.exists) return res.status(404).json({ error: 'Issue not found' });

      const deptDoc = await db.collection('departments').doc(department_id).get();
      if (!deptDoc.exists) return res.status(400).json({ error: 'Department not found' });

      await issueRef.update({
        department_id,
        department_name: deptDoc.data().name,
        updated_at: new Date().toISOString()
      });

      res.json({ message: 'Issue assigned successfully' });
    } catch (err) {
      console.error('Error assigning issue:', err);
      res.status(500).json({ error: 'Failed to assign issue' });
    }
  }
);

module.exports = router;
