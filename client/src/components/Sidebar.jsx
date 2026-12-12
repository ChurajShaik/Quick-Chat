import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  MessageCircle, Users, Search, Plus, LogOut, Menu, 
  ChevronLeft, Sparkles 
} from 'lucide-react';
import './Sidebar.css';
import './SidebarStories.css';
import StoryViewer from './StoryViewer';
import { getStories, addStory } from '../utils/api';
import { useEffect } from 'react';

export default function Sidebar({ 
  contacts, groups, activeChat, onSelectChat, 
  onCreateGroup, onlineUsers, isOpen, onToggle 
}) {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState('chats'); // 'chats' | 'groups'
  const [search, setSearch] = useState('');
  const [stories, setStories] = useState([]);
  const [isViewingStory, setIsViewingStory] = useState(false);
  const [activeStoryIndex, setActiveStoryIndex] = useState(0);

  useEffect(() => {
    fetchStories();
  }, []);

  const fetchStories = async () => {
    try {
      const res = await getStories();
      setStories(res.data);
    } catch(err) { console.error('Failed to fetch stories', err); }
  }

  const handleAddStory = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('media', file);
    try {
      await addStory(formData);
      fetchStories();
    } catch(err) {
      console.error('Failed to upload story', err);
    }
  };

  const filteredContacts = contacts.filter(c =>
    c.username.toLowerCase().includes(search.toLowerCase())
  );

  const filteredGroups = groups.filter(g =>
    g.name.toLowerCase().includes(search.toLowerCase())
  );

  const isUserOnline = (userId) => onlineUsers.includes(userId);

  const getInitials = (name) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getAvatarColor = (name) => {
    const colors = [
      'hsl(250, 70%, 55%)', 'hsl(280, 60%, 55%)', 'hsl(200, 70%, 50%)',
      'hsl(340, 65%, 55%)', 'hsl(160, 60%, 45%)', 'hsl(30, 70%, 50%)',
      'hsl(190, 70%, 45%)', 'hsl(310, 55%, 50%)'
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  return (
    <>
      <button className="sidebar-toggle-mobile" onClick={onToggle} id="sidebar-toggle">
        <Menu size={20} />
      </button>

      <div className={`sidebar ${isOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
        {/* Header */}
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="sidebar-logo">
              <MessageCircle size={22} strokeWidth={2} />
            </div>
            <span className="sidebar-title">QuickChat</span>
            <Sparkles size={14} className="sidebar-sparkle" />
          </div>
          <button className="sidebar-close-btn" onClick={onToggle}>
            <ChevronLeft size={20} />
          </button>
        </div>

        {/* Stories Tray */}
        <div className="sidebar-stories-tray">
          <div className="story-bubble">
            <label className="story-avatar-container add-story" style={{cursor: 'pointer'}}>
              <div className="story-avatar-inner" style={{background: 'var(--bg-primary)'}}>
                <Plus size={20} />
              </div>
              <input type="file" hidden accept="image/*,video/*" onChange={handleAddStory} />
            </label>
            <span>Add Story</span>
          </div>
          {stories.map((story, idx) => (
            <div className="story-bubble" key={story._id} onClick={() => { setActiveStoryIndex(idx); setIsViewingStory(true); }}>
              <div className="story-avatar-container">
                <div className="story-avatar-inner" style={{ background: getAvatarColor(story.user?.username || '?') }}>
                  {story.user?.avatar ? <img src={story.user.avatar} style={{width:'100%', borderRadius:'50%'}} /> : getInitials(story.user?.username || '?')}
                </div>
              </div>
              <span>{story.user?.username}</span>
            </div>
          ))}
        </div>
        
        {isViewingStory && (
          <StoryViewer stories={stories} initialIndex={activeStoryIndex} onClose={() => setIsViewingStory(false)} />
        )}

        {/* Search */}
        <div className="sidebar-search">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            id="sidebar-search"
          />
        </div>

        {/* Tabs */}
        <div className="sidebar-tabs">
          <button
            className={`sidebar-tab ${tab === 'chats' ? 'active' : ''}`}
            onClick={() => setTab('chats')}
            id="tab-chats"
          >
            <MessageCircle size={16} />
            Chats
            {contacts.length > 0 && <span className="tab-badge">{contacts.length}</span>}
          </button>
          <button
            className={`sidebar-tab ${tab === 'groups' ? 'active' : ''}`}
            onClick={() => setTab('groups')}
            id="tab-groups"
          >
            <Users size={16} />
            Groups
            {groups.length > 0 && <span className="tab-badge">{groups.length}</span>}
          </button>
        </div>

        {/* Contact/Group Lists */}
        <div className="sidebar-list">
          {tab === 'chats' ? (
            filteredContacts.length > 0 ? (
              filteredContacts.map(contact => (
                <div
                  key={contact._id}
                  className={`sidebar-item ${
                    activeChat?.type === 'dm' && activeChat?.data._id === contact._id ? 'active' : ''
                  }`}
                  onClick={() => onSelectChat('dm', contact)}
                  id={`contact-${contact._id}`}
                >
                  <div className="item-avatar" style={{ background: getAvatarColor(contact.username) }}>
                    {getInitials(contact.username)}
                    <span className={`status-dot ${isUserOnline(contact._id) ? 'online' : 'offline'}`}></span>
                  </div>
                  <div className="item-info">
                    <span className="item-name">{contact.username}</span>
                    <span className="item-status">
                      {isUserOnline(contact._id) ? 'Online' : 'Offline'}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="sidebar-empty">
                <MessageCircle size={32} strokeWidth={1} />
                <p>No contacts found</p>
              </div>
            )
          ) : (
            <>
              <button className="create-group-btn" onClick={onCreateGroup} id="create-group-btn">
                <Plus size={18} />
                Create New Group
              </button>
              {filteredGroups.length > 0 ? (
                filteredGroups.map(group => (
                  <div
                    key={group._id}
                    className={`sidebar-item ${
                      activeChat?.type === 'group' && activeChat?.data._id === group._id ? 'active' : ''
                    }`}
                    onClick={() => onSelectChat('group', group)}
                    id={`group-${group._id}`}
                  >
                    <div className="item-avatar group-avatar" style={{ background: getAvatarColor(group.name) }}>
                      {getInitials(group.name)}
                    </div>
                    <div className="item-info">
                      <span className="item-name">{group.name}</span>
                      <span className="item-status">{group.members?.length || 0} members</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="sidebar-empty">
                  <Users size={32} strokeWidth={1} />
                  <p>No groups yet</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* User profile footer */}
        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="item-avatar" style={{ background: getAvatarColor(user?.username || 'U') }}>
              {getInitials(user?.username || 'U')}
              <span className="status-dot online"></span>
            </div>
            <div className="item-info">
              <span className="item-name">{user?.username}</span>
              <span className="item-status online-text">Online</span>
            </div>
          </div>
          <button className="logout-btn" onClick={logout} title="Logout" id="logout-btn">
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </>
  );
}
