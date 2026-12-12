import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('quickchat_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth
export const signup = (data) => api.post('/auth/signup', data);
export const login = (data) => api.post('/auth/login', data);
export const getMe = () => api.get('/auth/me');

// Users
export const getUsers = () => api.get('/users');
export const searchUsers = (q) => api.get(`/users/search?q=${q}`);
export const getUser = (id) => api.get(`/users/${id}`);

// Messages
export const getMessages = (recipientId) => api.get(`/messages/${recipientId}`);
export const getGroupMessages = (groupId) => api.get(`/messages/group/${groupId}`);
export const uploadVoice = (formData) => api.post('/messages/voice', formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
});
export const markSeen = (messageId) => api.put(`/messages/seen/${messageId}`);

// Groups
export const getGroups = () => api.get('/groups');
export const createGroup = (data) => api.post('/groups', data);
export const getGroup = (id) => api.get(`/groups/${id}`);
export const addMember = (groupId, userId) => api.put(`/groups/${groupId}/add-member`, { userId });
export const removeMember = (groupId, userId) => api.put(`/groups/${groupId}/remove-member`, { userId });

// Stories
export const getStories = () => api.get('/stories');
export const addStory = (formData) => api.post('/stories', formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
});

export default api;
