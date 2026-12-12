import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import './StoryViewer.css';

export default function StoryViewer({ stories, initialIndex = 0, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);

  const story = stories[currentIndex];
  // Helper for server images
  const mediaUrl = story?.mediaUrl?.startsWith('http') 
    ? story.mediaUrl 
    : `http://localhost:5000${story.mediaUrl}`;

  useEffect(() => {
    setProgress(0);
    if (!story) return;

    if (story.mediaType === 'image') {
      const duration = 5000;
      const interval = 50; 
      const step = (interval / duration) * 100;

      const timer = setInterval(() => {
        setProgress(p => {
          if (p + step >= 100) {
            handleNext();
            return 100;
          }
          return p + step;
        });
      }, interval);

      return () => clearInterval(timer);
    }
  }, [currentIndex, story]);

  const handleNext = () => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  if (!story) return null;

  return (
    <div className="story-viewer-overlay">
      <div className="story-progress-bar">
        <div className="story-progress-fill" style={{ width: `${progress}%` }}></div>
      </div>
      
      <div className="story-viewer-header">
        <div className="story-author-avatar">
          {story.user.avatar ? (
             <img src={story.user.avatar} alt="avatar" style={{width: '100%', borderRadius: '50%'}} />
          ) : (
            story.user.username.charAt(0).toUpperCase()
          )}
        </div>
        <div className="story-author-info">
          <h3>{story.user.username}</h3>
          <p className="story-time">{new Date(story.createdAt).toLocaleTimeString()}</p>
        </div>
        <button className="story-close-btn" onClick={onClose}>
          <X size={24} />
        </button>
      </div>

      <div className="story-media-container">
        {story.mediaType === 'video' ? (
          <video 
            src={mediaUrl} 
            className="story-media" 
            autoPlay 
            onEnded={handleNext}
            onTimeUpdate={(e) => {
              const p = (e.target.currentTime / e.target.duration) * 100;
              setProgress(p);
            }}
          />
        ) : (
          <img src={mediaUrl} alt="story" className="story-media" />
        )}
        
        <button className="story-nav-btn prev" onClick={handlePrev}></button>
        <button className="story-nav-btn next" onClick={handleNext}></button>
      </div>
    </div>
  );
}
