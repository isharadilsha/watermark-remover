import React, { useRef, useState } from 'react';
import { CloudArrowUp } from '@phosphor-icons/react';
import './Uploader.css';

export default function Uploader({ onVideoSelect }) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('video/')) {
        onVideoSelect(file);
      } else {
        alert('Please upload a video file.');
      }
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type.startsWith('video/')) {
        onVideoSelect(file);
      } else {
        alert('Please upload a video file.');
      }
    }
  };

  return (
    <div className="uploader-container">
      <div 
        className={`upload-box ${isDragging ? 'dragging' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <div className="upload-border-glow"></div>
        <CloudArrowUp size={64} weight="duotone" className="upload-icon" />
        <h3 className="upload-title">Drag & Drop Video</h3>
        <p className="upload-subtitle">Click to Upload (max 1GB)</p>
        <input 
          type="file" 
          accept="video/*" 
          ref={fileInputRef}
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />
      </div>
      <button className="btn btn-primary upload-btn" onClick={() => fileInputRef.current?.click()}>
        UPLOAD VIDEO
      </button>
    </div>
  );
}
