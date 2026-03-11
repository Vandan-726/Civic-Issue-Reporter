# 🏙️ Civic Issue Reporter 

[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-404D59?style=for-the-badge)](https://expressjs.com/)
[![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)

A modern, crowdsourced civic issue reporting and resolution system. This application empowers citizens to report local problems (like potholes, broken streetlights, or overflowing trash bins) directly to municipal authorities. Authorities have access to a centralized admin dashboard to track, manage, and resolve these issues efficiently, ensuring transparency and accountability in local governance.

## ✨ Features

### 👤 For Citizens
- **📸 Report Issues:** Submit civic issues complete with photos, category selection, and detailed descriptions.
- **📍 Automatic Location Capture:** Utilize GPS via the browser's Geolocation API for precise reporting coordinates.
- **🔍 Track Progress:** Monitor the real-time status of reported issues using a unique alphanumeric tracking ID.
- **📚 Issue History:** View a personalized history of all reported issues, complete with the original uploaded photo and the admin's resolution proof photo side-by-side.
- **🔐 Secure Authentication:** Create an account to securely save and manage your reports.

### 🛡️ For Administrators
- **📊 Interactive Dashboard:** View high-level statistics, performance metrics, and a summary of open vs. resolved issues.
- **🗺️ Live Heatmap:** Visualize all reported issues dynamically on an interactive Leaflet map.
- **🔧 Comprehensive Management:** Update status and priority levels seamlessly.
- **🖼️ Verified Resolutions:** *Mandatory* resolution image uploads ensure transparent proof-of-work when actively resolving an issue.
- **🎯 Smart Filtering:** Filter pending issues by status, department, and priority to streamline workflows.

## 🛠️ Tech Stack

### Frontend
- **Framework:** React.js
- **Routing:** React Router DOM
- **Maps:** Leaflet & React-Leaflet
- **HTTP Client:** Axios

### Backend
- **Framework:** Node.js with Express.js
- **Database:** Firebase Cloud Firestore (NoSQL)
- **Authentication:** JSON Web Tokens (JWT) & bcryptjs 
- **File Handling:** Multer (with dynamic 20MB file handling limits)

## 🚀 Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- A Firebase Project with Cloud Firestore enabled

### 1. Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install the required dependencies:
   ```bash
   npm install
   ```
3. Set up **Firebase**:
   - Go to your Firebase Console and generate a new private key for the Admin SDK.
   - Save the downloaded JSON file into the `backend/config/` directory.
   - Rename the file exactly to: `firebaseServiceAccountKey.json`.
4. Create a `.env` file in the `backend` directory with your JWT Secret:
   ```env
   JWT_SECRET=your_super_secret_jwt_key_here
   ```
5. Seed the database (Creates the admin user and dummy data):
   ```bash
   npm run seed
   ```
   *Note: Default admin credentials are `admin@civic.gov` / `admin123`*
6. Start the backend server:
   ```bash
   npm start
   ```
   *The API will run on http://localhost:5000*

### 2. Frontend Setup

1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install the required dependencies:
   ```bash
   npm install
   ```
3. Start the React development server:
   ```bash
   npm start
   ```
   *The frontend will run on http://localhost:3000*

## 📖 Usage Guide

1. **Citizen Flow:**
   - Register for an account or browse as a guest.
   - Click "Report Issue", capture your GPS location, upload a photo of the problem, and submit.
   - Copy the provided `ISS-...` Tracking ID.
2. **Admin Flow:**
   - Log in using the admin portal (`/admin`).
   - View the new issue dropping onto the map.
   - Click "Manage" to update the status.
   - Upload a "Working Image" as proof of resolution and hit update!
3. **Tracking Flow:**
   - The citizen can go to "My History" or "Track Issue" to see the admin's update alongside the resolution photo proof!

## 📄 License

This MVP was originally developed to demonstrate modern civic engagement solutions using React and Firebase. Feel free to fork and adapt for your local community needs!
