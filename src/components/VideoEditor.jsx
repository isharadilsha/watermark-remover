import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import './VideoEditor.css';

const MIN_SIZE = 8; // minimum rect size in video pixels

function getHandles(rect) {
  const { x, y, width: w, height: h } = rect;
  return {
    nw: { x, y },
    n:  { x: x + w / 2, y },
    ne: { x: x + w, y },
    w:  { x, y: y + h / 2 },
    e:  { x: x + w, y: y + h / 2 },
    sw: { x, y: y + h },
    s:  { x: x + w / 2, y: y + h },
    se: { x: x + w, y: y + h },
  };
}

function hitHandle(px, py, rect, hs) {
  const handles = getHandles(rect);
  for (const [name, pos] of Object.entries(handles)) {
    if (Math.abs(px - pos.x) <= hs && Math.abs(py - pos.y) <= hs) return name;
  }
  return null;
}

function insideRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.width &&
         py >= rect.y && py <= rect.y + rect.height;
}

export default function VideoEditor({ user, videoFile, onCancel, onProcess }) {
  const { t } = useTranslation();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const wrapperRef = useRef(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [upscale, setUpscale] = useState('none'); // 'none' | '4k' | '8k'
  const [selectedOption, setSelectedOption] = useState('remove');

  // rect in NATIVE video pixels
  const [rect, setRect] = useState(null);
  const rectRef = useRef(null);

  // Interaction state
  const modeRef = useRef('idle');
  const dragStartRef = useRef({ x: 0, y: 0 });
  const resizeHandleRef = useRef(null);
  const rectBeforeDragRef = useRef(null);
  const rafRef = useRef(null);
  const pendingDrawRef = useRef(null);

  useEffect(() => { rectRef.current = rect; }, [rect]);

  useEffect(() => {
    if (videoFile) {
      const url = URL.createObjectURL(videoFile);
      setVideoUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [videoFile]);

  // ─── Get the EXACT rendered rect of the video element ───────────────────────
  const getVideoRenderBounds = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return null;
    const elemRect = video.getBoundingClientRect();
    const elemW = elemRect.width;
    const elemH = elemRect.height;
    const vw = video.videoWidth;
    const vh = video.videoHeight;

    const scaleX = elemW / vw;
    const scaleY = elemH / vh;
    const scale = Math.min(scaleX, scaleY); // contain = fit inside

    const rendW = vw * scale;
    const rendH = vh * scale;
    const offX = (elemW - rendW) / 2; // horizontal letterbox offset
    const offY = (elemH - rendH) / 2; // vertical letterbox offset

    return {
      left: elemRect.left + offX,
      top:  elemRect.top  + offY,
      width: rendW,
      height: rendH,
      scaleX: rendW / vw,
      scaleY: rendH / vh,
    };
  }, []);

  // ─── Convert client coords → native video pixel coords ──────────────────────
  const getNativeCoords = useCallback((clientX, clientY) => {
    const rb = getVideoRenderBounds();
    if (!rb) return { x: 0, y: 0 };
    return {
      x: (clientX - rb.left)  / rb.scaleX,
      y: (clientY - rb.top)   / rb.scaleY,
    };
  }, [getVideoRenderBounds]);

  // ─── Sync canvas to exactly cover the rendered video area ───────────────────
  const syncCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video || !video.videoWidth) return;
    const rb = getVideoRenderBounds();
    if (!rb) return;

    // Set internal resolution = native video size
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;

    // Position canvas to exactly overlay the rendered video
    const wrapperRect = wrapperRef.current?.getBoundingClientRect();
    if (!wrapperRect) return;
    canvas.style.width  = rb.width  + 'px';
    canvas.style.height = rb.height + 'px';
    canvas.style.left   = (rb.left - wrapperRect.left) + 'px';
    canvas.style.top    = (rb.top  - wrapperRect.top)  + 'px';
    canvas.style.transform = '';
  }, [getVideoRenderBounds]);

  // ─── Draw ────────────────────────────────────────────────────────────────────
  const scheduleDraw = useCallback((r) => {
    pendingDrawRef.current = r;
    if (rafRef.current) return; // already scheduled
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const toDraw = pendingDrawRef.current;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const { width: cw, height: ch } = canvas;

      ctx.clearRect(0, 0, cw, ch);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, cw, ch);

      if (!toDraw || toDraw.width <= 0 || toDraw.height <= 0) return;
      const { x, y, width: w, height: h } = toDraw;

      // Reveal
      ctx.clearRect(x, y, w, h);

      // Animated dashed border
      ctx.save();
      ctx.strokeStyle = '#00f2fe';
      ctx.lineWidth = Math.max(2, cw / 400);
      ctx.setLineDash([12, 6]);
      ctx.shadowColor = '#00f2fe';
      ctx.shadowBlur = 18;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.restore();

      // Inner highlight
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = 1;
      ctx.setLineDash([]);
      ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
      ctx.restore();

      // Corner handles
      const hs = Math.max(10, Math.min(cw / 60, 20));
      const handles = getHandles({ x, y, width: w, height: h });
      ctx.save();
      for (const [name, pos] of Object.entries(handles)) {
        const isCorner = name.length === 2;
        ctx.fillStyle = isCorner ? '#00f2fe' : 'rgba(0,242,254,0.7)';
        ctx.shadowColor = '#00f2fe';
        ctx.shadowBlur = isCorner ? 12 : 6;
        const size = isCorner ? hs : hs * 0.75;
        ctx.fillRect(pos.x - size / 2, pos.y - size / 2, size, size);
      }
      ctx.restore();

      // Dimension label
      ctx.save();
      const fontSize = Math.max(14, cw / 55);
      ctx.font = `600 ${fontSize}px Inter, sans-serif`;
      const label = `${Math.round(w)} × ${Math.round(h)} px`;
      const tw = ctx.measureText(label).width;
      const lx = Math.min(x, cw - tw - 12);
      const ly = y > fontSize + 16 ? y - 10 : y + h + fontSize + 6;
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.beginPath();
      ctx.roundRect(lx - 6, ly - fontSize, tw + 12, fontSize + 8, 4);
      ctx.fill();
      ctx.fillStyle = '#00f2fe';
      ctx.shadowColor = '#00f2fe';
      ctx.shadowBlur = 6;
      ctx.fillText(label, lx, ly);
      ctx.restore();
    });
  }, []);

  const clampRect = useCallback((r) => {
    const video = videoRef.current;
    if (!video) return r;
    const vw = video.videoWidth, vh = video.videoHeight;
    let { x, y, width, height } = r;
    width  = Math.max(MIN_SIZE, Math.min(width,  vw - x));
    height = Math.max(MIN_SIZE, Math.min(height, vh - y));
    x = Math.max(0, Math.min(x, vw - width));
    y = Math.max(0, Math.min(y, vh - height));
    return { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) };
  }, []);

  const getHandleSize = useCallback(() => {
    const video = videoRef.current;
    if (!video) return 14;
    return Math.max(14, Math.min(video.videoWidth / 50, 30));
  }, []);

  const getCursorForCoord = useCallback((nx, ny) => {
    const r = rectRef.current;
    if (!r) return 'crosshair';
    const hs = getHandleSize();
    const hit = hitHandle(nx, ny, r, hs);
    if (hit) {
      const cursors = { nw:'nw-resize', ne:'ne-resize', sw:'sw-resize', se:'se-resize',
                        n:'n-resize', s:'s-resize', w:'w-resize', e:'e-resize' };
      return cursors[hit];
    }
    if (insideRect(nx, ny, r)) return 'move';
    return 'crosshair';
  }, [getHandleSize]);

  // ─── Pointer events ───────────────────────────────────────────────────────
  const handlePointerDown = useCallback((e) => {
    e.preventDefault();
    canvasRef.current?.setPointerCapture(e.pointerId);
    const { x, y } = getNativeCoords(e.clientX, e.clientY);
    const r = rectRef.current;
    const hs = getHandleSize();

    if (r) {
      const hit = hitHandle(x, y, r, hs);
      if (hit) {
        modeRef.current = 'resize';
        resizeHandleRef.current = hit;
        dragStartRef.current = { x, y };
        rectBeforeDragRef.current = { ...r };
        return;
      }
      if (insideRect(x, y, r)) {
        modeRef.current = 'move';
        dragStartRef.current = { x, y };
        rectBeforeDragRef.current = { ...r };
        return;
      }
    }

    modeRef.current = 'draw';
    dragStartRef.current = { x, y };
    setRect(null);
    rectRef.current = null;
    scheduleDraw(null);
  }, [getNativeCoords, getHandleSize, scheduleDraw]);

  const handlePointerMove = useCallback((e) => {
    const { x, y } = getNativeCoords(e.clientX, e.clientY);
    canvasRef.current.style.cursor = getCursorForCoord(x, y);

    const mode = modeRef.current;
    if (mode === 'idle') return;

    if (mode === 'draw') {
      const rawW = x - dragStartRef.current.x;
      const rawH = y - dragStartRef.current.y;
      scheduleDraw({
        x: rawW < 0 ? x : dragStartRef.current.x,
        y: rawH < 0 ? y : dragStartRef.current.y,
        width: Math.abs(rawW),
        height: Math.abs(rawH),
      });
    } else if (mode === 'move') {
      const dx = x - dragStartRef.current.x;
      const dy = y - dragStartRef.current.y;
      const prev = rectBeforeDragRef.current;
      const updated = clampRect({ ...prev, x: prev.x + dx, y: prev.y + dy });
      rectRef.current = updated;
      scheduleDraw(updated);
    } else if (mode === 'resize') {
      const prev = rectBeforeDragRef.current;
      const handle = resizeHandleRef.current;
      let { x: rx, y: ry, width: rw, height: rh } = prev;

      if (handle.includes('e')) rw = Math.max(MIN_SIZE, x - rx);
      if (handle.includes('s')) rh = Math.max(MIN_SIZE, y - ry);
      if (handle.includes('w')) { rw = Math.max(MIN_SIZE, prev.x + prev.width - x); rx = x; }
      if (handle.includes('n')) { rh = Math.max(MIN_SIZE, prev.y + prev.height - y); ry = y; }

      const updated = clampRect({ x: rx, y: ry, width: rw, height: rh });
      rectRef.current = updated;
      scheduleDraw(updated);
    }
  }, [getNativeCoords, getCursorForCoord, scheduleDraw, clampRect]);

  const handlePointerUp = useCallback((e) => {
    const { x, y } = getNativeCoords(e.clientX, e.clientY);
    const mode = modeRef.current;

    if (mode === 'draw') {
      const rawW = x - dragStartRef.current.x;
      const rawH = y - dragStartRef.current.y;
      const normX = rawW < 0 ? x : dragStartRef.current.x;
      const normY = rawH < 0 ? y : dragStartRef.current.y;
      const normW = Math.abs(rawW);
      const normH = Math.abs(rawH);
      if (normW > MIN_SIZE && normH > MIN_SIZE) {
        const final = clampRect({ x: normX, y: normY, width: normW, height: normH });
        setRect(final);
        rectRef.current = final;
        scheduleDraw(final);
      } else {
        setRect(null);
        rectRef.current = null;
        scheduleDraw(null);
      }
    } else if (mode === 'move' || mode === 'resize') {
      if (rectRef.current) setRect({ ...rectRef.current });
    }

    modeRef.current = 'idle';
  }, [getNativeCoords, clampRect, scheduleDraw]);

  const handleVideoLoad = useCallback(() => {
    syncCanvas();
    scheduleDraw(null);
  }, [syncCanvas, scheduleDraw]);

  // Re-sync on resize
  useEffect(() => {
    const ro = new ResizeObserver(() => {
      syncCanvas();
      if (rectRef.current) scheduleDraw(rectRef.current);
      else scheduleDraw(null);
    });
    if (wrapperRef.current) ro.observe(wrapperRef.current);
    return () => ro.disconnect();
  }, [syncCanvas, scheduleDraw]);

  const handleClear = () => {
    setRect(null);
    rectRef.current = null;
    scheduleDraw(null);
  };

  const hasUpscaleOption = selectedOption === 'upscale' || selectedOption === 'both';

  return (
    <div className="editor-container">
      <div className="editor-header">
        <h2>{t('editor.title')}</h2>
        <p>{t('editor.subtitle')}
          {rect && (
            <span className="selection-info">
              &nbsp;✓ {rect.width} × {rect.height} px at ({rect.x}, {rect.y})
            </span>
          )}
        </p>
      </div>

      <div className="video-wrapper" ref={wrapperRef}>
        {videoUrl && (
          <video
            ref={videoRef}
            src={videoUrl}
            className="editor-video"
            onLoadedMetadata={handleVideoLoad}
            autoPlay
            loop
            muted
            playsInline
          />
        )}
        <canvas
          ref={canvasRef}
          className="editor-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        />
      </div>

      <div className="editor-options-container">
        <div className="editor-sidebar glass-panel">
          <h3>{t('editor.processing_options')}</h3>
          
          <div className="options-group">
            <div 
              className={`option-card ${selectedOption === 'remove' ? 'selected' : ''}`}
              onClick={() => setSelectedOption('remove')}
            >
              <div className="option-header">
                <input type="radio" checked={selectedOption === 'remove'} readOnly />
                <h4>{t('editor.remove_watermark')}</h4>
              </div>
              <p>{t('editor.remove_desc')}</p>
            </div>
            
            <div 
              className={`option-card ${selectedOption === 'upscale' ? 'selected' : ''}`}
              onClick={() => setSelectedOption('upscale')}
            >
              <div className="option-header">
                <input type="radio" checked={selectedOption === 'upscale'} readOnly />
                <h4>{t('editor.upscale_video')}</h4>
              </div>
              <p>{t('editor.upscale_desc')}</p>
            </div>
            
            <div 
              className={`option-card ${selectedOption === 'both' ? 'selected' : ''}`}
              onClick={() => setSelectedOption('both')}
            >
              <div className="option-header">
                <input type="radio" checked={selectedOption === 'both'} readOnly />
                <h4>{t('editor.remove_and_upscale')}</h4>
              </div>
              <p>{t('editor.both_desc')}</p>
            </div>
          </div>
          
          {hasUpscaleOption && user?.tier !== 'free' && (
            <div style={{ marginTop: '20px' }}>
              <h4 style={{ marginBottom: '10px' }}>Select Resolution</h4>
              <select 
                className="upscale-select" 
                value={upscale === 'none' ? '4k' : upscale} 
                onChange={(e) => setUpscale(e.target.value)}
              >
                <option value="4k">4K Ultra HD</option>
                {user?.tier === 'pro' && <option value="8k">8K Super HD</option>}
              </select>
            </div>
          )}
          
          <div className="action-buttons" style={{ marginTop: '20px' }}>
            {user?.tier === 'free' && user?.videos_processed_today >= 2 ? (
              <div style={{ color: '#ef4444', fontSize: '0.9rem', marginTop: '10px' }}>
                {t('editor.limit_reached')}
              </div>
            ) : (
              <button 
                className="btn btn-primary" 
                onClick={() => {
                   const finalUpscale = hasUpscaleOption ? (upscale === 'none' ? '4k' : upscale) : 'none';
                   const mode = selectedOption === 'both' ? 'both' : (selectedOption === 'remove' ? 'remove_watermark' : 'upscale_only');
                   onProcess(selectedOption !== 'upscale' ? rect : null, finalUpscale, mode);
                }}
                disabled={(selectedOption !== 'upscale' && !rect)}
                style={{ width: '100%' }}
              >
                {(selectedOption !== 'upscale' && !rect) ? t('editor.select_area') : 
                 (selectedOption === 'remove' ? t('editor.remove_only') : 
                  selectedOption === 'upscale' ? t('editor.upscale_only') : t('editor.process_both'))}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="editor-actions">
        <button className="btn btn-ghost" onClick={onCancel}>← {t('editor.back')}</button>
        {rect && <button className="btn btn-ghost" onClick={handleClear}>🗑 {t('editor.clear_selection')}</button>}
      </div>
    </div>
  );
}
