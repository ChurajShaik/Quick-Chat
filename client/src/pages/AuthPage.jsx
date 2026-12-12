import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { login, signup } from '../utils/api';
import { MessageCircle, Mail, Lock, User, ArrowRight, Sparkles } from 'lucide-react';
import './AuthPage.css';

export default function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { loginUser } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = isLogin
        ? await login({ email: form.email, password: form.password })
        : await signup(form);
      loginUser(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="auth-orb auth-orb-1"></div>
        <div className="auth-orb auth-orb-2"></div>
        <div className="auth-orb auth-orb-3"></div>
      </div>

      <div className="auth-container">
        <div className="auth-hero">
          <div className="auth-hero-content">
            <div className="auth-logo">
              <MessageCircle size={48} strokeWidth={1.5} />
              <Sparkles size={20} className="auth-sparkle" />
            </div>
            <h1>QuickChat</h1>
            <p className="auth-tagline">Where conversations come alive</p>
            <div className="auth-features">
              <div className="auth-feature">
                <span className="feature-dot"></span>
                Real-time messaging
              </div>
              <div className="auth-feature">
                <span className="feature-dot"></span>
                Group conversations
              </div>
              <div className="auth-feature">
                <span className="feature-dot"></span>
                Voice messages
              </div>
              <div className="auth-feature">
                <span className="feature-dot"></span>
                Read receipts
              </div>
            </div>
          </div>
        </div>

        <div className="auth-form-section">
          <div className="auth-card">
            <div className="auth-card-header">
              <h2>{isLogin ? 'Welcome back' : 'Create account'}</h2>
              <p>{isLogin ? 'Sign in to continue chatting' : 'Join QuickChat today'}</p>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
              {!isLogin && (
                <div className="input-group">
                  <User size={18} className="input-icon" />
                  <input
                    type="text"
                    placeholder="Username"
                    value={form.username}
                    onChange={e => setForm({ ...form, username: e.target.value })}
                    required
                    minLength={3}
                    id="signup-username"
                  />
                </div>
              )}

              <div className="input-group">
                <Mail size={18} className="input-icon" />
                <input
                  type="email"
                  placeholder="Email address"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  required
                  id="auth-email"
                />
              </div>

              <div className="input-group">
                <Lock size={18} className="input-icon" />
                <input
                  type="password"
                  placeholder="Password"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  required
                  minLength={6}
                  id="auth-password"
                />
              </div>

              {error && <div className="auth-error">{error}</div>}

              <button type="submit" className="auth-submit" disabled={loading} id="auth-submit-btn">
                {loading ? (
                  <div className="auth-spinner"></div>
                ) : (
                  <>
                    {isLogin ? 'Sign In' : 'Create Account'}
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>

            <div className="auth-switch">
              {isLogin ? "Don't have an account?" : 'Already have an account?'}
              <button onClick={() => { setIsLogin(!isLogin); setError(''); }} id="auth-toggle-btn">
                {isLogin ? 'Sign up' : 'Sign in'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
