import React from 'react';
import { WaveSine, Globe } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import './Navbar.css';

export default function Navbar({ user, onLoginClick, onLogoutClick, onPricingClick }) {
  const { t, i18n } = useTranslation();

  const changeLanguage = (e) => {
    i18n.changeLanguage(e.target.value);
  };

  return (
    <nav className="navbar">
      <div className="logo-container">
        <WaveSine size={32} weight="fill" className="logo-icon" />
        <span className="logo-text">WatermarkRemover <span className="text-gradient">AI</span></span>
      </div>
      
      <div className="nav-links" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
        <a href="#home">{t('nav.home')}</a>
        <button onClick={onPricingClick} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontSize: '1rem', padding: 0 }}>{t('nav.pricing')}</button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginLeft: '10px' }}>
          <Globe size={20} />
          <select 
            onChange={changeLanguage} 
            value={i18n.language} 
            style={{ background: 'transparent', color: '#fff', border: 'none', outline: 'none', cursor: 'pointer' }}>
            <option value="en" style={{ color: '#000' }}>English</option>
            <option value="si" style={{ color: '#000' }}>සිංහල</option>
          </select>
        </div>
      </div>
      
      <div className="nav-actions">
        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ fontSize: '0.9rem', color: '#ccc' }}>
              {user.name} ({user.tier.toUpperCase()})
            </span>
            <button className="btn btn-outline" onClick={onLogoutClick}>{t('nav.sign_out')}</button>
          </div>
        ) : (
          <button className="btn btn-primary" onClick={onLoginClick}>{t('nav.sign_in')}</button>
        )}
      </div>
    </nav>
  );
}
