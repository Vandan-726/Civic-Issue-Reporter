import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [issues, setIssues] = useState([]);
  const [filters, setFilters] = useState({
    status: '',
    department_id: '',
    priority: ''
  });
  const [departments, setDepartments] = useState([]);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [updateStatus, setUpdateStatus] = useState('');
  const [updateNotes, setUpdateNotes] = useState('');
  const [resolutionImage, setResolutionImage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/admin');
      return;
    }

    // Set axios default header
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

    fetchDashboardData();
    fetchDepartments();
  }, [navigate]);

  useEffect(() => {
    fetchIssues();
  }, [filters]);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/dashboard/stats');
      setStats(response.data);
    } catch (err) {
      console.error('Failed to fetch dashboard stats:', err);
    }
  };

  const fetchDepartments = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/departments');
      setDepartments(response.data);
    } catch (err) {
      console.error('Failed to fetch departments:', err);
    }
  };

  const fetchIssues = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.department_id) params.append('department_id', filters.department_id);
      if (filters.priority) params.append('priority', filters.priority);

      const response = await axios.get(`http://localhost:5000/api/issues?${params}`);
      setIssues(response.data);
    } catch (err) {
      console.error('Failed to fetch issues:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (issueId) => {
    if (!updateStatus) return;
    if (!resolutionImage) {
      alert('A working image is required to update the status.');
      return;
    }

    try {
      const formData = new FormData();
      formData.append('status', updateStatus);
      formData.append('notes', updateNotes);
      formData.append('resolution_image', resolutionImage);

      await axios.put(`http://localhost:5000/api/issues/${issueId}/status`, formData);
      
      // Refresh data
      fetchIssues();
      fetchDashboardData();
      setSelectedIssue(null);
      setUpdateStatus('');
      setUpdateNotes('');
      setResolutionImage(null);
    } catch (err) {
      console.error('Failed to update status:', err);
      alert(err.response?.data?.error || 'Failed to update status');
    }
  };

  const handlePriorityUpdate = async (issueId, priority) => {
    try {
      await axios.put(`http://localhost:5000/api/issues/${issueId}/priority`, { priority });
      fetchIssues();
    } catch (err) {
      console.error('Failed to update priority:', err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/admin');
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
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="container">
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem'}}>
        <h1>Admin Dashboard</h1>
        <button onClick={handleLogout} className="btn btn-danger">Logout</button>
      </div>

      {/* Statistics */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <h3>Total Issues</h3>
            <div className="stat-value">{stats.metrics?.total_issues || 0}</div>
          </div>
          <div className="stat-card">
            <h3>Resolved</h3>
            <div className="stat-value">{stats.metrics?.resolved_issues || 0}</div>
          </div>
          <div className="stat-card">
            <h3>Pending</h3>
            <div className="stat-value">
              {stats.statusCounts?.find(s => s.status === 'pending')?.count || 0}
            </div>
          </div>
          <div className="stat-card">
            <h3>In Progress</h3>
            <div className="stat-value">
              {stats.statusCounts?.find(s => s.status === 'in-progress')?.count || 0}
            </div>
          </div>
          <div className="stat-card">
            <h3>Avg Resolution</h3>
            <div className="stat-value">
              {stats.metrics?.avg_resolution_hours ? 
                `${Math.round(stats.metrics.avg_resolution_hours)} hrs` : 'N/A'}
            </div>
          </div>
        </div>
      )}

      {/* Map */}
      <div className="card">
        <h2>Issues Map</h2>
        <div className="map-container">
          <MapContainer center={[23.3441, 85.3096]} zoom={12} style={{height: '100%', width: '100%'}}>
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
            {issues.filter(i => i.latitude && i.longitude).map(issue => (
              <Marker key={issue.id} position={[issue.latitude, issue.longitude]}>
                <Popup>
                  <strong>{issue.title}</strong><br />
                  Category: {issue.category_name}<br />
                  Status: {issue.status}<br />
                  Priority: {issue.priority}
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </div>

      {/* Filters */}
      <div className="card">
        <h2>Filter Issues</h2>
        <div className="filters">
          <select 
            className="filter-select"
            value={filters.status}
            onChange={(e) => setFilters({...filters, status: e.target.value})}
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="in-progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>

          <select 
            className="filter-select"
            value={filters.department_id}
            onChange={(e) => setFilters({...filters, department_id: e.target.value})}
          >
            <option value="">All Departments</option>
            {departments.map(dept => (
              <option key={dept.id} value={dept.id}>{dept.name}</option>
            ))}
          </select>

          <select 
            className="filter-select"
            value={filters.priority}
            onChange={(e) => setFilters({...filters, priority: e.target.value})}
          >
            <option value="">All Priorities</option>
            <option value="low">Low</option>
            <option value="normal">Normal</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
      </div>

      {/* Issues List */}
      <div className="card">
        <h2>Issues ({issues.length})</h2>
        {loading ? (
          <p>Loading...</p>
        ) : issues.length === 0 ? (
          <p>No issues found.</p>
        ) : (
          <div className="issue-list">
            {issues.map(issue => (
              <div key={issue.id} className="issue-item">
                <div className="issue-info" style={{flex: 1}}>
                  <h4>{issue.title}</h4>
                  <p>
                    ID: ISS-{issue.id.toString().padStart(6, '0')} | 
                    Category: {issue.category_name} | 
                    Department: {issue.department_name} | 
                    Date: {formatDate(issue.created_at)}
                  </p>
                  <p>{issue.description}</p>
                </div>
                <div style={{display: 'flex', gap: '0.5rem', alignItems: 'center'}}>
                  <span className={`status-badge ${getStatusColor(issue.status)}`}>
                    {issue.status.replace('-', ' ').toUpperCase()}
                  </span>
                  <span className={`priority-${issue.priority}`}>
                    {issue.priority.toUpperCase()}
                  </span>
                  <button 
                    className="btn btn-primary"
                    onClick={() => setSelectedIssue(issue)}
                  >
                    Manage
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Update Modal */}
      {selectedIssue && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="card" style={{width: '500px', maxHeight: '80vh', overflow: 'auto'}}>
            <h3>Manage Issue</h3>
            <p><strong>{selectedIssue.title}</strong></p>

            {selectedIssue.image_path && (
              <div style={{marginBottom: '1rem'}}>
                <img 
                  src={`http://localhost:5000/uploads/${selectedIssue.image_path}`} 
                  alt="Original Issue" 
                  style={{maxWidth: '100%', borderRadius: '4px'}}
                />
              </div>
            )}
            
            <div className="form-group">
              <label>Update Status</label>
              <select 
                className="form-control"
                value={updateStatus}
                onChange={(e) => setUpdateStatus(e.target.value)}
              >
                <option value="">Select Status</option>
                <option value="pending">Pending</option>
                <option value="acknowledged">Acknowledged</option>
                <option value="in-progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <div className="form-group">
              <label>Working Image (Required)</label>
              <input 
                type="file" 
                accept="image/*"
                className="form-control"
                onChange={(e) => setResolutionImage(e.target.files[0])}
              />
            </div>

            <div className="form-group">
              <label>Notes</label>
              <textarea 
                className="form-control"
                value={updateNotes}
                onChange={(e) => setUpdateNotes(e.target.value)}
                placeholder="Add notes about this update..."
                rows="3"
              />
            </div>

            <div className="form-group">
              <label>Update Priority</label>
              <select 
                className="form-control"
                value={selectedIssue.priority}
                onChange={(e) => handlePriorityUpdate(selectedIssue.id, e.target.value)}
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            <div style={{display: 'flex', gap: '1rem'}}>
              <button 
                className="btn btn-success"
                onClick={() => handleStatusUpdate(selectedIssue.id)}
                disabled={!updateStatus}
              >
                Update Status
              </button>
              <button 
                className="btn btn-danger"
                onClick={() => {
                  setSelectedIssue(null);
                  setUpdateStatus('');
                  setUpdateNotes('');
                  setResolutionImage(null);
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;
