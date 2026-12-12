import { useState, useRef, useEffect, useCallback } from 'react';

export default function useWebRTC(socket, user) {
  const [callState, setCallState] = useState(null); // null | 'dialing' | 'incoming' | 'connected'
  const [callType, setCallType] = useState('audio');
  const [callerName, setCallerName] = useState('');
  const [callerSocketId, setCallerSocketId] = useState(null);
  
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const incomingSignalRef = useRef(null);

  // Helper to cleanup
  const cleanupCall = useCallback(() => {
    if (peerRef.current) {
      peerRef.current.close();
      peerRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    
    setCallState(null);
    setCallerSocketId(null);
    incomingSignalRef.current = null;
    setIsMicMuted(false);
    setIsVideoMuted(false);
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.on('call:incoming', (data) => {
      // data: { callerId, callerSocketId, callerInfo, type, signalData }
      setCallerSocketId(data.callerSocketId);
      setCallerName(data.callerInfo.username);
      setCallType(data.type);
      incomingSignalRef.current = data.signalData;
      setCallState('incoming');
    });

    socket.on('call:accepted', async (data) => {
      // data: { signalData, accepterSocketId }
      setCallerSocketId(data.accepterSocketId);
      if (peerRef.current) {
        try {
          await peerRef.current.setRemoteDescription(new RTCSessionDescription(data.signalData));
          setCallState('connected');
        } catch (err) {
          console.error("Failed to set remote desc on accept:", err);
        }
      }
    });

    socket.on('call:candidate', async (data) => {
      if (peerRef.current && peerRef.current.remoteDescription) {
        try {
          await peerRef.current.addIceCandidate(new RTCIceCandidate(data.candidate));
        } catch (err) {
          console.error("Error adding ice candidate:", err);
        }
      }
    });

    socket.on('call:rejected', () => {
      cleanupCall();
      alert('Call was rejected.');
    });

    socket.on('call:ended', () => {
      cleanupCall();
    });

    return () => {
      socket.off('call:incoming');
      socket.off('call:accepted');
      socket.off('call:candidate');
      socket.off('call:rejected');
      socket.off('call:ended');
    };
  }, [socket, cleanupCall]);

  const createPeer = (type, targetSocketId, isInitiator) => {
    const peer = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

    peer.onicecandidate = (event) => {
      if (event.candidate && targetSocketId) {
        socket.emit('call:candidate', { targetSocketId, candidate: event.candidate });
      }
    };

    peer.ontrack = (event) => {
      if (remoteVideoRef.current && event.streams[0]) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
    };

    // Add local tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        peer.addTrack(track, localStreamRef.current);
      });
    }

    return peer;
  };

  const startCall = async (recipientId, type, recipientName) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: type === 'video', 
        audio: true 
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      setCallType(type);
      setCallerName(recipientName);
      setCallState('dialing');

      const peer = createPeer(type, null, true); // Don't know their socket ID yet
      peerRef.current = peer;

      // When ICE gathering is complete or trickle, we need to send the offer
      // Let's send the offer first, then candidates trickle
      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);

      socket.emit('call:initiate', {
        recipientId,
        type,
        signalData: offer
      });

    } catch (err) {
      console.error('Failed to start call', err);
      alert('Media devices not accessible for ' + type + ' call');
    }
  };

  const acceptCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: callType === 'video', 
        audio: true 
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      const peer = createPeer(callType, callerSocketId, false);
      peerRef.current = peer;

      await peer.setRemoteDescription(new RTCSessionDescription(incomingSignalRef.current));
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);

      socket.emit('call:accept', {
        callerSocketId,
        signalData: answer
      });

      setCallState('connected');
    } catch (err) {
      console.error('Failed to accept call', err);
      rejectCall();
    }
  };

  const rejectCall = () => {
    if (callerSocketId) {
      socket.emit('call:reject', { callerSocketId });
    }
    cleanupCall();
  };

  const endCall = () => {
    if (callerSocketId) {
      socket.emit('call:end', { targetSocketId: callerSocketId });
    }
    cleanupCall();
  };

  const toggleAudio = () => {
    if (localStreamRef.current) {
      const track = localStreamRef.current.getAudioTracks()[0];
      if (track) {
        track.enabled = !track.enabled;
        setIsMicMuted(!track.enabled);
      }
    }
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const track = localStreamRef.current.getVideoTracks()[0];
      if (track) {
        track.enabled = !track.enabled;
        setIsVideoMuted(!track.enabled);
      }
    }
  };

  return {
    callState,
    callType,
    callerName,
    localVideoRef,
    remoteVideoRef,
    isMicMuted,
    isVideoMuted,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleAudio,
    toggleVideo
  };
}
