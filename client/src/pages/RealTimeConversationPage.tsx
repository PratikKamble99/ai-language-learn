import { useState, useRef, useEffect, useCallback } from 'react';
import { getCurrentUser } from '../services/auth';
import type { User as UserType } from '../services/auth';
import { useAbortController } from '../hooks/useAbortController';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Settings,
  RotateCcw,
  Play,
  Pause,
  User,
  Bot,
  Loader2,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import * as api from '../services/fetchApi';
import '../styles/realtime-conversation.css';

interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  audioUrl?: string;
  isPlaying?: boolean;
  corrections?: GrammarCorrection[];
  confidence?: number;
}

interface GrammarCorrection {
  original: string;
  corrected: string;
  explanation: string;
}

interface AIInterviewer {
  id: string;
  name: string;
  role: string;
  personality: string;
  avatar: string;
  voiceSettings: {
    voice: 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer';
    speed: number;
    pitch: number;
  };
}

interface ConversationSession {
  id: string;
  topic: string;
  duration: number;
  messages: ConversationMessage[];
  startTime: Date;
  endTime?: Date;
}

const RealTimeConversationPage = () => {
  const [user, setUser] = useState<UserType | null>(null);
  const { createController } = useAbortController();

  useEffect(() => {
    setUser(getCurrentUser());
  }, []);

  // Core conversation state
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAISpeaking, setIsAISpeaking] = useState(false);
  const [currentSession, setCurrentSession] = useState<ConversationSession | null>(null);

  // Audio state
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [autoPlay, setAutoPlay] = useState(true);
  const [currentAudio, setCurrentAudio] = useState<HTMLAudioElement | null>(null);

  // UI state
  const [selectedInterviewer, setSelectedInterviewer] = useState<AIInterviewer | null>(null);
  const [conversationTopic, setConversationTopic] = useState('');
  const [showTranscript, setShowTranscript] = useState(true);
  const [showCorrections, setShowCorrections] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [voicesLoaded, setVoicesLoaded] = useState(false);

  // Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Load voices for browser TTS
  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        setVoicesLoaded(true);
        console.log('🎙️ Browser TTS voices loaded:', voices.length);
      }
    };

    // Load voices immediately if available
    loadVoices();

    // Also listen for the voiceschanged event
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);

    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    };
  }, []);

  // Available AI interviewers
  const interviewers: AIInterviewer[] = [
    {
      id: 'sarah',
      name: 'Sarah',
      role: 'Professional Interviewer',
      personality: 'Professional, encouraging, and patient. Focuses on helping you improve your English conversation skills.',
      avatar: '👩‍💼',
      voiceSettings: { voice: 'nova', speed: 0.9, pitch: 1.0 }
    },
    {
      id: 'alex',
      name: 'Alex',
      role: 'Casual Conversation Partner',
      personality: 'Friendly and relaxed. Great for informal conversations and building confidence.',
      avatar: '👨‍🦱',
      voiceSettings: { voice: 'onyx', speed: 1.0, pitch: 1.0 }
    },
    {
      id: 'emma',
      name: 'Emma',
      role: 'Language Tutor',
      personality: 'Supportive and detailed. Provides helpful corrections and learning tips.',
      avatar: '👩‍🏫',
      voiceSettings: { voice: 'shimmer', speed: 0.8, pitch: 1.1 }
    }
  ];

  // Conversation topics
  const topics = [
    'Job Interview Practice',
    'Daily Life Conversation',
    'Travel & Culture',
    'Business Meeting',
    'Academic Discussion',
    'Casual Small Talk',
    'Problem Solving',
    'Storytelling'
  ];

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Initialize speech recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';
    }
  }, []);

  // Start a new conversation session
  const startConversation = useCallback(async () => {
    if (!selectedInterviewer || !conversationTopic) return;

    const session: ConversationSession = {
      id: Date.now().toString(),
      topic: conversationTopic,
      duration: 0,
      messages: [],
      startTime: new Date()
    };

    setCurrentSession(session);
    setMessages([]);

    // AI starts the conversation
    const welcomeMessage = await generateAIResponse(
      `Start a ${conversationTopic.toLowerCase()} conversation. Introduce yourself as ${selectedInterviewer.name} and begin naturally.`,
      []
    );

    if (welcomeMessage) {
      const aiMessage: ConversationMessage = {
        id: Date.now().toString(),
        role: 'assistant',
        content: welcomeMessage.content,
        timestamp: new Date(),
        audioUrl: welcomeMessage.audioUrl,
        corrections: []
      };

      setMessages([aiMessage]);

      if (autoPlay && audioEnabled) {
        setTimeout(() => {
          playAudio(welcomeMessage.audioUrl, welcomeMessage.content);
        }, 1000);
      }
    }
  }, [selectedInterviewer, conversationTopic, autoPlay]);

  // Generate AI response
  const generateAIResponse = async (userInput: string, conversationHistory: ConversationMessage[]) => {
    try {
      setIsProcessing(true);

      // Create new AbortController for this request
      const controller = createController();

      const response = await api.postFull('/conversations/chat', {
        message: userInput,
        partnerName: selectedInterviewer?.name,
        partnerPersonality: selectedInterviewer?.personality,
        conversationHistory: conversationHistory.slice(-10).map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        generateAudio: audioEnabled,
        voiceSettings: selectedInterviewer?.voiceSettings
      }, controller.signal);

      const responseData = response as any;
      if (responseData.success && responseData.data) {
        return {
          content: responseData.data.response,
          audioUrl: responseData.data.audioUrl,
          corrections: responseData.data.corrections || [],
          suggestions: responseData.data.suggestions || []
        };
      }
    } catch (error) {
      // Don't log error if request was cancelled
      if ((error as Error).message !== 'Request cancelled') {
        console.error('Failed to generate AI response:', error);
      }
    } finally {
      setIsProcessing(false);
    }
    return null;
  };

  // Start voice recording
  const startListening = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Use both MediaRecorder and SpeechRecognition for better UX
      if (recognitionRef.current) {
        recognitionRef.current.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          handleUserMessage(transcript, event.results[0][0].confidence);
        };

        recognitionRef.current.onerror = () => {
          // Fallback to MediaRecorder if speech recognition fails
          startMediaRecorder(stream);
        };

        recognitionRef.current.start();
      } else {
        startMediaRecorder(stream);
      }

      setIsListening(true);
    } catch (error) {
      console.error('Error accessing microphone:', error);
    }
  };

  // Start MediaRecorder as fallback
  const startMediaRecorder = (stream: MediaStream) => {
    const mediaRecorder = new MediaRecorder(stream);
    mediaRecorderRef.current = mediaRecorder;
    audioChunksRef.current = [];

    mediaRecorder.ondataavailable = (event) => {
      audioChunksRef.current.push(event.data);
    };

    mediaRecorder.onstop = async () => {
      const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
      await transcribeAudio(audioBlob);
      stream.getTracks().forEach(track => track.stop());
    };

    mediaRecorder.start();
  };

  // Stop listening
  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    if (mediaRecorderRef.current && isListening) {
      mediaRecorderRef.current.stop();
    }

    setIsListening(false);
  };

  // Transcribe audio using API
  const transcribeAudio = async (audioBlob: Blob) => {
    try {
      setIsProcessing(true);

      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');

      const response = await api.postFormData<any>('/audio/transcribe', formData);

      if (response.text) {
        handleUserMessage(response.text, response.confidence || 0.8);
      }
    } catch (error) {
      console.error('Transcription failed:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle user message and generate AI response
  const handleUserMessage = async (text: string, confidence?: number) => {
    const userMessage: ConversationMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date(),
      confidence
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);

    // Generate AI response
    const aiResponse = await generateAIResponse(text, updatedMessages);

    if (aiResponse) {
      const aiMessage: ConversationMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: aiResponse.content,
        timestamp: new Date(),
        audioUrl: aiResponse.audioUrl,
        corrections: aiResponse.corrections
      };

      setMessages(prev => [...prev, aiMessage]);

      // Auto-play AI response (OpenAI audio or browser TTS)
      if (autoPlay && audioEnabled) {
        setTimeout(() => {
          playAudio(aiResponse.audioUrl, aiResponse.content);
        }, 500);
      }
    }
  };

  // Play audio (OpenAI TTS or browser TTS fallback)
  const playAudio = (audioUrl?: string, text?: string) => {
    if (currentAudio) {
      currentAudio.pause();
    }

    // Try OpenAI audio first if available
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      setCurrentAudio(audio);
      setIsAISpeaking(true);

      audio.onended = () => {
        setIsAISpeaking(false);
        setCurrentAudio(null);
      };

      audio.onerror = () => {
        console.log('OpenAI audio failed, falling back to browser TTS');
        setIsAISpeaking(false);
        setCurrentAudio(null);
        // Fallback to browser TTS
        if (text) {
          speakText(text);
        }
      };

      audio.play().catch(() => {
        console.log('Audio play failed, using browser TTS');
        if (text) {
          speakText(text);
        }
      });
    } else if (text) {
      // Use browser TTS if no OpenAI audio
      speakText(text);
    }
  };

  // Browser Text-to-Speech fallback
  const speakText = (text: string) => {
    if (!audioEnabled) {
      console.log('🔇 Audio disabled, not speaking');
      return;
    }

    if (!text || text.trim().length === 0) {
      console.log('🔇 No text to speak');
      return;
    }

    console.log('🎙️ Speaking text:', text.substring(0, 50) + '...');

    // Stop any current speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    // Configure voice settings based on selected interviewer
    const voices = window.speechSynthesis.getVoices();
    if (selectedInterviewer && voices.length > 0) {
      // Try to find a suitable voice based on interviewer settings
      let preferredVoice = null;

      // Voice mapping based on OpenAI voice names
      switch (selectedInterviewer.voiceSettings.voice) {
        case 'nova':
        case 'shimmer':
          preferredVoice = voices.find(voice =>
            voice.name.toLowerCase().includes('female') ||
            voice.name.toLowerCase().includes('woman')
          );
          break;
        case 'onyx':
        case 'echo':
          preferredVoice = voices.find(voice =>
            voice.name.toLowerCase().includes('male') ||
            voice.name.toLowerCase().includes('man')
          );
          break;
        case 'alloy':
        case 'fable':
          preferredVoice = voices.find(voice =>
            voice.lang.includes('en')
          );
          break;
      }

      // Fallback to first English voice or any voice
      if (!preferredVoice) {
        preferredVoice = voices.find(voice => voice.lang.includes('en')) || voices[0];
      }

      if (preferredVoice) {
        utterance.voice = preferredVoice;
        console.log('🎙️ Using voice:', preferredVoice.name);
      }

      utterance.rate = Math.max(0.5, Math.min(2.0, selectedInterviewer.voiceSettings.speed || 1.0));
      utterance.pitch = Math.max(0.5, Math.min(2.0, selectedInterviewer.voiceSettings.pitch || 1.0));
    } else {
      // Use default settings
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
    }

    setIsAISpeaking(true);

    utterance.onstart = () => {
      console.log('🎙️ TTS started');
    };

    utterance.onend = () => {
      console.log('🎙️ TTS finished');
      setIsAISpeaking(false);
    };

    utterance.onerror = (event) => {
      console.error('🔇 Browser TTS failed:', event.error);
      setIsAISpeaking(false);
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch (error) {
      console.error('🔇 Failed to start TTS:', error);
      setIsAISpeaking(false);
    }
  };

  // Stop current audio (both OpenAI and browser TTS)
  const stopAudio = () => {
    // Stop OpenAI audio
    if (currentAudio) {
      currentAudio.pause();
      setCurrentAudio(null);
    }

    // Stop browser TTS
    window.speechSynthesis.cancel();

    setIsAISpeaking(false);
  };

  // Reset conversation
  const resetConversation = () => {
    setMessages([]);
    setCurrentSession(null);
    stopAudio();
    if (isListening) stopListening();
  };

  // Get confidence color
  const getConfidenceColor = (confidence?: number) => {
    if (!confidence) return 'text-gray-500';
    if (confidence > 0.8) return 'text-green-600';
    if (confidence > 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="bg-blue-100 p-2 rounded-lg mr-3">
                <Bot className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Real-Time AI Conversation</h1>
                <p className="text-sm text-gray-600">
                  {currentSession ? `Talking with ${selectedInterviewer?.name}` : 'Choose an interviewer to start'}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setAudioEnabled(!audioEnabled)}
                className={`p-2 rounded-lg transition-colors ${audioEnabled ? 'bg-blue-100 text-blue-600 hover:bg-blue-200' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'}`}
                title={audioEnabled ? "Disable AI voice responses" : "Enable AI voice responses"}
              >
                {audioEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </button>

              {isAISpeaking && (
                <button
                  onClick={stopAudio}
                  className="p-2 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 animate-pulse"
                  title="Stop AI speech"
                >
                  <Pause className="w-5 h-5" />
                </button>
              )}

              <button
                onClick={resetConversation}
                className="p-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
                title="Reset conversation"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {!currentSession ? (
          /* Setup Screen */
          <div className="bg-white rounded-xl shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
              Start Your AI Conversation
            </h2>

            {/* Interviewer Selection */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Choose Your AI Partner</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {interviewers.map((interviewer) => (
                  <button
                    key={interviewer.id}
                    onClick={() => setSelectedInterviewer(interviewer)}
                    className={`p-4 rounded-lg border-2 text-left transition-all ${selectedInterviewer?.id === interviewer.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                      }`}
                  >
                    <div className="flex items-center mb-2">
                      <span className="text-2xl mr-3">{interviewer.avatar}</span>
                      <div>
                        <h4 className="font-semibold text-gray-900">{interviewer.name}</h4>
                        <p className="text-sm text-gray-600">{interviewer.role}</p>
                      </div>
                    </div>
                    <p className="text-sm text-gray-700">{interviewer.personality}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Voice Settings */}
            {selectedInterviewer && (
              <div className="mb-8 p-4 bg-gray-50 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Volume2 className="w-5 h-5 mr-2" />
                  Voice Settings for {selectedInterviewer.name}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Voice Type
                    </label>
                    <select
                      value={selectedInterviewer.voiceSettings.voice}
                      onChange={(e) => {
                        const newVoice = e.target.value as any;
                        setSelectedInterviewer({
                          ...selectedInterviewer,
                          voiceSettings: {
                            ...selectedInterviewer.voiceSettings,
                            voice: newVoice
                          }
                        });
                      }}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="alloy">Alloy (Neutral)</option>
                      <option value="echo">Echo (Male)</option>
                      <option value="fable">Fable (British)</option>
                      <option value="onyx">Onyx (Deep)</option>
                      <option value="nova">Nova (Female)</option>
                      <option value="shimmer">Shimmer (Soft)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Speech Speed: {selectedInterviewer.voiceSettings.speed}x
                    </label>
                    <input
                      type="range"
                      min="0.5"
                      max="2.0"
                      step="0.1"
                      value={selectedInterviewer.voiceSettings.speed}
                      onChange={(e) => {
                        const newSpeed = parseFloat(e.target.value);
                        setSelectedInterviewer({
                          ...selectedInterviewer,
                          voiceSettings: {
                            ...selectedInterviewer.voiceSettings,
                            speed: newSpeed
                          }
                        });
                      }}
                      className="w-full"
                    />
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                      <span>Slow</span>
                      <span>Normal</span>
                      <span>Fast</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={autoPlay}
                        onChange={(e) => setAutoPlay(e.target.checked)}
                        className="mr-2 rounded"
                      />
                      <span className="text-sm text-gray-700">Auto-play responses</span>
                    </label>
                    <div className="text-xs text-gray-500 flex items-center">
                      {voicesLoaded ? (
                        <>
                          <CheckCircle className="w-3 h-3 mr-1 text-green-500" />
                          Browser TTS Ready
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-3 h-3 mr-1 text-yellow-500" />
                          Loading TTS...
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Topic Selection */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Choose Conversation Topic</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {topics.map((topic) => (
                  <button
                    key={topic}
                    onClick={() => setConversationTopic(topic)}
                    className={`p-3 rounded-lg border text-sm transition-all ${conversationTopic === topic
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 hover:border-gray-300'
                      }`}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>

            {/* Start Button */}
            {/* Test TTS Button */}
            {selectedInterviewer && audioEnabled && (
              <div className="text-center mb-4">
                <button
                  onClick={() => speakText(`Hello! I'm ${selectedInterviewer.name}. Let's start our conversation about ${conversationTopic || 'English learning'}.`)}
                  disabled={isAISpeaking}
                  className="btn btn-outline btn-sm mr-4"
                >
                  🎙️ Test Voice
                </button>
              </div>
            )}

            <div className="text-center">
              <button
                onClick={startConversation}
                disabled={!selectedInterviewer || !conversationTopic}
                className="btn btn-primary btn-lg px-8 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Start Conversation
              </button>
            </div>
          </div>
        ) : (
          /* Conversation Screen */
          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            {/* Conversation Header */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <span className="text-2xl mr-3">{selectedInterviewer?.avatar}</span>
                  <div>
                    <h3 className="font-semibold">{selectedInterviewer?.name}</h3>
                    <p className="text-blue-100 text-sm">{conversationTopic}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {isAISpeaking && (
                    <div className="flex items-center text-blue-100">
                      <Volume2 className="w-4 h-4 mr-1 animate-pulse" />
                      <span className="text-sm">Speaking...</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="h-96 overflow-y-auto p-4 space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${message.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-900'
                      }`}
                  >
                    <div className="flex items-start">
                      {message.role === 'assistant' && (
                        <Bot className="w-4 h-4 mr-2 mt-1 flex-shrink-0" />
                      )}
                      {message.role === 'user' && (
                        <User className="w-4 h-4 mr-2 mt-1 flex-shrink-0" />
                      )}
                      <div className="flex-1">
                        <p className="text-sm">{message.content}</p>

                        {/* Confidence indicator for user messages */}
                        {message.role === 'user' && message.confidence && (
                          <div className="mt-1 flex items-center">
                            <span className={`text-xs ${getConfidenceColor(message.confidence)}`}>
                              Confidence: {Math.round(message.confidence * 100)}%
                            </span>
                          </div>
                        )}

                        {/* Audio playback for AI messages */}
                        {message.role === 'assistant' && (
                          <div className="mt-2 flex items-center space-x-2">
                            <button
                              onClick={() => playAudio(message.audioUrl, message.content)}
                              disabled={isAISpeaking}
                              className="text-xs text-blue-600 hover:text-blue-800 flex items-center disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                              title={message.audioUrl ? "Play OpenAI audio" : "Play with browser TTS"}
                            >
                              <Play className="w-3 h-3 mr-1" />
                              {isAISpeaking ? 'Speaking...' : 'Play Audio'}
                            </button>

                            {audioEnabled && (
                              <span className="text-xs text-green-600 flex items-center">
                                <Volume2 className="w-3 h-3 mr-1" />
                                {message.audioUrl ? 'OpenAI TTS' : 'Browser TTS'}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Grammar corrections */}
                        {showCorrections && message.corrections && message.corrections.length > 0 && (
                          <div className="mt-2 p-2 bg-yellow-50 rounded text-xs">
                            <p className="font-medium text-yellow-800">Suggestions:</p>
                            {message.corrections.map((correction, idx) => (
                              <div key={idx} className="text-yellow-700">
                                <span className="line-through">{correction.original}</span>
                                {' → '}
                                <span className="font-medium">{correction.corrected}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {isProcessing && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 rounded-lg px-4 py-2 flex items-center">
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    <span className="text-sm text-gray-600">Processing...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Voice Controls */}
            <div className="border-t bg-gray-50 p-4">
              <div className="flex items-center justify-center space-x-4">
                <button
                  onClick={isListening ? stopListening : startListening}
                  disabled={isProcessing || isAISpeaking}
                  className={`p-4 rounded-full transition-all ${isListening
                    ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse'
                    : 'bg-blue-500 hover:bg-blue-600 text-white'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {isListening ? (
                    <MicOff className="w-6 h-6" />
                  ) : (
                    <Mic className="w-6 h-6" />
                  )}
                </button>

                {isAISpeaking && (
                  <button
                    onClick={stopAudio}
                    className="p-3 rounded-full bg-gray-500 hover:bg-gray-600 text-white"
                  >
                    <Pause className="w-5 h-5" />
                  </button>
                )}
              </div>

              <p className="text-center text-sm text-gray-600 mt-2">
                {isListening
                  ? 'Listening... Speak now'
                  : isProcessing
                    ? 'Processing your message...'
                    : isAISpeaking
                      ? 'AI is speaking...'
                      : 'Click the microphone to speak'
                }
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RealTimeConversationPage;