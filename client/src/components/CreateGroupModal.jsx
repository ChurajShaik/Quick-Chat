import { useState } from 'react';
import { createGroup } from '../utils/api';
import { X, Users, Plus, Check, Search } from 'lucide-react';
import './CreateGroupModal.css';

export default function CreateGroupModal({ contacts, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const filteredContacts = contacts.filter(c =>
    c.username.toLowerCase().includes(search.toLowerCase())
  );

  const toggleMember = (userId) => {
    setSelectedMembers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Group name is required');
      return;
    }
    setLoading(true);
    setError('');

    try {
      const res = await createGroup({
        name: name.trim(),
        description: description.trim(),
        members: selectedMembers
      });
      onCreated(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create group');
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (n) => n.split(' ').map(x => x[0]).join('').toUpperCase().slice(0, 2);

  const getAvatarColor = (n) => {
    const colors = [
      'hsl(250, 70%, 55%)', 'hsl(280, 60%, 55%)', 'hsl(200, 70%, 50%)',
      'hsl(340, 65%, 55%)', 'hsl(160, 60%, 45%)', 'hsl(30, 70%, 50%)'
    ];
    let hash = 0;
    for (let i = 0; i < n.length; i++) hash = n.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-content">
        <div className="modal-header">
          <div className="modal-title-row">
            <Users size={22} className="modal-icon" />
            <h3>Create New Group</h3>
          </div>
          <button className="modal-close" onClick={onClose} id="modal-close-btn">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          <div className="modal-field">
            <label>Group Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Enter group name..."
              maxLength={50}
              id="group-name-input"
            />
          </div>

          <div className="modal-field">
            <label>Description <span className="optional">(optional)</span></label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="What's this group about?"
              maxLength={200}
              id="group-desc-input"
            />
          </div>

          <div className="modal-field">
            <label>Add Members</label>
            <div className="member-search">
              <Search size={14} className="member-search-icon" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search contacts..."
                id="member-search-input"
              />
            </div>

            {selectedMembers.length > 0 && (
              <div className="selected-members">
                {selectedMembers.map(id => {
                  const contact = contacts.find(c => c._id === id);
                  return contact ? (
                    <div key={id} className="selected-chip" onClick={() => toggleMember(id)}>
                      <span>{contact.username}</span>
                      <X size={12} />
                    </div>
                  ) : null;
                })}
              </div>
            )}

            <div className="member-list">
              {filteredContacts.map(contact => (
                <div
                  key={contact._id}
                  className={`member-item ${selectedMembers.includes(contact._id) ? 'selected' : ''}`}
                  onClick={() => toggleMember(contact._id)}
                  id={`member-${contact._id}`}
                >
                  <div className="member-avatar" style={{ background: getAvatarColor(contact.username) }}>
                    {getInitials(contact.username)}
                  </div>
                  <span className="member-name">{contact.username}</span>
                  <div className={`member-check ${selectedMembers.includes(contact._id) ? 'checked' : ''}`}>
                    {selectedMembers.includes(contact._id) ? <Check size={14} /> : <Plus size={14} />}
                  </div>
                </div>
              ))}
              {filteredContacts.length === 0 && (
                <p className="no-members">No contacts found</p>
              )}
            </div>
          </div>

          {error && <div className="modal-error">{error}</div>}

          <button type="submit" className="modal-submit" disabled={loading} id="create-group-submit">
            {loading ? (
              <div className="modal-spinner"></div>
            ) : (
              <>
                <Users size={18} />
                Create Group
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
