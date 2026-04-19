import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { Camera, ShieldCheck, AlertCircle, Loader2, X } from 'lucide-react';

export default function Stream() {
  const [pairingCode, setPairingCode] = useState('');
  const [status, setStatus] = useState('idle'); // 'idle', 'streaming', 'error'
  const [error, setError] = useState('');
  const [useTestImage, setUseTestImage] = useState(true);
  const [testImage, setTestImage] = useState(null);
  
  const socketRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamIntervalRef = useRef(null);
  const isStreamingRef = useRef(false); // CRITICAL: To avoid closure stale states
  const useTestImageRef = useRef(true); 
  const testImageRef = useRef(null);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const codeFromUrl = urlParams.get('code');
    if (codeFromUrl) setPairingCode(codeFromUrl);

    socketRef.current = io('http://' + window.location.hostname + ':8000', {
      transports: ['websocket']
    });

    socketRef.current.on('pairing_success', () => {
      console.log("✅ PAIRING SUCCESS: AI is ready.");
      isStreamingRef.current = true;
      setStatus('streaming');
      startStreaming();
    });

    socketRef.current.on('pairing_error', (data) => {
      console.error("❌ PAIRING ERROR:", data.message);
      isStreamingRef.current = false;
      setStatus('idle');
      setError(data.message);
    });

    return () => {
      isStreamingRef.current = false;
      if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (re) => {
        setTestImage(re.target.result);
        testImageRef.current = re.target.result; // Update Ref immediately
      };
      reader.readAsDataURL(file);
    }
  };

  const requestCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: { ideal: 480 }, 
          height: { ideal: 270 },
          frameRate: { ideal: 30 }
        },
        audio: false
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      return true;
    } catch (err) {
      setError("Camera access denied. Please enable camera permissions.");
      return false;
    }
  };

  const startStreaming = () => {
    if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
    
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 270;
    const ctx = canvas.getContext('2d');

    streamIntervalRef.current = setInterval(() => {
      if (socketRef.current && status === 'streaming') {
        if (useTestImage && testImage) {
          socketRef.current.emit('stream_frame', testImage);
        } else if (videoRef.current) {
          ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
          const data = canvas.toDataURL('image/jpeg', 0.5); // 0.5 quality for performance
          socketRef.current.emit('stream_frame', data);
        }
      }
    }, 1000 / 10); // 10 FPS for test/performance
  };

  const stopStreaming = () => {
    if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(track => track.stop());
    }
  };

  const handlePair = async () => {
    if (pairingCode.length !== 6) {
      setError("Please enter a valid 6-digit code.");
      return;
    }
    if (useTestImage && !testImage) {
      setError("Please upload a test image first.");
      return;
    }
    setError('');
    setStatus('connecting');
    
    if (!useTestImage) {
      const hasCamera = await requestCamera();
      if (!hasCamera) {
        setStatus('idle');
        return;
      }
    }
    socketRef.current.emit('join_stream', { code: pairingCode });
  };

  return (
    <div className="min-h-screen bg-primary flex flex-col items-center justify-center p-6 text-background">
      <div className="max-w-md w-full card !bg-white !text-primary shadow-2xl overflow-hidden fade-in-up">
        <div className="p-8 space-y-6">
          <div className="flex flex-col items-center text-center">
            <div className="bg-accent/10 p-4 rounded-full mb-4">
              <Camera className="w-10 h-10 text-accent" />
            </div>
            <h1 className="text-2xl font-bold">Traffic Cam Unit</h1>
          </div>

          {status === 'idle' && (
            <div className="space-y-4">
              <div className="flex bg-surface p-1 rounded-xl gap-1">
                <button 
                  onClick={() => setUseTestImage(false)}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${!useTestImage ? 'bg-white shadow text-accent' : 'text-secondary'}`}
                >LIVE CAMERA</button>
                <button 
                  onClick={() => setUseTestImage(true)}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${useTestImage ? 'bg-white shadow text-accent' : 'text-secondary'}`}
                >TEST IMAGE</button>
              </div>

              {useTestImage && (
                <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center">
                   {testImage ? (
                     <div className="relative">
                       <img src={testImage} className="rounded-lg h-32 w-full object-cover border" />
                       <button onClick={() => setTestImage(null)} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg border-2 border-white"><X className="w-4 h-4"/></button>
                     </div>
                   ) : (
                     <label className="cursor-pointer block py-4">
                        <span className="text-xs text-secondary font-bold">Click to upload traffic image</span>
                        <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                     </label>
                   )}
                </div>
              )}

              <input
                type="text"
                placeholder="6-DIGIT CODE"
                className="w-full text-center text-3xl font-black tracking-[0.5em] py-4 border-2 border-gray-100 rounded-xl focus:border-accent outline-none uppercase"
                maxLength={6}
                value={pairingCode}
                onChange={(e) => setPairingCode(e.target.value.replace(/[^0-9]/g, ''))}
              />
              {error && <p className="text-red-500 text-sm text-center font-medium flex items-center justify-center gap-1"><AlertCircle className="w-4 h-4"/> {error}</p>}
              <button 
                onClick={handlePair}
                className="w-full btn-primary !py-4 text-lg font-bold"
              >
                {useTestImage ? "Start Simulation" : "Start Broadcasting"}
              </button>
            </div>
          )}

          {status === 'connecting' && (
            <div className="py-12 flex flex-col items-center gap-4 text-center">
              <Loader2 className="w-10 h-10 animate-spin text-accent" />
              <p className="font-bold text-secondary uppercase tracking-widest text-[10px]">Establishing secure link...</p>
            </div>
          )}

          {status === 'streaming' && (
            <div className="space-y-4">
              <div className="aspect-video bg-black rounded-lg overflow-hidden border-4 border-green-500 relative shadow-inner">
                {useTestImage ? (
                  <img src={testImage} className="w-full h-full object-cover" />
                ) : (
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                )}
                <div className="absolute top-4 left-4 flex items-center gap-2 bg-green-500 px-3 py-1 rounded-full text-[10px] font-black text-white tracking-widest animate-pulse">
                   {useTestImage ? 'SIMULATED FEED' : 'LIVE TRANSMISSION'}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-xl flex items-center gap-3 border border-green-100">
                <ShieldCheck className="text-green-600 w-6 h-6" />
                <p className="text-sm font-medium text-green-800">Linked to Dashboard. Keep this tab open while monitoring the lane.</p>
              </div>
              <button 
                onClick={() => window.location.reload()}
                className="w-full py-3 text-secondary font-bold text-sm hover:underline"
              >
                Disconnect Stream
              </button>
            </div>
          )}
        </div>
      </div>
      <p className="mt-8 text-secondary/60 text-xs font-mono">ENCRYPTED STREAM FEED v1.1.0</p>
    </div>
  );
}
