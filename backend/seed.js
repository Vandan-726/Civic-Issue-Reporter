require('dotenv').config();
const bcrypt = require('bcryptjs');
const { db } = require('./config/firebase');

async function deleteCollection(collectionPath) {
  if (!db) return;
  const snapshot = await db.collection(collectionPath).get();
  if (snapshot.size === 0) return;
  const batch = db.batch();
  snapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
  });
  await batch.commit();
}

async function seed() {
  if (!db) {
    console.error('Firebase not configured. Please add firebaseServiceAccountKey.json');
    process.exit(1);
  }

  console.log('Starting Firestore database seeding...');

  try {
    console.log('Clearing existing collections...');
    await deleteCollection('users');
    await deleteCollection('departments');
    await deleteCollection('issue_categories');
    await deleteCollection('issues');
    await deleteCollection('status_updates');

    // Seed admin user
    console.log('Seeding admin user...');
    const adminPassword = bcrypt.hashSync('admin123', 10);
    const adminRef = await db.collection('users').add({
      email: 'admin@civic.gov',
      password: adminPassword,
      name: 'System Admin',
      role: 'admin',
      createdAt: new Date().toISOString()
    });
    console.log('Admin user created (email: admin@civic.gov, password: admin123)');

    // Seed departments
    console.log('Seeding departments...');
    const departments = [
      { name: 'Public Works', description: 'Roads, infrastructure, and utilities', email: 'publicworks@civic.gov' },
      { name: 'Sanitation', description: 'Waste management and cleanliness', email: 'sanitation@civic.gov' },
      { name: 'Parks & Recreation', description: 'Parks, gardens, and recreational facilities', email: 'parks@civic.gov' },
      { name: 'Transportation', description: 'Traffic and public transport', email: 'transport@civic.gov' },
      { name: 'Electricity', description: 'Street lights and electrical infrastructure', email: 'electricity@civic.gov' }
    ];

    const deptRefs = {};
    for (const dept of departments) {
      const ref = await db.collection('departments').add(dept);
      deptRefs[dept.name] = { id: ref.id, name: dept.name };
    }

    // Seed categories
    console.log('Seeding categories...');
    const categories = [
      { name: 'Pothole', department: 'Public Works', description: 'Road surface damage' },
      { name: 'Street Light', department: 'Electricity', description: 'Malfunctioning or broken street lights' },
      { name: 'Garbage Overflow', department: 'Sanitation', description: 'Overflowing trash bins or illegal dumping' },
      { name: 'Water Leakage', department: 'Public Works', description: 'Water pipe leaks or hydrant issues' },
      { name: 'Traffic Signal', department: 'Transportation', description: 'Broken or malfunctioning traffic signals' },
      { name: 'Park Maintenance', department: 'Parks & Recreation', description: 'Park cleanliness or equipment issues' },
      { name: 'Graffiti', department: 'Sanitation', description: 'Vandalism and graffiti removal' },
      { name: 'Sidewalk Damage', department: 'Public Works', description: 'Broken or dangerous sidewalks' },
      { name: 'Dead Animal', department: 'Sanitation', description: 'Dead animal removal' },
      { name: 'Noise Complaint', department: 'Public Works', description: 'Excessive noise from construction or other sources' }
    ];

    const catRefs = {};
    for (const cat of categories) {
      const dept = deptRefs[cat.department];
      if (dept) {
        const ref = await db.collection('issue_categories').add({
          name: cat.name,
          department_id: dept.id,
          department_name: dept.name,
          description: cat.description
        });
        catRefs[cat.name] = { id: ref.id, name: cat.name, department_id: dept.id, department_name: dept.name };
      }
    }

    // Create some sample issues
    console.log('Seeding issues...');
    const sampleIssues = [
      {
        title: 'Large pothole on Main Street',
        description: 'There is a dangerous pothole near the intersection of Main St and 5th Avenue. It is causing damage to vehicles.',
        category: 'Pothole',
        latitude: 23.3441,
        longitude: 85.3096,
        address: 'Main Street & 5th Avenue, Ranchi',
        status: 'pending',
        priority: 'high'
      },
      {
        title: 'Street light not working',
        description: 'The street light in front of house #45 on Park Road has been out for a week.',
        category: 'Street Light',
        latitude: 23.3525,
        longitude: 85.3240,
        address: '45 Park Road, Ranchi',
        status: 'acknowledged',
        priority: 'normal'
      },
      {
        title: 'Garbage bins overflowing',
        description: 'The community garbage bins near the market have not been cleared for days and are overflowing.',
        category: 'Garbage Overflow',
        latitude: 23.3555,
        longitude: 85.3330,
        address: 'Central Market, Ranchi',
        status: 'in-progress',
        priority: 'high'
      }
    ];

    for (const issue of sampleIssues) {
      const cat = catRefs[issue.category];
      if (cat) {
        const issueRef = await db.collection('issues').add({
          title: issue.title,
          description: issue.description,
          category_id: cat.id,
          category_name: cat.name,
          department_id: cat.department_id,
          department_name: cat.department_name,
          user_id: null,
          reporter_name: 'Anonymous',
          latitude: issue.latitude,
          longitude: issue.longitude,
          address: issue.address,
          status: issue.status,
          priority: issue.priority,
          image_path: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          resolved_at: null
        });

        // Add status update
        await db.collection('status_updates').add({
          issue_id: issueRef.id,
          status: issue.status,
          notes: 'Initial status',
          updated_by: null,
          created_at: new Date().toISOString()
        });
      }
    }

    console.log('Sample issues created');
    console.log('\nSeeding complete!');
    console.log('You can now start the server with: npm start');
    process.exit(0);
  } catch (err) {
    console.error('Error during seeding:', err);
    process.exit(1);
  }
}

seed();
