import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import MessageBubble from './MessageBubble';
import VoiceRecorder from './VoiceRecorder';
import { uploadVoice } from '../utils/api';
import { 
  Send, ArrowLeft, Phone, Video, MoreVertical, 
  Smile, Users, Mic 
} from 'lucide-react';
import EmojiPicker from 'emoji-picker-react';
import ContactInfoModal from './ContactInfoModal';
import './ChatWindow.css';

export default function ChatWindow({ activeChat, messages, onlineUsers, onBack, onCallStart }) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(null);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showContactInfo, setShowContactInfo] = useState(false);
  const [messagesClearedAt, setMessagesClearedAt] = useState(null);
  
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('.chat-options-container') && !e.target.closest('#more-options-btn')) {
        setShowOptions(false);
      }
    };
    if (showOptions) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showOptions]);

  const { type, data } = activeChat;
  const isGroup = type === 'group';
  const chatName = isGroup ? data.name : data.username;
  const isOnline = !isGroup && onlineUsers.includes(data._id);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input when chat changes
  useEffect(() => {
    inputRef.current?.focus();
    setInput('');
    setShowVoiceRecorder(false);
    setMessagesClearedAt(null);
    setShowOptions(false);
  }, [activeChat]);

  // Mark messages as seen
  useEffect(() => {
    if (!socket || !messages.length) return;
    const unseenMessages = messages.filter(
      m => m.sender._id !== user._id && !m.seenBy?.some(s => (s._id || s) === user._id)
    );

    unseenMessages.forEach(msg => {
      socket.emit('message:seen', { 
        messageId: msg._id, 
        senderId: msg.sender._id 
      });
    });
  }, [messages, socket, user]);

  // Typing indicator listeners
  useEffect(() => {
    if (!socket) return;

    const handleTypingStart = ({ userId, username }) => {
      if (
        (type === 'dm' && userId === data._id) ||
        (type === 'group')
      ) {
        setTyping(username);
      }
    };

    const handleTypingStop = () => {
      setTyping(null);
    };

    socket.on('typing:start', handleTypingStart);
    socket.on('typing:stop', handleTypingStop);

    return () => {
      socket.off('typing:start', handleTypingStart);
      socket.off('typing:stop', handleTypingStop);
    };
  }, [socket, type, data]);

  const emitTyping = () => {
    if (!socket) return;
    const payload = type === 'dm' ? { recipientId: data._id } : { groupId: data._id };
    socket.emit('typing:start', payload);

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing:stop', payload);
    }, 2000);
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim() || !socket) return;

    if (type === 'dm') {
      socket.emit('message:send', {
        recipientId: data._id,
        content: input.trim(),
        type: 'text'
      });
    } else {
      socket.emit('group:message:send', {
        groupId: data._id,
        content: input.trim(),
        type: 'text'
      });
    }

    // Stop typing
    const payload = type === 'dm' ? { recipientId: data._id } : { groupId: data._id };
    socket.emit('typing:stop', payload);

    setInput('');
    inputRef.current?.focus();
  };

  const handleVoiceSend = async (blob) => {
    try {
      const formData = new FormData();
      formData.append('voice', blob, 'voice.webm');
      
      if (type === 'dm') {
        formData.append('recipientId', data._id);
      } else {
        formData.append('groupId', data._id);
      }

      const res = await uploadVoice(formData);
      const message = res.data;

      // Also emit via socket so other users get it in real time
      if (type === 'dm') {
        socket.emit('message:send', {
          recipientId: data._id,
          content: '',
          type: 'voice',
          voiceUrl: message.voiceUrl
        });
      } else {
        socket.emit('group:message:send', {
          groupId: data._id,
          content: '',
          type: 'voice',
          voiceUrl: message.voiceUrl
        });
      }

      setShowVoiceRecorder(false);
    } catch (err) {
      console.error('Voice upload failed:', err);
    }
  };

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

  return (
    <div className="chat-window">
      {/* Chat Header */}
      <div className="chat-header">
        <button className="chat-back-btn" onClick={onBack} id="chat-back-btn">
          <ArrowLeft size={20} />
        </button>

        <div className="chat-header-user">
          <div className="chat-header-avatar" style={{ background: getAvatarColor(chatName), cursor: 'pointer' }} onClick={() => setShowContactInfo(true)}>
            {isGroup ? <Users size={18} /> : getInitials(chatName)}
            {!isGroup && (
              <span className={`status-dot-sm ${isOnline ? 'online' : 'offline'}`}></span>
            )}
          </div>
          <div className="chat-header-info" style={{ cursor: 'pointer' }} onClick={() => setShowContactInfo(true)}>
            <h3>{chatName}</h3>
            <span className="chat-header-status">
              {typing ? (
                <span className="typing-indicator">
                  {typing} is typing
                  <span className="typing-dots">
                    <span>.</span><span>.</span><span>.</span>
                  </span>
                </span>
              ) : isGroup ? (
                `${data.members?.length || 0} members`
              ) : (
                isOnline ? 'Online' : 'Offline'
              )}
            </span>
          </div>
        </div>

        <div className="chat-header-actions">
          <button className="header-action-btn" title="Voice Call" id="voice-call-btn" onClick={() => onCallStart && onCallStart('audio')}>
            <Phone size={18} />
          </button>
          <button className="header-action-btn" title="Video Call" id="video-call-btn" onClick={() => onCallStart && onCallStart('video')}>
            <Video size={18} />
          </button>
          <div className="chat-options-container">
            <button 
              className="header-action-btn" 
              title="More" 
              id="more-options-btn"
              onClick={() => setShowOptions(!showOptions)}
            >
              <MoreVertical size={18} />
            </button>
            {showOptions && (
              <div className="chat-options-dropdown">
                <button className="chat-option-item" onClick={() => { setShowContactInfo(true); setShowOptions(false); }}>
                  View Contact
                </button>
                <button className="chat-option-item danger" onClick={() => { setMessagesClearedAt(new Date()); setShowOptions(false); }}>
                  Clear Chat
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="chat-messages">
        {(!messages || messages.filter(m => !messagesClearedAt || new Date(m.createdAt) > messagesClearedAt).length === 0) ? (
          <div className="chat-empty">
            <div className="chat-empty-icon" style={{ background: getAvatarColor(chatName) }}>
              {isGroup ? <Users size={28} /> : getInitials(chatName)}
            </div>
            <h4>Start a conversation with {chatName}</h4>
            <p>Send a message to begin chatting</p>
          </div>
        ) : (
          <>
            {messages.filter(m => !messagesClearedAt || new Date(m.createdAt) > messagesClearedAt).map((msg, idx) => {
              const isMine = msg.sender._id === user._id || msg.sender === user._id;
              const showAvatar = !isMine && (
                idx === 0 || 
                messages[idx - 1]?.sender._id !== msg.sender._id
              );
              const showTime = (
                idx === messages.length - 1 ||
                messages[idx + 1]?.sender._id !== msg.sender._id ||
                new Date(messages[idx + 1]?.createdAt) - new Date(msg.createdAt) > 60000
              );

              return (
                <MessageBubble
                  key={msg._id}
                  message={msg}
                  isMine={isMine}
                  showAvatar={showAvatar}
                  showTime={showTime}
                  isGroup={isGroup}
                  currentUserId={user._id}
                />
              );
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Voice Recorder */}
      {showVoiceRecorder && (
        <VoiceRecorder
          onSend={handleVoiceSend}
          onCancel={() => setShowVoiceRecorder(false)}
        />
      )}

      {/* Message Input */}
      <form className="chat-input-bar" onSubmit={handleSend}>
        <div className="emoji-picker-container" style={{ position: 'relative' }}>
          <button
            type="button"
            className={`input-action-btn ${showEmojiPicker ? 'active' : ''}`}
            title="Emoji"
            id="emoji-btn"
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
          >
            <Smile size={20} />
          </button>
          
          {showEmojiPicker && (
            <div className="emoji-picker-popup" style={{ position: 'absolute', bottom: '100%', left: '0', marginBottom: '10px', zIndex: 100 }}>
              <EmojiPicker 
                onEmojiClick={(emojiObject) => {
                  setInput(prev => prev + emojiObject.emoji);
                }} 
                theme="dark" 
              />
            </div>
          )}
        </div>

        <input
          ref={inputRef}
          type="text"
          placeholder="Type a message..."
          value={input}
          onChange={e => { setInput(e.target.value); emitTyping(); }}
          className="chat-text-input"
          id="message-input"
        />

        <button
          type="button"
          className={`input-action-btn mic-btn ${showVoiceRecorder ? 'active' : ''}`}
          onClick={() => setShowVoiceRecorder(!showVoiceRecorder)}
          title="Voice Message"
          id="voice-msg-btn"
        >
          <Mic size={20} />
        </button>

        <button
          type="submit"
          className="send-btn"
          disabled={!input.trim()}
          id="send-btn"
        >
          <Send size={18} />
        </button>
      </form>

      {/* Modals */}
      {showContactInfo && (
        <ContactInfoModal 
          chatData={data} 
          isGroup={isGroup}
          isOnline={isOnline}
          onClose={() => setShowContactInfo(false)} 
        />
      )}
    </div>
  );
}
