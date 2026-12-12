import { useState, useRef, useEffect } from 'react';
import { Mic, Square, Send, X, Trash2 } from 'lucide-react';
import './VoiceRecorder.css';

export default function VoiceRecorder({ onSend, onCancel }) {
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [duration, setDuration] = useState(0);
  const [audioUrl, setAudioUrl] = useState(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(t => t.stop());
      };

      mediaRecorder.start();
      setRecording(true);
      setDuration(0);

      timerRef.current = setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Microphone access denied:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current?.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    clearInterval(timerRef.current);
    setRecording(false);
  };

  const handleSend = () => {
    if (audioBlob) {
      onSend(audioBlob);
    }
  };

  const handleDiscard = () => {
    setAudioBlob(null);
    setAudioUrl(null);
    setDuration(0);
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="voice-recorder">
      <button className="vr-close" onClick={onCancel} title="Close" id="vr-close-btn">
        <X size={18} />
      </button>

      {!recording && !audioBlob && (
        <div className="vr-start">
          <button className="vr-record-btn" onClick={startRecording} id="vr-record-btn">
            <Mic size={24} />
          </button>
          <span className="vr-label">Tap to record</span>
        </div>
      )}

      {recording && (
        <div className="vr-recording">
          <div className="vr-pulse">
            <Mic size={20} />
          </div>
          <span className="vr-timer">{formatTime(duration)}</span>
          <div className="vr-wave-live">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="vr-wave-bar"
                style={{ animationDelay: `${i * 0.1}s` }}
              />
            ))}
          </div>
          <button className="vr-stop-btn" onClick={stopRecording} id="vr-stop-btn">
            <Square size={16} />
          </button>
        </div>
      )}

      {audioBlob && !recording && (
        <div className="vr-preview">
          <audio src={audioUrl} controls className="vr-audio" />
          <span className="vr-duration">{formatTime(duration)}</span>
          <div className="vr-actions">
            <button className="vr-discard-btn" onClick={handleDiscard} title="Discard" id="vr-discard-btn">
              <Trash2 size={16} />
            </button>
            <button className="vr-send-btn" onClick={handleSend} title="Send" id="vr-send-btn">
              <Send size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
