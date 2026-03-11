import React, { useState } from 'react';
import axios from 'axios';

function TrackIssue() {
  const [trackingId, setTrackingId] = useState('');
  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!trackingId) return;

    setLoading(true);
    setError(null);
    setIssue(null);

    // Extract ID from tracking ID
    // Firestore IDs are alphanumeric. Our app creates tracking IDs like: ISS-AbCdEfGhIjKlMnOpQrSt
    const id = trackingId.startsWith('ISS-') ? trackingId.substring(4) : trackingId;

    try {
      const response = await axios.get(`http://localhost:5000/api/issues/${id}`);
      setIssue(response.data);
    } catch (err) {
      if (err.response?.status === 404) {
        setError('Issue not found. Please check your tracking ID.');
      } else {
        setError('Failed to fetch issue details. Please try again.');
      }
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
        <h2>Track Your Issue</h2>
        <p style={{color: '#7f8c8d', marginBottom: '2rem'}}>
          Enter your tracking ID to check the status of your reported issue
        </p>

        <form onSubmit={handleSearch}>
          <div className="form-group">
            <label htmlFor="trackingId">Tracking ID</label>
            <input
              type="text"
              id="trackingId"
              className="form-control"
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
              placeholder="e.g., ISS-000001"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Searching...' : 'Track Issue'}
          </button>
        </form>

        {error && <div className="alert alert-error" style={{marginTop: '2rem'}}>{error}</div>}

        {issue && (
          <div style={{marginTop: '2rem'}}>
            <h3>Issue Details</h3>
            <div style={{background: '#f8f9fa', padding: '1.5rem', borderRadius: '8px', marginTop: '1rem'}}>
              <div style={{marginBottom: '1rem'}}>
                <strong>Title:</strong> {issue.title}
              </div>
              <div style={{marginBottom: '1rem'}}>
                <strong>Category:</strong> {issue.category_name}
              </div>
              <div style={{marginBottom: '1rem'}}>
                <strong>Department:</strong> {issue.department_name}
              </div>
              <div style={{marginBottom: '1rem'}}>
                <strong>Description:</strong> {issue.description}
              </div>
              {issue.address && (
                <div style={{marginBottom: '1rem'}}>
                  <strong>Location:</strong> {issue.address}
                </div>
              )}
              <div style={{marginBottom: '1rem'}}>
                <strong>Status:</strong> {' '}
                <span className={`status-badge ${getStatusColor(issue.status)}`}>
                  {issue.status.replace('-', ' ').toUpperCase()}
                </span>
              </div>
              <div style={{marginBottom: '1rem'}}>
                <strong>Priority:</strong> {' '}
                <span className={`priority-${issue.priority}`}>
                  {issue.priority.toUpperCase()}
                </span>
              </div>
              <div style={{marginBottom: '1rem'}}>
                <strong>Reported On:</strong> {formatDate(issue.created_at)}
              </div>
              {issue.resolved_at && (
                <div style={{marginBottom: '1rem'}}>
                  <strong>Resolved On:</strong> {formatDate(issue.resolved_at)}
                </div>
              )}
            </div>

            {issue.statusHistory && issue.statusHistory.length > 0 && (
              <>
                <h3 style={{marginTop: '2rem'}}>Status History</h3>
                <div style={{marginTop: '1rem'}}>
                  {issue.statusHistory.map((update, index) => (
                    <div key={update.id} style={{
                      background: index === 0 ? '#e3f2fd' : '#f8f9fa',
                      padding: '1rem',
                      borderRadius: '8px',
                      marginBottom: '0.5rem',
                      borderLeft: `4px solid ${index === 0 ? '#2196f3' : '#dee2e6'}`
                    }}>
                      <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem'}}>
                        <span className={`status-badge ${getStatusColor(update.status)}`}>
                          {update.status.replace('-', ' ').toUpperCase()}
                        </span>
                        <span style={{color: '#7f8c8d', fontSize: '0.9rem'}}>
                          {formatDate(update.created_at)}
                        </span>
                      </div>
                      {update.notes && (
                        <div style={{color: '#495057'}}>
                          {update.notes}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}

            {/* Images Section */}
            {(issue.image_path || issue.resolution_image_path) && (
              <div style={{marginTop: '2rem'}}>
                <h3>Photos</h3>
                <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                  {issue.image_path && (
                    <div style={{ flex: 1 }}>
                      <strong>Reported Photo:</strong>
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
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default TrackIssue;
