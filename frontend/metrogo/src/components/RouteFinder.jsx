// components/RouteResults.jsx
import React from 'react';
import './RouteResults.css';

const RouteResults = ({ result, onBack }) => {
  if (!result) return null;

  return (
    <section id="route-results" className="route-results-section">
      <div className="route-results-container">
        <div className="route-result-card">
          <div className="result-header">
            <h3>🚆 {result.from} → {result.to}</h3>
            <span className="best-route-badge">Best Route</span>
          </div>
          <div className="result-stats">
            <div><span className="stat-label">⏱️ Duration</span><br /><strong>{result.duration} min</strong></div>
            <div><span className="stat-label">🔄 Changes</span><br /><strong>{result.changes}</strong></div>
            <div><span className="stat-label">💨 CO₂ saved</span><br /><strong>{result.co2}g</strong></div>
            <div><span className="stat-label">💰 Fare</span><br /><strong>{result.fare}</strong></div>
          </div>
          <div className="result-steps">
            <p>✨ Steps:</p>
            <ul>
              {result.stations.map((station, idx) => (
                <li key={idx}>
                  <span>🚉</span>
                  <span>{station.name} — {station.line} ({station.time} min)</span>
                </li>
              ))}
            </ul>
          </div>
          <button onClick={onBack} className="btn-secondary">Plan Another Route</button>
        </div>
      </div>
    </section>
  );
};

export default RouteResults;