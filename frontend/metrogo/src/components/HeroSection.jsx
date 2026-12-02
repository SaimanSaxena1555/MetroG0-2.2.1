// components/HeroSection.jsx
import React from 'react';
import './HeroSection.css';

const HeroSection = ({ onPlanRouteClick }) => {
  return (
    <section className="hero-section">
      <div className="hero-content">
        <div className="section-label centered">AI-Powered Transit</div>
        <h1>Navigate the Metro<br />Like Never Before</h1>
        <p>Real-time routing, live updates, and the smoothest underground experience — all in one intelligent platform.</p>
        <button onClick={onPlanRouteClick} className="btn-primary">Plan Your Journey →</button>
      </div>
    </section>
  );
};

export default HeroSection;