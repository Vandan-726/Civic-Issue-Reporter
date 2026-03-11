import React from 'react';
import { Link } from 'react-router-dom';

function CitizenHome() {
  return (
    <div>
      <div className="hero">
        <h1>Welcome to Civic Issue Reporter</h1>
        <p>Report civic issues in your community and track their resolution</p>
      </div>

      <div className="container">
        <div className="feature-grid">
          <div className="feature-card">
            <h3>📸 Report Issues</h3>
            <p>Easily report civic issues like potholes, broken streetlights, or overflowing garbage bins with photos and location.</p>
            <Link to="/report" className="btn btn-primary" style={{marginTop: '1rem', display: 'inline-block'}}>
              Report Now
            </Link>
          </div>

          <div className="feature-card">
            <h3>📍 Location Tracking</h3>
            <p>Automatically capture location details or manually enter the address of the issue for accurate reporting.</p>
          </div>

          <div className="feature-card">
            <h3>🔍 Track Progress</h3>
            <p>Monitor the status of your reported issues and receive updates as they're being resolved.</p>
            <Link to="/track" className="btn btn-primary" style={{marginTop: '1rem', display: 'inline-block'}}>
              Track Issue
            </Link>
          </div>

          <div className="feature-card">
            <h3>🏛️ Government Response</h3>
            <p>Issues are automatically routed to the appropriate department for quick resolution.</p>
          </div>

          <div className="feature-card">
            <h3>📊 Transparency</h3>
            <p>View statistics and metrics about issue resolution in your area.</p>
          </div>

          <div className="feature-card">
            <h3>🤝 Community Impact</h3>
            <p>Join your community in making your city cleaner, safer, and better for everyone.</p>
          </div>
        </div>

        <div className="card" style={{marginTop: '3rem', textAlign: 'center'}}>
          <h2>How It Works</h2>
          <ol style={{textAlign: 'left', maxWidth: '600px', margin: '2rem auto', lineHeight: '2'}}>
            <li>Spot a civic issue in your area</li>
            <li>Take a photo and describe the problem</li>
            <li>Submit the report with location details</li>
            <li>Receive a tracking ID for your issue</li>
            <li>Track the progress as authorities work on it</li>
            <li>Get notified when the issue is resolved</li>
          </ol>
        </div>
      </div>
    </div>
  );
}

export default CitizenHome;
