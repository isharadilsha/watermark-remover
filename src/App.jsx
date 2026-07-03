import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Navbar from './components/Navbar'
import Uploader from './components/Uploader'
import VideoEditor from './components/VideoEditor'
import Auth from './components/Auth'
import Pricing from './components/Pricing'
import './App.css'

function App() {
  const { t } = useTranslation();
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [showPricing, setShowPricing] = useState(false)

  const [videoFile, setVideoFile] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState('')
  const [isDone, setIsDone] = useState(false)
  const [processedUrl, setProcessedUrl] = useState(null)

  const handleVideoSelect = (file) => {
    setVideoFile(file)
  }

  const handleCancel = () => {
    setVideoFile(null)
  }

  const handleProcess = async (rect, upscale = 'none', mode = 'remove_watermark') => {
    console.log("Processing watermark at:", rect, "upscale:", upscale, "mode:", mode)
    setIsProcessing(true)
    setProgress('Uploading video...')
    
    try {
      const formData = new FormData();
      formData.append('video', videoFile);
      if (rect) formData.append('rect', JSON.stringify(rect));
      formData.append('upscale', upscale);
      formData.append('mode', mode);

      setProgress('Starting AI Processor...')

      const response = await fetch('/remove-watermark', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to start video processing');
      }

      const data = await response.json();
      const taskId = data.task_id;
      
      // Poll progress
      let isComplete = false;
      while (!isComplete) {
        await new Promise(r => setTimeout(r, 500));
        const res = await fetch(`/progress/${taskId}`);
        const pollData = await res.json();
        
        if (pollData.status === 'error') {
          throw new Error(pollData.error_msg || 'An error occurred during AI processing');
        }
        
        if (pollData.status === 'done') {
          isComplete = true;
        } else {
          setProgress(`Processing AI... ${pollData.progress}%`);
        }
      }

      setProgress('Finalizing output...')
      const finalRes = await fetch(`/download/${taskId}`);
      if (!finalRes.ok) {
        throw new Error('Failed to download final video');
      }
      
      const blob = await finalRes.blob();
      const url = URL.createObjectURL(blob);
      setProcessedUrl(url);
      setIsProcessing(false);
      setIsDone(true);
    } catch (error) {
      console.error(error);
      alert('Error processing video: ' + error.message);
      setIsProcessing(false);
    }
  }

  const handleDownload = () => {
    if (!processedUrl) return;
    const a = document.createElement('a');
    a.href = processedUrl;
    a.download = 'watermark_removed.mp4';
    a.click();
  }

  const handleRestart = () => {
    if (processedUrl) URL.revokeObjectURL(processedUrl);
    setVideoFile(null)
    setIsDone(false)
    setProcessedUrl(null)
    setProgress('')
  }

  const handleLogout = () => {
    setUser(null);
    setToken(null);
  };

  if (!user) {
    return <Auth onLoginSuccess={(u, t) => { setUser(u); setToken(t); }} />;
  }

  if (showPricing) {
    return (
      <div className="app-container">
         <Navbar user={user} onLogoutClick={handleLogout} onPricingClick={() => setShowPricing(false)} />
         <div className="bg-orb orb-1"></div>
         <div className="bg-orb orb-2"></div>
         <div className="bg-orb orb-3"></div>
         <main className="main-content" style={{ zIndex: 10 }}>
            <Pricing 
              user={user} 
              token={token}
              onCancel={() => setShowPricing(false)} 
              onUpgradeSuccess={(tier) => {
                setUser({ ...user, tier: tier });
                setShowPricing(false);
              }} 
            />
         </main>
      </div>
    );
  }

  return (
    <div className="app-container">
      <Navbar user={user} onLogoutClick={handleLogout} onPricingClick={() => setShowPricing(true)} />
      
      {/* Animated background orbs */}
      <div className="bg-orb orb-1"></div>
      <div className="bg-orb orb-2"></div>
      <div className="bg-orb orb-3"></div>

      <main className="main-content">
        {!videoFile && !isProcessing && !isDone && (
          <div className="hero-section">
            <div className="hero-text">
              <div className="hero-badge">
                <span className="badge-dot"></span>
                {t('app.badge')}
              </div>
              <h1 className="hero-title">
                {t('app.hero_title_part1')}<br/>{t('app.hero_title_part2')} <span className="text-gradient">{t('app.hero_title_gradient')}</span>
              </h1>
              <p className="hero-subtitle">
                {t('app.hero_subtitle')}
              </p>

              {/* Feature pills */}
              <div className="feature-pills">
                <div className="pill">
                  <span className="pill-icon">⚡</span>
                  {t('app.pill1')}
                </div>
                <div className="pill">
                  <span className="pill-icon">🎯</span>
                  {t('app.pill2')}
                </div>
                <div className="pill">
                  <span className="pill-icon">📐</span>
                  {t('app.pill3')}
                </div>
              </div>

              <div className="uploader-wrapper">
                <Uploader onVideoSelect={handleVideoSelect} />
              </div>
            </div>
            
            <div className="hero-visual">
              <div className="glass-panel preview-card">
                <div className="preview-header">
                  <span className="preview-dot red"></span>
                  <span className="preview-dot yellow"></span>
                  <span className="preview-dot green"></span>
                  <span className="preview-title">{t('app.preview_title')}</span>
                </div>
                <div className="preview-images">
                  <div className="preview-image before">
                    <div className="watermark-overlay">WATERMARK</div>
                    <span className="badge">{t('app.before')}</span>
                  </div>
                  <div className="preview-image after">
                    <div className="clean-overlay">✓</div>
                    <span className="badge badge-success">{t('app.after')}</span>
                  </div>
                </div>
                <div className="preview-footer">
                  <div className="preview-stat">
                    <span className="stat-value">99.9%</span>
                    <span className="stat-label">{t('app.accuracy')}</span>
                  </div>
                  <div className="preview-stat">
                    <span className="stat-value">&lt;30s</span>
                    <span className="stat-label">{t('app.processing')}</span>
                  </div>
                  <div className="preview-stat">
                    <span className="stat-value">8K</span>
                    <span className="stat-label">{t('app.max_output')}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {videoFile && !isProcessing && !isDone && (
          <VideoEditor 
            user={user}
            videoFile={videoFile} 
            onCancel={handleCancel}
            onProcess={handleProcess}
          />
        )}

        {isProcessing && (
          <div className="processing-state">
            <div className="loader-ring">
              <div className="loader-ring-inner"></div>
            </div>
            <h2>Processing Your Video...</h2>
            <p className="progress-text">{progress}</p>
            <div className="processing-steps">
              <div className="step active">
                <div className="step-dot"></div>
                <span>Upload</span>
              </div>
              <div className="step-line"></div>
              <div className={`step ${progress.includes('Removing') || progress.includes('Finalizing') ? 'active' : ''}`}>
                <div className="step-dot"></div>
                <span>AI Removal</span>
              </div>
              <div className="step-line"></div>
              <div className={`step ${progress.includes('Finalizing') ? 'active' : ''}`}>
                <div className="step-dot"></div>
                <span>Finalize</span>
              </div>
            </div>
          </div>
        )}

        {isDone && (
          <div className="result-state">
            <div className="result-badge">
              <span className="result-checkmark">✓</span>
              Watermark Removed Successfully!
            </div>
            <h2>Your Video is Ready</h2>
            <div className="video-wrapper-result">
              <video src={processedUrl} className="result-video" controls autoPlay />
            </div>
            <div className="result-actions">
              <button className="btn btn-outline" onClick={handleRestart}>
                ← Process Another
              </button>
              <button className="btn btn-primary btn-download" onClick={handleDownload}>
                ⬇ Download Video
              </button>
            </div>
          </div>
        )}

      </main>
    </div>
  )
}

export default App
