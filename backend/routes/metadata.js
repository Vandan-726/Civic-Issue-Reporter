const express = require('express');
const { db } = require('../config/firebase');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all departments
router.get('/departments', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Firebase not properly configured' });
  try {
    const snapshot = await db.collection('departments').get();
    const departments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(departments);
  } catch (err) {
    console.error('Error fetching departments:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// Get all categories
router.get('/categories', async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Firebase not properly configured' });
  try {
    const snapshot = await db.collection('issue_categories').get();
    const categories = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(categories);
  } catch (err) {
    console.error('Error fetching categories:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

// Dashboard stats (admin only)
router.get('/dashboard/stats', authMiddleware, adminMiddleware, async (req, res) => {
  if (!db) return res.status(500).json({ error: 'Firebase not properly configured' });
  try {
    const stats = {
      statusCounts: [],
      priorityCounts: [],
      departmentCounts: [],
      recentIssues: [],
      metrics: {
        total_issues: 0,
        resolved_issues: 0,
        avg_resolution_hours: null
      }
    };

    const issuesSnapshot = await db.collection('issues').get();
    const issues = issuesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    
    // Total issues
    stats.metrics.total_issues = issues.length;

    // Status Counts & Resolved issues & Priority Counts & Department Counts
    const statusMap = {};
    const priorityMap = {};
    const departmentMap = {};
    let totalResolutionHours = 0;
    let resolvedCountWithDates = 0;

    issues.forEach(issue => {
      // Status
      statusMap[issue.status] = (statusMap[issue.status] || 0) + 1;
      
      if (['resolved', 'closed'].includes(issue.status)) {
        stats.metrics.resolved_issues++;
        
        if (issue.resolved_at && issue.created_at) {
          const resDate = new Date(issue.resolved_at);
          const creDate = new Date(issue.created_at);
          const diffHours = (resDate - creDate) / (1000 * 60 * 60);
          if (diffHours >= 0) {
            totalResolutionHours += diffHours;
            resolvedCountWithDates++;
          }
        }
      } else {
        // Priority for unresolved
        priorityMap[issue.priority] = (priorityMap[issue.priority] || 0) + 1;
      }

      // Department
      const deptName = issue.department_name || 'Unassigned';
      departmentMap[deptName] = (departmentMap[deptName] || 0) + 1;
    });

    // Formatting counts
    stats.statusCounts = Object.keys(statusMap).map(status => ({ status, count: statusMap[status] }));
    stats.priorityCounts = Object.keys(priorityMap).map(priority => ({ priority, count: priorityMap[priority] }));
    stats.departmentCounts = Object.keys(departmentMap).map(department => ({ department, count: departmentMap[department] }));

    if (resolvedCountWithDates > 0) {
      stats.metrics.avg_resolution_hours = totalResolutionHours / resolvedCountWithDates;
    }

    // Recent Issues (sort by createdAt descending)
    stats.recentIssues = [...issues].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 10);

    res.json(stats);
  } catch (err) {
    console.error('Error fetching dashboard stats:', err);
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;
