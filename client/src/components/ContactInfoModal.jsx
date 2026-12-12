import React from 'react';
import { X, Mail, Info, Calendar } from 'lucide-react';
import './ContactInfoModal.css';

export default function ContactInfoModal({ chatData, isGroup, isOnline, onClose }) {
  const getInitials = (name) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';
  };

  const getAvatarColor = (name) => {
    const colors = [
      'hsl(250, 70%, 55%)', 'hsl(280, 60%, 55%)', 'hsl(200, 70%, 50%)',
      'hsl(340, 65%, 55%)', 'hsl(160, 60%, 45%)', 'hsl(30, 70%, 50%)'
    ];
    let hash = 0;
    for (let i = 0; i < (name?.length || 0); i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  const name = isGroup ? chatData.name : chatData.username;
  const avatarStyle = { background: getAvatarColor(name) };

  return (
    <div className="contact-info-overlay" onClick={onClose}>
      <div className="contact-info-modal" onClick={e => e.stopPropagation()}>
        <div className="contact-info-header">
          <button className="contact-info-close" onClick={onClose}><X size={18} /></button>
        </div>
        
        <div className="contact-info-body">
          <div className="contact-info-avatar" style={avatarStyle}>
            {getInitials(name)}
          </div>
          <h2 className="contact-info-name">{name}</h2>
          
          <div className="contact-info-status">
            {isGroup 
              ? `${chatData.members?.length || 0} Members`
              : (isOnline ? 'Online now' : 'Offline')
            }
          </div>

          <div className="contact-info-details">
            {!isGroup && chatData.email && (
              <div className="info-row">
                <Mail size={18} className="info-icon" />
                <div className="info-content">
                  <span className="info-label">Email Address</span>
                  <span className="info-value">{chatData.email}</span>
                </div>
              </div>
            )}
            
            <div className="info-row">
              <Info size={18} className="info-icon" />
              <div className="info-content">
                <span className="info-label">About</span>
                <span className="info-value">Hey there! I am using QuickChat.</span>
              </div>
            </div>

            <div className="info-row">
              <Calendar size={18} className="info-icon" />
              <div className="info-content">
                <span className="info-label">Joined</span>
                <span className="info-value">
                  {new Date(chatData.createdAt || Date.now()).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
