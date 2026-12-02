// components/Navbar.jsx
import React from 'react';
import './Navbar.css';

const Navbar = ({ onRouteFinderClick, apiStatus = 'online' }) => {
  return (
    <nav className="navbar">
      <div className="navbar-logo">
        <div className="logo-icon"></div>
        <span className="logo-text">Metro<span className="gradient-text">Go</span></span>
      </div>
      <div className="navbar-links">
        <button onClick={onRouteFinderClick} className="nav-link">Plan Route</button>
        <a href="#cities" className="nav-link">Cities</a>
        <div className="api-status">
          <span className="status-dot"></span>
          <span className="status-text">API {apiStatus}</span>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;