import { MessageCircle, Users, Mic, Shield, Sparkles, Zap } from 'lucide-react';
import './WelcomeScreen.css';

export default function WelcomeScreen() {
  return (
    <div className="welcome-screen">
      <div className="welcome-bg-grid"></div>
      <div className="welcome-content">
        <div className="welcome-logo">
          <MessageCircle size={48} strokeWidth={1.5} />
          <div className="welcome-logo-glow"></div>
        </div>
        <h2>Welcome to <span className="brand-gradient">QuickChat</span></h2>
        <p className="welcome-subtitle">Select a conversation to start chatting</p>

        <div className="welcome-features">
          <div className="welcome-feature-card">
            <div className="wf-icon">
              <Zap size={20} />
            </div>
            <h4>Real-Time</h4>
            <p>Instant messaging with Socket.io</p>
          </div>
          <div className="welcome-feature-card">
            <div className="wf-icon">
              <Users size={20} />
            </div>
            <h4>Group Chat</h4>
            <p>Create groups and chat together</p>
          </div>
          <div className="welcome-feature-card">
            <div className="wf-icon">
              <Mic size={20} />
            </div>
            <h4>Voice Notes</h4>
            <p>Record and send voice messages</p>
          </div>
          <div className="welcome-feature-card">
            <div className="wf-icon">
              <Shield size={20} />
            </div>
            <h4>Secure</h4>
            <p>JWT authentication & encrypted</p>
          </div>
        </div>

        <div className="welcome-hint">
          <Sparkles size={14} />
          <span>Pick a chat from the sidebar to get started</span>
        </div>
      </div>
    </div>
  );
}
