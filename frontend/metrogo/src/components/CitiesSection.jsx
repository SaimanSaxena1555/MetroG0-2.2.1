// components/CitiesSection.jsx
import React from 'react';
import './CitiesSection.css';

const cities = ['🚇 New York', '🚆 London', '🚝 Tokyo', '🚊 Berlin', '🚈 Paris', '🚄 Seoul', '🚅 Singapore'];

const CitiesSection = () => {
  return (
    <section id="cities" className="cities-section">
      <div className="cities-container">
        <div className="section-label centered">Worldwide Network</div>
        <h2>Connected Metros</h2>
        <p>Explore our smart routing coverage across major metropolitan areas.</p>
        <div className="cities-grid">
          {cities.map((city, idx) => (
            <div key={idx} className="city-tag">{city}</div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CitiesSection;