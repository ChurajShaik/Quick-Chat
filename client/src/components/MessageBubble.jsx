import { Check, CheckCheck, Play, Pause } from 'lucide-react';
import { useState, useRef } from 'react';
import './MessageBubble.css';

export default function MessageBubble({ message, isMine, showAvatar, showTime, isGroup, currentUserId }) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef(null);

  const senderName = message.sender?.username || 'Unknown';
  const time = new Date(message.createdAt).toLocaleTimeString([], { 
    hour: '2-digit', minute: '2-digit' 
  });

  const isSeenByOthers = message.seenBy?.some(s => {
    const id = s._id || s;
    return id !== currentUserId && id !== message.sender?._id;
  });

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

  const handlePlayPause = () => {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      audioRef.current.play();
      setPlaying(true);
    }
  };

  return (
    <div className={`message-row ${isMine ? 'mine' : 'theirs'}`}>
      {!isMine && (
        <div className="message-avatar-col">
          {showAvatar ? (
            <div className="msg-avatar" style={{ background: getAvatarColor(senderName) }}>
              {getInitials(senderName)}
            </div>
          ) : (
            <div className="msg-avatar-spacer" />
          )}
        </div>
      )}

      <div className="message-content-col">
        {!isMine && isGroup && showAvatar && (
          <span className="message-sender" style={{ color: getAvatarColor(senderName) }}>
            {senderName}
          </span>
        )}

        <div className={`message-bubble ${isMine ? 'bubble-mine' : 'bubble-theirs'} ${message.type === 'voice' ? 'bubble-voice' : ''}`}>
          {message.type === 'voice' ? (
            <div className="voice-message">
              <button className="voice-play-btn" onClick={handlePlayPause}>
                {playing ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <div className="voice-waveform">
                {Array.from({ length: 20 }).map((_, i) => (
                  <div
                    key={i}
                    className={`wave-bar ${playing ? 'animating' : ''}`}
                    style={{
                      height: `${Math.random() * 60 + 20}%`,
                      animationDelay: `${i * 0.05}s`
                    }}
                  />
                ))}
              </div>
              <audio
                ref={audioRef}
                src={`http://localhost:5000${message.voiceUrl}`}
                onEnded={() => setPlaying(false)}
              />
            </div>
          ) : (
            <p className="message-text">{message.content}</p>
          )}

          {showTime && (
            <div className="message-meta">
              <span className="message-time">{time}</span>
              {isMine && (
                <span className={`message-seen ${isSeenByOthers ? 'seen' : ''}`}>
                  {isSeenByOthers ? <CheckCheck size={14} /> : <Check size={14} />}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
