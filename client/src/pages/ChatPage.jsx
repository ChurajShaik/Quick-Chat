import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { getUsers, getGroups, getMessages, getGroupMessages } from '../utils/api';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import CreateGroupModal from '../components/CreateGroupModal';
import WelcomeScreen from '../components/WelcomeScreen';
import CallModal from '../components/CallModal';
import useWebRTC from '../hooks/useWebRTC';
import './ChatPage.css';

export default function ChatPage() {
  const { user } = useAuth();
  const { socket, onlineUsers } = useSocket();
  const webRTC = useWebRTC(socket, user);
  const [contacts, setContacts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [activeChat, setActiveChat] = useState(null); // { type: 'dm'|'group', data: {...} }
  const [messages, setMessages] = useState([]);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const activeChatRef = useRef(activeChat);

  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);

  // Fetch contacts and groups
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersRes, groupsRes] = await Promise.all([getUsers(), getGroups()]);
        setContacts(usersRes.data);
        setGroups(groupsRes.data);
      } catch (err) {
        console.error('Failed to fetch data:', err);
      }
    };
    fetchData();
  }, []);

  // Join group rooms
  useEffect(() => {
    if (socket && groups.length > 0) {
      groups.forEach(g => socket.emit('group:join', g._id));
    }
  }, [socket, groups]);

  // Load messages when active chat changes
  useEffect(() => {
    const loadMessages = async () => {
      if (!activeChat) return;
      try {
        let res;
        if (activeChat.type === 'dm') {
          res = await getMessages(activeChat.data._id);
        } else {
          res = await getGroupMessages(activeChat.data._id);
        }
        setMessages(res.data);
      } catch (err) {
        console.error('Failed to load messages:', err);
      }
    };
    loadMessages();
  }, [activeChat]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    const handleDMReceive = (message) => {
      const current = activeChatRef.current;
      if (
        current?.type === 'dm' &&
        (message.sender._id === current.data._id || message.sender._id === user._id)
      ) {
        setMessages(prev => [...prev, message]);
      }
    };

    const handleDMSent = (message) => {
      const current = activeChatRef.current;
      if (
        current?.type === 'dm' &&
        (message.recipient === current.data._id)
      ) {
        setMessages(prev => {
          const exists = prev.find(m => m._id === message._id);
          return exists ? prev : [...prev, message];
        });
      }
    };

    const handleGroupReceive = (message) => {
      const current = activeChatRef.current;
      if (current?.type === 'group' && message.group === current.data._id) {
        setMessages(prev => {
          const exists = prev.find(m => m._id === message._id);
          return exists ? prev : [...prev, message];
        });
      }
    };

    const handleSeenUpdate = ({ messageId, seenBy }) => {
      setMessages(prev =>
        prev.map(m => m._id === messageId ? { ...m, seenBy } : m)
      );
    };

    socket.on('message:receive', handleDMReceive);
    socket.on('message:sent', handleDMSent);
    socket.on('group:message:receive', handleGroupReceive);
    socket.on('message:seen:update', handleSeenUpdate);

    return () => {
      socket.off('message:receive', handleDMReceive);
      socket.off('message:sent', handleDMSent);
      socket.off('group:message:receive', handleGroupReceive);
      socket.off('message:seen:update', handleSeenUpdate);
    };
  }, [socket, user]);

  const handleSelectChat = useCallback((type, data) => {
    setActiveChat({ type, data });
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, []);

  const handleGroupCreated = (group) => {
    setGroups(prev => [group, ...prev]);
    setShowCreateGroup(false);
    if (socket) {
      socket.emit('group:join', group._id);
    }
    handleSelectChat('group', group);
  };

  return (
    <div className="chat-page">
      <Sidebar
        contacts={contacts}
        groups={groups}
        activeChat={activeChat}
        onSelectChat={handleSelectChat}
        onCreateGroup={() => setShowCreateGroup(true)}
        onlineUsers={onlineUsers}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />
      <div className={`chat-main ${!sidebarOpen ? 'chat-main-full' : ''}`}>
        {activeChat ? (
          <ChatWindow
            activeChat={activeChat}
            messages={messages}
            onlineUsers={onlineUsers}
            onBack={() => setSidebarOpen(true)}
            onCallStart={(type) => {
              if (activeChat.type === 'dm') {
                webRTC.startCall(activeChat.data._id, type, activeChat.data.username);
              } else {
                alert('Group calls are not supported yet.');
              }
            }}
          />
        ) : (
          <WelcomeScreen />
        )}
      </div>
      
      {webRTC.callState && (
        <CallModal
          callState={webRTC.callState}
          callType={webRTC.callType}
          callerName={webRTC.callerName}
          localVideoRef={webRTC.localVideoRef}
          remoteVideoRef={webRTC.remoteVideoRef}
          onAccept={webRTC.acceptCall}
          onReject={webRTC.rejectCall}
          onEnd={webRTC.endCall}
          onToggleAudio={webRTC.toggleAudio}
          onToggleVideo={webRTC.toggleVideo}
          isMicMuted={webRTC.isMicMuted}
          isVideoMuted={webRTC.isVideoMuted}
        />
      )}

      {showCreateGroup && (
        <CreateGroupModal
          contacts={contacts}
          onClose={() => setShowCreateGroup(false)}
          onCreated={handleGroupCreated}
        />
      )}
    </div>
  );
}
