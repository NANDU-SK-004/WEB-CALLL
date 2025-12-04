import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, MicOff, Video, VideoOff, PhoneOff, MoreVertical, Hand, MonitorUp, Smile, Volume2 } from 'lucide-react';
import { ExtensionPanel } from './components/ExtensionPanel';
import { SpeechService } from './services/speechService';
import { generateMeetingInsight, analyzeFrameForGestures } from './services/geminiService';
import { TranscriptSegment, GestureEvent, AppSettings } from './types';

const INITIAL_SETTINGS: AppSettings = {
  fontSize: 'medium',
  highContrast: false,
  language: 'en-US',
  gestureEnabled: true,
  transcriptionEnabled: true,
  ttsEnabled: true
};

function App() {
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Extension State
  const [transcripts, setTranscripts] = useState<TranscriptSegment[]>([]);
  const [gestures, setGestures] = useState<GestureEvent[]>([]);
  const [settings, setSettings] = useState<AppSettings>(INITIAL_SETTINGS);
  const [geminiInsight, setGeminiInsight] = useState<string>('');
  const [isProcessingAI, setIsProcessingAI] = useState(false);
  
  const speechService = useRef<SpeechService | null>(null);
  const isDetectingGesture = useRef<boolean>(false);

  // Stable callback for updating transcripts
  const handleTranscriptResult = useCallback((segment: TranscriptSegment) => {
    setTranscripts(prev => {
      // If the last segment is not final and matches the current one's ID or is interim, replace it
      const newHistory = [...prev];
      const last = newHistory[newHistory.length - 1];
      if (last && !last.isFinal) {
         newHistory[newHistory.length - 1] = segment;
      } else {
         newHistory.push(segment);
      }
      return newHistory;
    });
  }, []);

  // Initialize Speech Recognition Instance
  useEffect(() => {
    speechService.current = new SpeechService(settings.language);
    
    // Cleanup on language change or unmount
    return () => {
      speechService.current?.stop();
    };
  }, [settings.language]);

  // Manage Start/Stop based on enabled state
  useEffect(() => {
    if (settings.transcriptionEnabled) {
      speechService.current?.start(handleTranscriptResult);
    } else {
      speechService.current?.stop();
    }
  }, [settings.transcriptionEnabled, handleTranscriptResult]);

  // Initialize Camera
  useEffect(() => {
    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: true, 
            audio: true 
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error("Error accessing media devices:", err);
      }
    };

    if (isVideoOn) {
      startCamera();
    } else {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    }
  }, [isVideoOn]);

  // Handle Video Toggle
  const toggleVideo = () => {
    setIsVideoOn(!isVideoOn);
  };

  // Handle Mic Toggle
  const toggleMic = () => {
    setIsMicOn(!isMicOn);
  };

  // Export Logic
  const handleExport = () => {
    const text = transcripts.map(t => `[${t.timestamp}] ${t.speaker}: ${t.text}`).join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meeting-transcript-${new Date().toISOString()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Gemini Insight Trigger
  const handleTriggerAI = async () => {
    setIsProcessingAI(true);
    const insight = await generateMeetingInsight(transcripts);
    setGeminiInsight(insight);
    setIsProcessingAI(false);
  };

  const speak = (text: string) => {
      if (!settings.ttsEnabled) return;
      
      // Cancel current speech to avoid backlog
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = settings.language;
      window.speechSynthesis.speak(utterance);
  };

  // Detect Gesture Function
  const detectGesture = useCallback(async () => {
      if (!videoRef.current || !settings.gestureEnabled || isDetectingGesture.current) return;

      isDetectingGesture.current = true;

      try {
        // Capture frame
        const canvas = document.createElement('canvas');
        canvas.width = videoRef.current.videoWidth;
        canvas.height = videoRef.current.videoHeight;
        canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
        const base64 = canvas.toDataURL('image/jpeg').split(',')[1];

        // Call Gemini Vision
        const result = await analyzeFrameForGestures(base64);
        
        if (result.gesture && result.gesture !== "None" && result.gesture !== "Error") {
            const newGesture: GestureEvent = {
                id: Date.now().toString(),
                type: result.gesture.toUpperCase().includes('THUMB') ? 'THUMBS_UP' : 
                      result.gesture.toUpperCase().includes('HAND') ? 'RAISED_HAND' : 
                      result.gesture.toUpperCase().includes('OK') ? 'OK_SIGN' : 'UNKNOWN',
                meaning: result.meaning || result.gesture,
                confidence: 0.9,
                timestamp: new Date().toLocaleTimeString()
            };
            setGestures(prev => [newGesture, ...prev]);
            
            // Audio Feedback
            speak(`Gesture detected: ${result.gesture}. Meaning: ${result.meaning}`);
        }
      } catch (e) {
          console.error("Gesture detection failed", e);
      } finally {
          isDetectingGesture.current = false;
      }
  }, [settings.gestureEnabled, settings.ttsEnabled, settings.language]);

  // Automatic Gesture Detection Interval
  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;
    
    if (settings.gestureEnabled && isVideoOn) {
      // Check every 3 seconds for a gesture
      intervalId = setInterval(() => {
        detectGesture();
      }, 3000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [settings.gestureEnabled, isVideoOn, detectGesture]);

  return (
    <div className="relative w-full h-screen bg-[#202124] flex flex-col overflow-hidden">
      
      {/* 1. Main Meeting Grid Area (Simulated) */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="relative w-full max-w-5xl aspect-video bg-[#3c4043] rounded-xl overflow-hidden shadow-2xl group">
            {/* The User's Video Feed */}
            {isVideoOn ? (
                <video 
                    ref={videoRef} 
                    autoPlay 
                    muted 
                    playsInline 
                    className="w-full h-full object-cover transform scale-x-[-1]" 
                />
            ) : (
                <div className="w-full h-full flex items-center justify-center">
                    <div className="w-32 h-32 rounded-full bg-orange-600 flex items-center justify-center text-4xl font-bold text-white">
                        Y
                    </div>
                </div>
            )}
            
            {/* Name Label */}
            <div className="absolute bottom-4 left-4 text-white text-sm font-medium bg-black/40 px-2 py-1 rounded">
                You
            </div>

            {/* Gesture Activity Indicator */}
            {settings.gestureEnabled && (
                <div className="absolute top-4 right-4 flex items-center gap-2">
                     <div className={`w-2 h-2 rounded-full ${isDetectingGesture.current ? 'bg-blue-400 animate-ping' : 'bg-green-500/50'}`}></div>
                     {settings.ttsEnabled && <Volume2 size={14} className="text-white/70" />}
                </div>
            )}
        </div>
      </div>

      {/* 2. Bottom Control Bar (Google Meet Style) */}
      <div className="h-20 bg-[#202124] flex items-center justify-between px-6 border-t border-white/5">
         <div className="text-white font-medium text-lg hidden md:block">
            {new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} | Team Sync
         </div>

         <div className="flex items-center gap-4">
            <button 
                onClick={toggleMic}
                className={`p-4 rounded-full transition-colors ${isMicOn ? 'bg-[#3c4043] hover:bg-[#4a4e51] text-white' : 'bg-red-600 hover:bg-red-700 text-white'}`}
            >
                {isMicOn ? <Mic size={20} /> : <MicOff size={20} />}
            </button>
            <button 
                onClick={toggleVideo}
                className={`p-4 rounded-full transition-colors ${isVideoOn ? 'bg-[#3c4043] hover:bg-[#4a4e51] text-white' : 'bg-red-600 hover:bg-red-700 text-white'}`}
            >
                {isVideoOn ? <Video size={20} /> : <VideoOff size={20} />}
            </button>
            <button className="p-4 rounded-full bg-[#3c4043] hover:bg-[#4a4e51] text-white">
                <Hand size={20} />
            </button>
            <button className="p-4 rounded-full bg-[#3c4043] hover:bg-[#4a4e51] text-white">
                <Smile size={20} />
            </button>
            <button className="p-4 rounded-full bg-[#3c4043] hover:bg-[#4a4e51] text-white">
                <MonitorUp size={20} />
            </button>
            <button className="p-4 rounded-full bg-[#3c4043] hover:bg-[#4a4e51] text-white">
                <MoreVertical size={20} />
            </button>
            <button className="px-6 py-3 rounded-full bg-red-600 hover:bg-red-700 text-white ml-2">
                <PhoneOff size={20} />
            </button>
         </div>

         <div className="w-[100px]"></div>
      </div>

      {/* 3. The Extension Overlay */}
      <ExtensionPanel 
        transcripts={transcripts}
        gestures={gestures}
        settings={settings}
        onSettingsChange={setSettings}
        onExport={handleExport}
        geminiInsight={geminiInsight}
        isProcessingAI={isProcessingAI}
        onTriggerAI={handleTriggerAI}
      />

    </div>
  );
}

export default App;