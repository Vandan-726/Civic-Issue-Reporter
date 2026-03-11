import React, { useState, useEffect } from 'react';
import axios from 'axios';

function ReportIssue() {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category_id: '',
    address: '',
    latitude: null,
    longitude: null
  });
  const [image, setImage] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Fetch categories
    axios.get('http://localhost:5000/api/categories')
      .then(res => setCategories(res.data))
      .catch(err => console.error('Failed to fetch categories:', err));
  }, []);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleImageChange = (e) => {
    setImage(e.target.files[0]);
  };

  const getLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData({
            ...formData,
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
          setSuccess('Location captured successfully!');
          setTimeout(() => setSuccess(null), 3000);
        },
        (error) => {
          setError('Unable to get location. Please enter address manually.');
          setTimeout(() => setError(null), 5000);
        }
      );
    } else {
      setError('Geolocation is not supported by your browser.');
      setTimeout(() => setError(null), 5000);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    const submitData = new FormData();
    Object.keys(formData).forEach(key => {
      if (formData[key] !== null && formData[key] !== '') {
        submitData.append(key, formData[key]);
      }
    });
    if (image) {
      submitData.append('image', image);
    }

    try {
      const response = await axios.post('http://localhost:5000/api/issues', submitData);
      
      setSuccess(`Issue reported successfully! Your tracking ID is: ${response.data.trackingId}`);
      // Reset form
      setFormData({
        title: '',
        description: '',
        category_id: '',
        address: '',
        latitude: null,
        longitude: null
      });
      setImage(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit issue. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h2>Report a Civic Issue</h2>
        <p style={{color: '#7f8c8d', marginBottom: '2rem'}}>
          Help improve your community by reporting civic issues
        </p>

        {success && <div className="alert alert-success">{success}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="title">Issue Title *</label>
            <input
              type="text"
              id="title"
              name="title"
              className="form-control"
              value={formData.title}
              onChange={handleInputChange}
              required
              placeholder="e.g., Large pothole on Main Street"
            />
          </div>

          <div className="form-group">
            <label htmlFor="category_id">Category *</label>
            <select
              id="category_id"
              name="category_id"
              className="form-control"
              value={formData.category_id}
              onChange={handleInputChange}
              required
            >
              <option value="">Select a category</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.name} - {cat.department_name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="description">Description *</label>
            <textarea
              id="description"
              name="description"
              className="form-control"
              value={formData.description}
              onChange={handleInputChange}
              required
              placeholder="Provide details about the issue..."
              rows="4"
            />
          </div>

          <div className="form-group">
            <label htmlFor="address">Address</label>
            <input
              type="text"
              id="address"
              name="address"
              className="form-control"
              value={formData.address}
              onChange={handleInputChange}
              placeholder="Enter the location address"
            />
          </div>

          <div className="form-group">
            <label>Location Coordinates</label>
            <div style={{display: 'flex', gap: '1rem', alignItems: 'center'}}>
              <button type="button" className="btn btn-primary" onClick={getLocation}>
                📍 Get Current Location
              </button>
              {formData.latitude && formData.longitude && (
                <span style={{color: '#27ae60'}}>
                  ✓ Location captured: {formData.latitude.toFixed(4)}, {formData.longitude.toFixed(4)}
                </span>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="image">Upload Photo</label>
            <input
              type="file"
              id="image"
              accept="image/*"
              onChange={handleImageChange}
              className="form-control"
            />
            {image && <p style={{marginTop: '0.5rem', color: '#7f8c8d'}}>Selected: {image.name}</p>}
          </div>

          <button type="submit" className="btn btn-success" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Report'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default ReportIssue;
