import { TranscriptSegment } from '../types';

// Augment the window object to include webkitSpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export class SpeechService {
  private recognition: any;
  private isListening: boolean = false;
  private onResultCallback: ((segment: TranscriptSegment) => void) | null = null;
  private restartTimer: any = null;

  constructor(language: string = 'en-US') {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = true;
      this.recognition.interimResults = true;
      this.recognition.lang = language;
    } else {
      console.warn("Speech Recognition API not supported in this browser.");
    }
  }

  public start(onResult: (segment: TranscriptSegment) => void) {
    if (!this.recognition) return;
    
    // Cleanup any pending restart timers
    if (this.restartTimer) {
        clearTimeout(this.restartTimer);
        this.restartTimer = null;
    }

    this.onResultCallback = onResult;
    this.isListening = true;

    this.recognition.onresult = (event: any) => {
      const results = event.results;
      for (let i = event.resultIndex; i < results.length; i++) {
        const transcript = results[i][0].transcript;
        const isFinal = results[i].isFinal;
        
        if (this.onResultCallback) {
          this.onResultCallback({
            id: `ts-${Date.now()}-${Math.random()}`,
            speaker: "Participant", // In a real meet extension, we'd extract this from the DOM
            text: transcript,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            isFinal: isFinal
          });
        }
      }
    };

    this.recognition.onerror = (event: any) => {
      // 'aborted' often happens when stopping manually or switching focus. 
      // It is usually safe to ignore if we handle restarts in onend.
      if (event.error === 'aborted') {
          return;
      }
      if (event.error === 'no-speech') {
          // No speech detected, will auto-restart in onend
          return;
      }
      if (event.error === 'not-allowed') {
          this.isListening = false;
          console.error("Microphone access denied. Speech recognition stopped.");
          return;
      }
      console.error("Speech recognition error", event.error);
    };

    this.recognition.onend = () => {
        // Auto-restart if we didn't explicitly stop and we still want to listen
        if(this.isListening) {
            // Add a small delay to prevent tight loops which cause "aborted" errors
            this.restartTimer = setTimeout(() => {
                try {
                    // Check state again before starting
                    if (this.isListening) {
                        this.recognition.start();
                    }
                } catch (e) {
                    // Ignore if already started
                }
            }, 1000);
        }
    }

    try {
        // Attempt to start. This might fail if already running, which is fine.
        this.recognition.start();
    } catch(e) {
        // console.log("Recognition already active or failed to start", e);
    }
  }

  public stop() {
    this.isListening = false;
    
    if (this.restartTimer) {
        clearTimeout(this.restartTimer);
        this.restartTimer = null;
    }

    if (this.recognition) {
        try {
            this.recognition.stop();
        } catch (e) {
            // Ignore stop errors
        }
    }
  }

  public setLanguage(lang: string) {
      if(this.recognition) {
          const wasListening = this.isListening;
          this.stop();
          this.recognition.lang = lang;
          // Restart if it was listening
          if(wasListening) {
              // Give it a moment to fully stop before restarting
              setTimeout(() => {
                  if (this.onResultCallback) {
                    this.start(this.onResultCallback);
                  }
              }, 200);
          }
      }
  }
}