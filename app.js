// Chainmail Finder App
// Note: Loading screen is handled by loader.js (Three.js module)

// Set bounds to prevent infinite scrolling
const worldBounds = L.latLngBounds(
  L.latLng(-85, -180),  // Southwest corner
  L.latLng(85, 180)      // Northeast corner
);

// Initialize map centered on Europe/USA view with constraints
const map = L.map('map', {
  center: [45, -20],
  zoom: 3,
  minZoom: 2,
  maxZoom: 18,
  maxBounds: worldBounds,
  maxBoundsViscosity: 1.0  // Completely prevent dragging outside bounds
}).setView([45, -20], 3);

// Add OpenStreetMap tiles (free, no auth required)
// CSS filters in style.css give it the medieval/aged look
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  noWrap: true,
  bounds: worldBounds
}).addTo(map);

// Store markers for filtering
let markers = [];
let userLocation = null;
let userMarker = null;

// Color mapping for marker types
const markerColors = {
  museum: '#8b0000',
  shop: '#228b22',
  costume: '#ff6b00',
  fair: '#4169e1',
  historic: '#6b4423',
  battlefield: '#dc143c'
};

// Create custom marker icon
function createMarkerIcon(type) {
  return L.divIcon({
    className: 'custom-marker-wrapper',
    html: `<div style="
      width: 24px;
      height: 24px;
      background: ${markerColors[type] || '#888'};
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    "></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12]
  });
}

// Create user location marker
function createUserIcon() {
  return L.divIcon({
    className: 'user-marker-wrapper',
    html: `<div style="
      width: 20px;
      height: 20px;
      background: #3b82f6;
      border-radius: 50%;
      border: 4px solid white;
      box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.3), 0 2px 6px rgba(0,0,0,0.3);
    "></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });
}

// Calculate distance between two points (Haversine formula)
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 3959; // Earth's radius in miles
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Generate star rating HTML
function getStars(rating) {
  return '★'.repeat(rating) + '☆'.repeat(5 - rating);
}

// Create popup content for marker
function createPopupContent(location) {
  return `
    <div class="popup-title">${location.name}</div>
    <div class="popup-meta">
      <span class="type-badge ${location.type}">${location.type}</span>
      <span class="stars">${getStars(location.quality)}</span>
    </div>
  `;
}

// Add all markers to map
function addMarkers() {
  markers.forEach(m => map.removeLayer(m.marker));
  markers = [];

  chainmailLocations.forEach(location => {
    const marker = L.marker([location.lat, location.lng], {
      icon: createMarkerIcon(location.type)
    });

    marker.bindPopup(createPopupContent(location));
    marker.on('click', () => showDetailModal(location));
    marker.addTo(map);

    markers.push({
      marker: marker,
      data: location
    });
  });
}

// Filter markers based on current filters
function filterMarkers() {
  const typeFilter = document.getElementById('type-filter').value;
  const qualityFilter = parseInt(document.getElementById('quality-filter').value);
  const difficultyFilter = document.getElementById('difficulty-filter').value;

  markers.forEach(({ marker, data }) => {
    let visible = true;

    if (typeFilter !== 'all' && data.type !== typeFilter) {
      visible = false;
    }

    if (qualityFilter > 0 && data.quality < qualityFilter) {
      visible = false;
    }

    if (difficultyFilter !== 'all' && data.difficulty !== difficultyFilter) {
      visible = false;
    }

    if (visible) {
      marker.addTo(map);
    } else {
      map.removeLayer(marker);
    }
  });

  // Update results list and banner if user location is set
  if (userLocation) {
    updateResultsList();
    updateNearestBanner();
  }
}

// Store nearest location for view details button
let nearestLocation = null;

// Update the nearest chainmail banner
function updateNearestBanner() {
  const banner = document.getElementById('nearest-banner');

  if (!userLocation) {
    return;
  }

  // Calculate distances for all locations
  const locationsWithDistance = chainmailLocations.map(location => {
    const distance = calculateDistance(
      userLocation.lat, userLocation.lng,
      location.lat, location.lng
    );
    return { ...location, distance };
  });

  // Sort by distance
  locationsWithDistance.sort((a, b) => a.distance - b.distance);

  const nearest = locationsWithDistance[0];
  nearestLocation = nearest;
  const totalLocations = chainmailLocations.length;
  const within50Miles = locationsWithDistance.filter(l => l.distance <= 50).length;
  const within100Miles = locationsWithDistance.filter(l => l.distance <= 100).length;

  // Update the banner
  banner.innerHTML = `
    <div class="banner-content">
      <div class="banner-main">
        <h2>You are currently:</h2>
        <div class="banner-distance">${nearest.distance.toFixed(1)} Miles</div>
        <div class="banner-name">from chainmail</div>
      </div>
    </div>
  `;

  // Update the stats row
  const stat50 = document.getElementById('stat-50mi');
  const stat100 = document.getElementById('stat-100mi');
  const statTotal = document.getElementById('stat-total');

  if (stat50) stat50.textContent = within50Miles;
  if (stat100) stat100.textContent = within100Miles;
  if (statTotal) statTotal.textContent = totalLocations;
}

// Automatically detect user location on page load
function autoDetectLocation() {
  const banner = document.getElementById('nearest-banner');

  if (!navigator.geolocation) {
    banner.innerHTML = `
      <div class="banner-error">
        <span>&#128205;</span>
        <div>
          <strong>Location not available</strong>
          <p style="font-size: 0.9rem; margin-top: 0.25rem;">Your browser doesn't support geolocation. Browse the map to explore chainmail locations.</p>
        </div>
      </div>
    `;
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      userLocation = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };

      // Add user marker
      if (userMarker) {
        map.removeLayer(userMarker);
      }
      userMarker = L.marker([userLocation.lat, userLocation.lng], {
        icon: createUserIcon()
      }).addTo(map);
      userMarker.bindPopup('<strong>You are here!</strong>');

      // Zoom to user location
      map.setView([userLocation.lat, userLocation.lng], 7);

      // Update banner and results
      updateNearestBanner();
      updateResultsList();

      // Update button text
      const btn = document.getElementById('locate-btn');
      btn.innerHTML = '<span class="icon">&#9906;</span> Update Location';
    },
    (error) => {
      let message = 'Could not detect your location.';
      if (error.code === error.PERMISSION_DENIED) {
        message = 'Location access denied. Click "Update Location" to try again.';
      }

      banner.innerHTML = `
        <div class="banner-error">
          <span>&#128205;</span>
          <div>
            <strong>${message}</strong>
            <p style="font-size: 0.85rem; margin-top: 0.25rem;">Click "Update Location" or browse the map to explore ${chainmailLocations.length} chainmail locations worldwide.</p>
          </div>
        </div>
      `;
    },
    {
      enableHighAccuracy: false,
      timeout: 5000,
      maximumAge: 300000
    }
  );
}

// Get user's location (manual button click)
function getUserLocation() {
  const btn = document.getElementById('locate-btn');
  const banner = document.getElementById('nearest-banner');

  btn.innerHTML = '<span class="icon">&#8987;</span> Locating...';
  btn.disabled = true;

  banner.innerHTML = `
    <div class="banner-loading">
      <span class="pulse-dot"></span>
      Detecting your location...
    </div>
  `;

  if (!navigator.geolocation) {
    alert('Geolocation is not supported by your browser. Please try a different browser.');
    btn.innerHTML = '<span class="icon">&#9906;</span> Update Location';
    btn.disabled = false;
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      userLocation = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };

      // Add/update user marker
      if (userMarker) {
        map.removeLayer(userMarker);
      }
      userMarker = L.marker([userLocation.lat, userLocation.lng], {
        icon: createUserIcon()
      }).addTo(map);
      userMarker.bindPopup('<strong>You are here!</strong>');

      // Zoom to user location
      map.setView([userLocation.lat, userLocation.lng], 8);

      // Update banner and results
      updateNearestBanner();
      updateResultsList();

      btn.innerHTML = '<span class="icon">&#9906;</span> Update Location';
      btn.disabled = false;
    },
    (error) => {
      let message = 'Unable to get your location.';
      switch(error.code) {
        case error.PERMISSION_DENIED:
          message = 'Location permission denied. Please enable location access in your browser settings.';
          break;
        case error.POSITION_UNAVAILABLE:
          message = 'Location information unavailable.';
          break;
        case error.TIMEOUT:
          message = 'Location request timed out. Please try again.';
          break;
      }
      alert(message);

      banner.innerHTML = `
        <div class="banner-error">
          <span>&#128205;</span>
          <div>
            <strong>Location unavailable</strong>
            <p style="font-size: 0.85rem; margin-top: 0.25rem;">Browse the map to explore ${chainmailLocations.length} chainmail locations worldwide.</p>
          </div>
        </div>
      `;

      btn.innerHTML = '<span class="icon">&#9906;</span> Update Location';
      btn.disabled = false;
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 300000 // 5 minutes
    }
  );
}

// Update the results list with nearby locations
function updateResultsList() {
  if (!userLocation) return;

  const typeFilter = document.getElementById('type-filter').value;
  const qualityFilter = parseInt(document.getElementById('quality-filter').value);
  const difficultyFilter = document.getElementById('difficulty-filter').value;

  // Calculate distances and filter
  let results = chainmailLocations.map(location => {
    const distance = calculateDistance(
      userLocation.lat, userLocation.lng,
      location.lat, location.lng
    );
    return { ...location, distance };
  });

  // Apply filters
  results = results.filter(location => {
    if (typeFilter !== 'all' && location.type !== typeFilter) return false;
    if (qualityFilter > 0 && location.quality < qualityFilter) return false;
    if (difficultyFilter !== 'all' && location.difficulty !== difficultyFilter) return false;
    return true;
  });

  // Sort by distance
  results.sort((a, b) => a.distance - b.distance);

  // Update UI
  document.getElementById('location-info').classList.add('hidden');
  document.getElementById('results-list').classList.remove('hidden');
  document.getElementById('results-count').textContent = results.length;

  const container = document.getElementById('results-container');
  container.innerHTML = results.slice(0, 50).map(location => `
    <div class="result-card ${location.type}" data-id="${location.id}">
      <h3>${location.name}</h3>
      <div class="meta">
        <span class="type-badge ${location.type}">${location.type}</span>
        <span class="stars">${getStars(location.quality)}</span>
        <span class="difficulty-badge ${location.difficulty}">${location.difficulty}</span>
        <span class="distance">${location.distance.toFixed(1)} mi</span>
      </div>
    </div>
  `).join('');

  // Add click handlers to result cards
  container.querySelectorAll('.result-card').forEach(card => {
    card.addEventListener('click', () => {
      const id = parseInt(card.dataset.id);
      const location = chainmailLocations.find(l => l.id === id);
      if (location) {
        showDetailModal(location);
      }
    });
  });
}

// Show detail modal for a location
function showDetailModal(location) {
  const modal = document.getElementById('detail-modal');
  const body = document.getElementById('modal-body');

  let distanceHtml = '';
  if (userLocation) {
    const distance = calculateDistance(
      userLocation.lat, userLocation.lng,
      location.lat, location.lng
    );
    distanceHtml = `<p><strong>${distance.toFixed(1)} miles</strong> from your location</p>`;
  }

  body.innerHTML = `
    <div class="detail-header">
      <h2>${location.name}</h2>
      <div class="badges">
        <span class="type-badge ${location.type}">${location.type}</span>
        <span class="difficulty-badge ${location.difficulty}">${location.difficulty}</span>
      </div>
    </div>

    <img src="${location.imageUrl}" alt="${location.name}" class="detail-image" onerror="this.style.display='none'">

    <div class="detail-section">
      <h3>Quality Rating</h3>
      <p><span class="stars" style="font-size: 1.5rem;">${getStars(location.quality)}</span></p>
      <p style="font-size: 0.9rem; color: #666; margin-top: 0.25rem;">
        ${location.quality <= 2 ? 'Costume/decorative grade' :
          location.quality === 3 ? 'Good reenactment quality' :
          location.quality === 4 ? 'High quality/functional' :
          'Museum or battle-ready grade'}
      </p>
    </div>

    <div class="detail-section">
      <h3>Location</h3>
      <p>${location.address}</p>
      ${distanceHtml}
    </div>

    <div class="detail-section">
      <h3>Description</h3>
      <p>${location.description}</p>
    </div>

    <div class="detail-section">
      <h3>Difficulty to Attain</h3>
      <p>
        ${location.difficulty === 'Easy' ? 'Walk-in purchase or free viewing. No special arrangements needed.' :
          location.difficulty === 'Medium' ? 'May require planning ahead, purchasing tickets, or visiting during specific hours.' :
          'Requires special permission, membership, or the items may be view-only.'}
      </p>
    </div>

    ${location.website ? `
      <a href="${location.website}" target="_blank" rel="noopener" class="detail-link">
        Visit Website →
      </a>
    ` : ''}

    <div class="detail-actions">
      <button class="btn btn-red" onclick="zoomToLocation(${location.lat}, ${location.lng})">
        View on Map
      </button>
      <button class="btn btn-red" onclick="getDirections(${location.lat}, ${location.lng})">
        Get Directions
      </button>
    </div>
  `;

  modal.classList.remove('hidden');
}

// Zoom to a specific location
function zoomToLocation(lat, lng) {
  closeModal('detail-modal');
  map.setView([lat, lng], 14);

  // Find and open the popup for this marker
  markers.forEach(({ marker, data }) => {
    if (data.lat === lat && data.lng === lng) {
      marker.openPopup();
    }
  });
}

// Open directions in Google Maps
function getDirections(lat, lng) {
  const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  window.open(url, '_blank');
}

// Close a modal
function closeModal(modalId) {
  document.getElementById(modalId).classList.add('hidden');
}

// Handle form submission
function handleSubmit(event) {
  event.preventDefault();

  const formData = {
    name: document.getElementById('submit-name').value,
    type: document.getElementById('submit-type').value,
    address: document.getElementById('submit-address').value,
    quality: parseInt(document.getElementById('submit-quality').value),
    difficulty: document.getElementById('submit-difficulty').value,
    description: document.getElementById('submit-description').value,
    website: document.getElementById('submit-website').value,
    email: document.getElementById('submit-email').value,
    submittedAt: new Date().toISOString()
  };

  // In a real app, this would send to a server
  // For now, we'll store in localStorage and show a success message
  const submissions = JSON.parse(localStorage.getItem('chainmailSubmissions') || '[]');
  submissions.push(formData);
  localStorage.setItem('chainmailSubmissions', JSON.stringify(submissions));

  // Show success message
  const form = document.getElementById('submit-form');
  form.innerHTML = `
    <div class="success-message">
      <h3>Thank you for your submission!</h3>
      <p>Your chainmail location has been submitted for review.</p>
      <p style="margin-top: 1rem; font-size: 0.9rem;">
        <strong>Note:</strong> In a live version of this app, submissions would be reviewed
        before appearing on the map.
      </p>
    </div>
  `;

  // Close modal after 3 seconds
  setTimeout(() => {
    closeModal('submit-modal');
    // Reset form
    location.reload();
  }, 3000);
}

// Initialize event listeners
function initEventListeners() {
  // Locate button
  document.getElementById('locate-btn').addEventListener('click', getUserLocation);

  // View details button (shows nearest chainmail)
  const viewDetailsBtn = document.getElementById('view-details-btn');
  if (viewDetailsBtn) {
    viewDetailsBtn.addEventListener('click', () => {
      if (nearestLocation) {
        showDetailModal(nearestLocation);
      } else if (userLocation) {
        // Calculate nearest if not already done
        const locationsWithDistance = chainmailLocations.map(location => {
          const distance = calculateDistance(
            userLocation.lat, userLocation.lng,
            location.lat, location.lng
          );
          return { ...location, distance };
        });
        locationsWithDistance.sort((a, b) => a.distance - b.distance);
        if (locationsWithDistance.length > 0) {
          showDetailModal(locationsWithDistance[0]);
        }
      } else {
        alert('Please enable location access to see the nearest chainmail.');
      }
    });
  }

  // Filter changes
  document.getElementById('type-filter').addEventListener('change', filterMarkers);
  document.getElementById('quality-filter').addEventListener('change', filterMarkers);
  document.getElementById('difficulty-filter').addEventListener('change', filterMarkers);

  // Submit button
  document.getElementById('submit-btn').addEventListener('click', () => {
    document.getElementById('submit-modal').classList.remove('hidden');
  });

  // Form submission
  document.getElementById('submit-form').addEventListener('submit', handleSubmit);

  // Close buttons
  document.querySelectorAll('.close-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.closest('.modal').classList.add('hidden');
    });
  });

  // Close modal on background click
  document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.add('hidden');
      }
    });
  });

  // Close modal on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal').forEach(modal => {
        modal.classList.add('hidden');
      });
    }
  });
}

// Initialize the app
function init() {
  addMarkers();
  initEventListeners();

  // Set initial total sites count
  const statTotal = document.getElementById('stat-total');
  if (statTotal) statTotal.textContent = chainmailLocations.length;

  // Auto-detect location on load
  autoDetectLocation();

  console.log('Chainmail Finder initialized with', chainmailLocations.length, 'locations');
}

// Start the app when DOM is loaded
document.addEventListener('DOMContentLoaded', init);
