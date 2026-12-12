import React from 'react';
import { Phone, Video, Mic, MicOff, PhoneOff, VideoOff } from 'lucide-react';
import './CallModal.css';

export default function CallModal({
  callState,
  callType,
  callerName,
  localVideoRef,
  remoteVideoRef,
  onAccept,
  onReject,
  onEnd,
  onToggleAudio,
  onToggleVideo,
  isMicMuted,
  isVideoMuted
}) {
  const getInitials = (name) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';
  };

  return (
    <div className="call-modal-overlay">
      <div className="call-modal">
        {/* State Overlays */}
        {callState === 'incoming' && (
          <div className="call-status-overlay">
            <div className="call-avatar">{getInitials(callerName)}</div>
            <h2>{callerName}</h2>
            <p>Incoming {callType} call...</p>
            <div className="incoming-actions">
              <button className="call-btn reject" onClick={onReject} title="Decline">
                <PhoneOff size={24} />
              </button>
              <button className="call-btn accept" onClick={onAccept} title="Accept">
                {callType === 'video' ? <Video size={24} /> : <Phone size={24} />}
              </button>
            </div>
          </div>
        )}

        {callState === 'dialing' && (
          <div className="call-status-overlay">
            <div className="call-avatar">{getInitials(callerName)}</div>
            <h2>{callerName}</h2>
            <p>Calling...</p>
            <div className="incoming-actions">
              <button className="call-btn hangup" onClick={onEnd} title="End Call">
                <PhoneOff size={24} />
              </button>
            </div>
          </div>
        )}

        {/* Video Area */}
        <div className="call-videos">
          {(callState === 'connected') && (
            <>
              {/* Remote stream is only visual if it's video */}
              {callType === 'video' ? (
                <video ref={remoteVideoRef} autoPlay playsInline className="remote-video" />
              ) : (
                <div className="call-avatar-placeholder">
                  <div className="call-avatar">{getInitials(callerName)}</div>
                  <h3 style={{color: 'white'}}>{callerName}</h3>
                  <p style={{color: 'var(--text-secondary)'}}>Audio Call Connected</p>
                </div>
              )}

              {/* Local stream always visible as PIP if video is on, otherwise hidden */}
              <video 
                ref={localVideoRef} 
                autoPlay 
                playsInline 
                muted 
                className="local-video" 
                style={{ display: (callType === 'video' && !isVideoMuted) ? 'block' : 'none' }}
              />
            </>
          )}
        </div>

        {/* In-Call Controls */}
        {callState === 'connected' && (
          <div className="call-controls">
            <button className="call-btn" onClick={onToggleAudio} title="Toggle Audio">
              {isMicMuted ? <MicOff size={20} /> : <Mic size={20} />}
            </button>
            {callType === 'video' && (
              <button className="call-btn" onClick={onToggleVideo} title="Toggle Video">
                {isVideoMuted ? <VideoOff size={20} /> : <Video size={20} />}
              </button>
            )}
            <button className="call-btn hangup" onClick={onEnd} title="End Call">
              <PhoneOff size={20} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
