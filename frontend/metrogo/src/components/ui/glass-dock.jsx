// components/ui/GlassDock.jsx
import React from 'react';
import './glass-dock.css';

const dockItems = [
  { id: 'home', label: 'Home', icon: '🏠', action: 'scroll-to-top' },
  { id: 'cities', label: 'Cities', icon: '🌆', action: 'scroll-to-cities' },
  { id: 'github', label: 'GitHub', icon: '🐙', href: 'https://github.com' },
  { id: 'contact', label: 'Contact', icon: '✉️', href: 'mailto:hello@metrogo.com' },
];

const GlassDock = () => {
  const handleClick = (item) => {
    if (item.action === 'scroll-to-top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (item.action === 'scroll-to-cities') {
      document.getElementById('cities')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="glass-dock-fixed">
      <div className="glass-dock">
        {dockItems.map((item) => (
          item.href ? (
            <a key={item.id} href={item.href} target="_blank" rel="noopener noreferrer" className="dock-item">
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </a>
          ) : (
            <button key={item.id} onClick={() => handleClick(item)} className="dock-item">
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          )
        ))}
      </div>
    </div>
  );
};

export default GlassDock;