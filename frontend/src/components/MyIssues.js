import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

function MyIssues() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { token, user } = useAuth();

  useEffect(() => {
    if (token) {
      fetchMyIssues();
    } else {
      setLoading(false);
      setError('You must be logged in to view your issues.');
    }
  }, [token]);

  const fetchMyIssues = async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://localhost:5000/api/issues', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setIssues(response.data);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch issues:', err);
      setError('Failed to fetch your issue history.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      'pending': 'status-pending',
      'acknowledged': 'status-acknowledged',
      'in-progress': 'status-in-progress',
      'resolved': 'status-resolved',
      'closed': 'status-closed'
    };
    return colors[status] || '';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="container">
      <div className="card">
        <h2>My Reported Issues</h2>
        <p style={{color: '#7f8c8d', marginBottom: '2rem'}}>
          View the history and status of all civic issues you have reported.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <p>Loading your issues...</p>
        ) : issues.length === 0 ? (
          <p>You haven't reported any issues yet.</p>
        ) : (
          <div style={{ display: 'grid', gap: '2rem' }}>
            {issues.map(issue => (
              <div key={issue.id} style={{
                background: '#f8f9fa',
                padding: '1.5rem',
                borderRadius: '8px',
                border: '1px solid #e9ecef'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <div>
                    <h3 style={{ margin: '0 0 0.5rem 0' }}>{issue.title}</h3>
                    <div style={{ color: '#7f8c8d', fontSize: '0.9rem' }}>
                      <strong>Tracking ID:</strong> ISS-{issue.id}<br/>
                      <strong>Reported On:</strong> {formatDate(issue.created_at)}
                    </div>
                  </div>
                  <span className={`status-badge ${getStatusColor(issue.status)}`}>
                    {issue.status.replace('-', ' ').toUpperCase()}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <strong>Category:</strong> {issue.category_name}
                  </div>
                  <div>
                    <strong>Department:</strong> {issue.department_name}
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <strong>Description:</strong> {issue.description}
                  </div>
                  {issue.address && (
                    <div style={{ gridColumn: '1 / -1' }}>
                      <strong>Location:</strong> {issue.address}
                    </div>
                  )}
                </div>

                {/* Images Section */}
                {(issue.image_path || issue.resolution_image_path) && (
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                    {issue.image_path && (
                      <div style={{ flex: 1 }}>
                        <strong>Your Photo:</strong>
                        <img 
                          src={`http://localhost:5000/uploads/${issue.image_path}`} 
                          alt="Reported Issue" 
                          style={{ width: '100%', borderRadius: '4px', marginTop: '0.5rem' }}
                        />
                      </div>
                    )}
                    {issue.resolution_image_path && (
                      <div style={{ flex: 1 }}>
                        <strong>Resolution Photo (Admin):</strong>
                        <img 
                          src={`http://localhost:5000/uploads/${issue.resolution_image_path}`} 
                          alt="Resolved Issue" 
                          style={{ width: '100%', borderRadius: '4px', marginTop: '0.5rem', border: '2px solid #27ae60' }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default MyIssues;
