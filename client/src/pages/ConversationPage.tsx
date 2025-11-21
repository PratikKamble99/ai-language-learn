import { useState, useRef, useEffect } from 'react';
import { getCurrentUser } from '../services/auth';
import type { User as UserType } from '../services/auth';
import { useAbortController } from '../hooks/useAbortController';
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  RotateCcw,
  Settings,
  Bot,
  User,
  Lightbulb,
  CheckCircle,
  AlertCircle,
  Play,
  Square,
  Download,
  Clock
} from 'lucide-react';
import * as api from '../services/fetchApi';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  corrections?: GrammarCorrection[];
  suggestions?: string[];
  audioBlob?: Blob;
  participant?: AIParticipant;
}

interface GrammarCorrection {
  original: string;
  corrected: string;
  explanation: string;
}



interface AIParticipant {
  id: string;
  name: string;
  role: string;
  personality: string;
  avatar: string;
  color: string;
}

interface RecordingSession {
  id: string;
  type: 'conversation' | 'audio';
  partnerName?: string;
  startTime: Date;
  endTime?: Date;
  duration: number; // in seconds
  messages: Message[];
  audioBlob?: Blob;
}



const ConversationPage = () => {
  const [user, setUser] = useState<UserType | null>(null);
  const { createController, abort } = useAbortController();

  useEffect(() => {
    setUser(getCurrentUser());
  }, []);
  const [messages, setMessages] = useState<Message[]>([]);

  const [inputMessage, setInputMessage] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [conversationTopic, setConversationTopic] = useState('General');
  const [showCorrections, setShowCorrections] = useState(true);
  const [conversationMode, setConversationMode] = useState<'chat' | 'audio'>('chat');
  const [selectedPartner, setSelectedPartner] = useState<AIParticipant | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isProcessingAudio, setIsProcessingAudio] = useState(false);
  const [isSessionRecording, setIsSessionRecording] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState<Date | null>(null);
  const [recordingSessions, setRecordingSessions] = useState<RecordingSession[]>([]);
  const [showSessionHistory, setShowSessionHistory] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const sessionAudioChunks = useRef<BlobPart[]>([]);

  const topics = [
    'General', 'Business', 'Travel', 'Food', 'Hobbies',
    'Technology', 'Health', 'Education', 'Shopping', 'Weather'
  ];

  const audioPartners: AIParticipant[] = [
    {
      id: 'emma',
      name: 'Emma',
      role: 'Conversation Partner',
      personality: 'Friendly and patient, great for casual conversations',
      avatar: '👩‍💼',
      color: 'bg-pink-500'
    },
    {
      id: 'alex',
      name: 'Alex',
      role: 'Language Tutor',
      personality: 'Professional and encouraging, focuses on learning',
      avatar: '👨‍🏫',
      color: 'bg-blue-500'
    },
    {
      id: 'sarah',
      name: 'Sarah',
      role: 'Business Coach',
      personality: 'Professional and articulate, great for business English',
      avatar: '👩‍💼',
      color: 'bg-purple-500'
    },
    {
      id: 'mike',
      name: 'Mike',
      role: 'Casual Friend',
      personality: 'Relaxed and humorous, perfect for informal chats',
      avatar: '👨‍🦱',
      color: 'bg-green-500'
    }
  ];

  useEffect(() => {
    initializeConversation();
  }, []);

  const initializeConversation = async () => {
    // Add welcome message
    const welcomeMessage: Message = {
      id: '1',
      role: 'assistant',
      content: `Hello ${user?.name || 'there'}! I'm your AI English tutor. I'm here to help you practice conversation, improve your grammar, and build confidence in speaking English. What would you like to talk about today?`,
      timestamp: new Date(),
    };

    setMessages([welcomeMessage]);

    // Optionally fetch conversation history
    try {
      const response = await api.get<any>('/conversations/history');
      console.log('Conversation history:', response || []);
    } catch (error) {
      console.error('Failed to fetch conversation history:', error);
    }
  };



  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputMessage,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = inputMessage;
    setInputMessage('');
    setIsLoading(true);

    try {
      // Create new AbortController for this request
      const controller = createController();

      // Call real API for AI response
      const response = await api.postFull('/conversations/chat', {
        message: currentInput,
        partnerName: selectedPartner?.name || 'AI Tutor',
        partnerPersonality: selectedPartner?.personality || 'friendly and encouraging',
        conversationHistory: messages.slice(-10).map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        generateAudio: false, // Audio handled separately
        voiceSettings: {
          voice: 'nova',
          speed: 1.0,
          model: 'tts-1'
        }
      }, controller.signal);

      const responseData = response as any;
      if (responseData.success && responseData.data) {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: responseData.data.response,
          timestamp: new Date(),
          corrections: responseData.data.corrections || [],
          suggestions: responseData.data.suggestions || [],
          participant: selectedPartner || undefined
        };

        setMessages(prev => [...prev, aiMessage]);
      } else {
        throw new Error('Failed to get AI response');
      }
    } catch (error) {
      // Don't show error if request was cancelled
      if ((error as Error).message === 'Request cancelled') {
        console.log('Request was cancelled');
        return;
      }

      console.error('Failed to get AI response:', error);

      // Show error message to user
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "I'm sorry, I'm having trouble responding right now. Please try again.",
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // Removed dummy generateAIResponse - now using real API



  const startAudioConversation = (partner: AIParticipant) => {
    setSelectedPartner(partner);
    setConversationMode('audio');

    const welcomeMessage: Message = {
      id: Date.now().toString(),
      role: 'assistant',
      content: `Hi! I'm ${partner.name}, your ${partner.role.toLowerCase()}. Let's have an audio conversation! Press and hold the microphone to speak, and I'll respond with audio. I'll also show you any corrections to help improve your English.`,
      timestamp: new Date(),
      participant: partner
    };

    setMessages([welcomeMessage]);

    // AI speaks the welcome message
    setTimeout(() => {
      speakText(welcomeMessage.content);
    }, 1000);
  };



  const startListening = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      const chunks: BlobPart[] = [];
      mediaRecorder.ondataavailable = (event) => {
        chunks.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(chunks, { type: 'audio/wav' });
        processAudioInput(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsListening(true);
      setIsProcessingAudio(false);
    } catch (error) {
      console.error('Error accessing microphone:', error);
    }
  };

  const stopListening = () => {
    if (mediaRecorderRef.current && isListening) {
      mediaRecorderRef.current.stop();
      setIsListening(false);
      setIsProcessingAudio(true);
    }
  };

  const processAudioInput = async (audioBlob: Blob) => {
    setIsProcessingAudio(true);

    try {
      // Use real Whisper API for speech-to-text
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');

      const transcriptionResponse = await api.postFormData<any>('/audio/transcribe', formData);

      if (transcriptionResponse.success && transcriptionResponse.data) {
        const transcript = transcriptionResponse.data.text || transcriptionResponse.data.transcription;

        // Add user message with transcript
        const userMessage: Message = {
          id: Date.now().toString(),
          role: 'user',
          content: transcript,
          timestamp: new Date(),
          audioBlob
        };

        setMessages(prev => [...prev, userMessage]);

        // Generate AI response with grammar corrections
        await generateAIAudioResponse(transcript);
      } else {
        throw new Error('Failed to transcribe audio');
      }
    } catch (error) {
      console.error('Error processing audio:', error);

      // Show error message
      const errorMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: "I'm sorry, I couldn't understand the audio. Please try speaking again.",
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsProcessingAudio(false);
    }
  };



  const generateAIAudioResponse = async (userInput: string) => {
    if (!selectedPartner) return;

    try {
      setIsLoading(true);

      // Prepare conversation history for API
      const conversationHistory = messages
        .filter(msg => msg.role === 'user' || msg.role === 'assistant')
        .slice(-10) // Last 10 messages for context
        .map(msg => ({
          role: msg.role,
          content: msg.content
        }));

      const response = await api.postFull('/conversations/chat', {
        message: userInput,
        partnerName: selectedPartner.name,
        partnerPersonality: selectedPartner.personality,
        conversationHistory
      });

      const fullResponse = response as any;
      if (fullResponse.success && fullResponse.data) {
        const responseData = fullResponse.data as any;
        const aiMessage: Message = {
          id: Date.now().toString(),
          role: 'assistant',
          content: responseData.response,
          timestamp: new Date(),
          participant: selectedPartner,
          suggestions: responseData.suggestions,
          corrections: responseData.corrections
        };

        setMessages(prev => [...prev, aiMessage]);

        // Speak the AI response
        setTimeout(() => {
          speakText(responseData.response);
        }, 500);
      } else {
        throw new Error(fullResponse.error || 'Failed to get AI response');
      }
    } catch (error) {
      console.error('Error getting AI response:', error);

      // Fallback response
      const fallbackMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: "I'm sorry, I'm having trouble responding right now. Could you try again?",
        timestamp: new Date(),
        participant: selectedPartner
      };

      setMessages(prev => [...prev, fallbackMessage]);
      speakText(fallbackMessage.content);
    } finally {
      setIsLoading(false);
    }
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 0.8;

      // Try to use a female voice for variety
      const voices = speechSynthesis.getVoices();
      const femaleVoice = voices.find(voice => voice.name.includes('Female') || voice.name.includes('Samantha'));
      if (femaleVoice) {
        utterance.voice = femaleVoice;
      }

      speechSynthesis.speak(utterance);
    }
  };

  const startSessionRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      sessionAudioChunks.current = [];

      mediaRecorder.ondataavailable = (event) => {
        sessionAudioChunks.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(sessionAudioChunks.current, { type: 'audio/wav' });
        saveRecordingSession(audioBlob);
      };

      mediaRecorder.start();
      setIsSessionRecording(true);
      setSessionStartTime(new Date());
    } catch (error) {
      console.error('Error starting session recording:', error);
    }
  };

  const stopSessionRecording = () => {
    if (mediaRecorderRef.current && isSessionRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsSessionRecording(false);
    }
  };

  const saveRecordingSession = (audioBlob: Blob) => {
    if (!sessionStartTime) return;

    const session: RecordingSession = {
      id: Date.now().toString(),
      type: conversationMode === 'chat' ? 'conversation' : 'audio',
      partnerName: selectedPartner?.name,
      startTime: sessionStartTime,
      endTime: new Date(),
      duration: Math.floor((new Date().getTime() - sessionStartTime.getTime()) / 1000),
      messages: [...messages],
      audioBlob
    };

    setRecordingSessions(prev => [session, ...prev]);
    setSessionStartTime(null);
  };

  const downloadRecording = (session: RecordingSession) => {
    if (!session.audioBlob) return;

    const url = URL.createObjectURL(session.audioBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${session.type}-${session.startTime.toISOString().split('T')[0]}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleVoiceRecord = () => {
    setIsRecording(!isRecording);
    // Voice recording logic would go here
  };

  const handlePlayAudio = (text: string) => {
    // Text-to-speech logic would go here
    console.log('Playing audio for:', text);
  };

  const resetConversation = () => {
    if (isSessionRecording) {
      stopSessionRecording();
    }

    setConversationMode('chat');
    setSelectedPartner(null);
    setIsListening(false);
    setIsProcessingAudio(false);

    setMessages([
      {
        id: '1',
        role: 'assistant',
        content: `Hello ${user?.name}! I'm your AI English tutor. Let's start a fresh conversation. What would you like to talk about today?`,
        timestamp: new Date(),
      }
    ]);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="bg-blue-100 p-2 rounded-lg mr-3">
                <Bot className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">AI Conversation Tutor</h1>
                <p className="text-sm text-gray-600">
                  {conversationMode === 'audio' && selectedPartner
                    ? `Audio Chat with ${selectedPartner.name}`
                    : 'Practice English with your AI assistant'
                  }
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              {/* Mode Toggle */}
              <div className="flex items-center bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => {
                    if (conversationMode !== 'chat') resetConversation();
                  }}
                  className={`px-3 py-1 rounded text-sm font-medium transition-colors ${conversationMode === 'chat'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600'
                    }`}
                >
                  Chat
                </button>
                <button
                  onClick={() => setConversationMode('audio')}
                  className={`px-3 py-1 rounded text-sm font-medium transition-colors ${conversationMode === 'audio'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600'
                    }`}
                >
                  Audio Chat
                </button>
              </div>

              {conversationMode === 'chat' && (
                <select
                  className="input text-sm"
                  value={conversationTopic}
                  onChange={(e) => setConversationTopic(e.target.value)}
                >
                  {topics.map(topic => (
                    <option key={topic} value={topic}>{topic}</option>
                  ))}
                </select>
              )}

              {/* Session Recording */}
              <button
                onClick={isSessionRecording ? stopSessionRecording : startSessionRecording}
                className={`btn btn-sm ${isSessionRecording ? 'bg-red-600 hover:bg-red-700 text-white' : 'btn-outline'}`}
                title={isSessionRecording ? 'Stop session recording' : 'Start session recording'}
              >
                {isSessionRecording ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isSessionRecording ? 'Recording' : 'Record'}
              </button>

              <button
                onClick={() => setShowSessionHistory(!showSessionHistory)}
                className="btn btn-outline btn-sm"
                title="View session history"
              >
                <Clock className="w-4 h-4" />
              </button>

              <button
                onClick={resetConversation}
                className="btn btn-outline btn-sm"
                title="Start new conversation"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button className="btn btn-outline btn-sm" title="Settings">
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Session Recording Indicator */}
          {isSessionRecording && (
            <div className="mt-3 flex items-center justify-center">
              <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-2 flex items-center">
                <div className="w-3 h-3 bg-red-600 rounded-full animate-pulse mr-2"></div>
                <span className="text-red-700 text-sm font-medium">
                  Recording session - {sessionStartTime && formatDuration(Math.floor((new Date().getTime() - sessionStartTime.getTime()) / 1000))}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

          {/* Audio Partner Selection Sidebar */}
          {conversationMode === 'audio' && !selectedPartner && (
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Choose Your Audio Partner</h3>
                <div className="space-y-3">
                  {audioPartners.map((partner) => (
                    <button
                      key={partner.id}
                      onClick={() => startAudioConversation(partner)}
                      className="w-full text-left p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center mb-2">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white ${partner.color} mr-3`}>
                          <span className="text-lg">{partner.avatar}</span>
                        </div>
                        <div>
                          <span className="font-medium text-gray-900">{partner.name}</span>
                          <p className="text-xs text-gray-500">{partner.role}</p>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600">{partner.personality}</p>
                    </button>
                  ))}
                </div>

                <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <h4 className="text-sm font-medium text-blue-900 mb-2">🎙️ How it works:</h4>
                  <ul className="text-xs text-blue-800 space-y-1">
                    <li>• Press and hold mic to speak</li>
                    <li>• AI responds with audio</li>
                    <li>• See your transcript with corrections</li>
                    <li>• Practice natural conversation</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Session History Sidebar */}
          {showSessionHistory && (
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Session History</h3>
                {recordingSessions.length === 0 ? (
                  <p className="text-gray-500 text-sm">No recorded sessions yet</p>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {recordingSessions.map((session) => (
                      <div key={session.id} className="border rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm text-gray-900">
                            {session.type === 'audio' ? `Audio with ${session.partnerName}` : 'Chat Session'}
                          </span>
                          <span className="text-xs text-gray-500">
                            {formatDuration(session.duration)}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 mb-2">
                          {session.startTime.toLocaleDateString()} at {session.startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500">
                            {session.messages.length} messages
                          </span>
                          {session.audioBlob && (
                            <button
                              onClick={() => downloadRecording(session)}
                              className="text-blue-600 hover:text-blue-700"
                              title="Download recording"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Chat Container */}
          <div className={`${(conversationMode === 'audio' && !selectedPartner) || showSessionHistory
            ? 'lg:col-span-3'
            : 'lg:col-span-4'
            }`}>
            <div className="bg-white rounded-lg shadow-sm border h-[600px] flex flex-col">

              {/* Audio Conversation Info */}
              {conversationMode === 'audio' && selectedPartner && (
                <div className="border-b p-4 bg-blue-50">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white ${selectedPartner.color} mr-2`}>
                        <span className="text-sm">{selectedPartner.avatar}</span>
                      </div>
                      <div>
                        <h3 className="font-medium text-blue-900">{selectedPartner.name}</h3>
                        <p className="text-xs text-blue-700">{selectedPartner.role}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-blue-700">Audio Conversation</div>
                      <div className="text-xs text-blue-600">Press & hold mic to speak</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.map((message) => (
                  <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xs lg:max-w-md ${message.role === 'user' ? 'order-2' : 'order-1'}`}>

                      {/* Avatar */}
                      <div className={`flex items-center mb-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        {message.role === 'user' ? (
                          <div className="w-8 h-8 rounded-full flex items-center justify-center bg-blue-600 text-white">
                            <User className="w-4 h-4" />
                          </div>
                        ) : message.participant ? (
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white ${message.participant.color}`}>
                            <span className="text-sm">{message.participant.avatar}</span>
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-full flex items-center justify-center bg-gray-200 text-gray-600">
                            <Bot className="w-4 h-4" />
                          </div>
                        )}
                        <div className="ml-2">
                          {message.participant && (
                            <div className="text-xs font-medium text-gray-700">{message.participant.name}</div>
                          )}
                          <span className="text-xs text-gray-500">
                            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>

                      {/* Message Bubble */}
                      <div className={`rounded-lg p-4 ${message.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                        }`}>
                        <p className="text-sm">{message.content}</p>

                        {/* AI Message Actions */}
                        {message.role === 'assistant' && (
                          <div className="flex items-center mt-2 space-x-2">
                            <button
                              onClick={() => handlePlayAudio(message.content)}
                              className="text-gray-500 hover:text-gray-700"
                              title="Play audio"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Grammar Corrections */}
                      {message.corrections && showCorrections && (
                        <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                          <div className="flex items-center mb-2">
                            <AlertCircle className="w-4 h-4 text-yellow-600 mr-1" />
                            <span className="text-sm font-medium text-yellow-800">Grammar Suggestion</span>
                          </div>
                          {message.corrections.map((correction, index) => (
                            <div key={index} className="text-sm">
                              <div className="flex items-center space-x-2 mb-1">
                                <span className="text-red-600 line-through">{correction.original}</span>
                                <span>→</span>
                                <span className="text-green-600 font-medium">{correction.corrected}</span>
                              </div>
                              <p className="text-gray-600 text-xs">{correction.explanation}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Suggestions */}
                      {message.suggestions && (
                        <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <div className="flex items-center mb-2">
                            <Lightbulb className="w-4 h-4 text-blue-600 mr-1" />
                            <span className="text-sm font-medium text-blue-800">Tips</span>
                          </div>
                          <ul className="text-sm text-blue-700 space-y-1">
                            {message.suggestions.map((suggestion, index) => (
                              <li key={index} className="flex items-center">
                                <CheckCircle className="w-3 h-3 mr-1" />
                                {suggestion}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {/* Loading Indicator */}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-gray-100 rounded-lg p-4 max-w-xs">
                      <div className="flex items-center space-x-2">
                        <div className="animate-pulse flex space-x-1">
                          <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                        </div>
                        <span className="text-sm text-gray-500">AI is typing...</span>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div className="border-t p-4">
                {conversationMode === 'audio' && selectedPartner ? (
                  // Audio Mode Controls
                  <div className="flex flex-col items-center space-y-4">
                    <div className="flex items-center space-x-4">
                      <button
                        onMouseDown={startListening}
                        onMouseUp={stopListening}
                        onTouchStart={startListening}
                        onTouchEnd={stopListening}
                        className={`w-16 h-16 rounded-full flex items-center justify-center text-white transition-all ${isListening
                          ? 'bg-red-500 scale-110 shadow-lg'
                          : 'bg-blue-500 hover:bg-blue-600'
                          }`}
                        disabled={isProcessingAudio}
                      >
                        {isProcessingAudio ? (
                          <div className="animate-spin rounded-full h-6 w-6 border-2 border-white border-t-transparent"></div>
                        ) : isListening ? (
                          <MicOff className="w-6 h-6" />
                        ) : (
                          <Mic className="w-6 h-6" />
                        )}
                      </button>
                    </div>

                    <div className="text-center">
                      {isProcessingAudio ? (
                        <p className="text-sm text-gray-600">Processing your speech...</p>
                      ) : isListening ? (
                        <p className="text-sm text-red-600 font-medium">🎙️ Listening... Release to stop</p>
                      ) : (
                        <p className="text-sm text-gray-600">Press and hold to speak</p>
                      )}
                    </div>
                  </div>
                ) : (
                  // Text Mode Controls
                  <div className="flex items-center space-x-3">
                    <button
                      onClick={handleVoiceRecord}
                      className={`btn ${isRecording ? 'btn-primary' : 'btn-outline'} btn-sm`}
                      title={isRecording ? 'Stop recording' : 'Start voice recording'}
                    >
                      {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    </button>

                    <div className="flex-1 relative">
                      <input
                        type="text"
                        placeholder="Type your message here..."
                        className="input w-full pr-12"
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                        disabled={isLoading}
                      />
                      <button
                        onClick={handleSendMessage}
                        disabled={!inputMessage.trim() || isLoading}
                        className="absolute right-2 top-1/2 transform -translate-y-1/2 text-blue-600 hover:text-blue-700 disabled:text-gray-400"
                      >
                        <Send className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between mt-3 text-sm text-gray-500">
                  <div className="flex items-center space-x-4">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={showCorrections}
                        onChange={(e) => setShowCorrections(e.target.checked)}
                        className="mr-2"
                      />
                      Show grammar corrections
                    </label>

                    {conversationMode === 'audio' && selectedPartner && (
                      <button
                        onClick={() => speakText("Let me repeat that for you.")}
                        className="btn btn-outline btn-sm"
                      >
                        Repeat Last
                      </button>
                    )}
                  </div>
                  <div>
                    {conversationMode === 'audio' && selectedPartner ? (
                      <span>
                        Audio Partner: <span className="font-medium text-gray-700">{selectedPartner.name}</span>
                      </span>
                    ) : (
                      <span>
                        Topic: <span className="font-medium text-gray-700">{conversationTopic}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Starters */}
          {conversationMode === 'chat' && (
            <div className="mt-6">
              <h3 className="text-sm font-medium text-gray-700 mb-3">Quick conversation starters:</h3>
              <div className="flex flex-wrap gap-2">
                {[
                  "Tell me about your day",
                  "What are your hobbies?",
                  "Describe your hometown",
                  "What's your favorite food?",
                  "Talk about your job",
                  "What are your weekend plans?"
                ].map((starter, index) => (
                  <button
                    key={index}
                    onClick={() => setInputMessage(starter)}
                    className="btn btn-outline btn-sm text-xs"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Audio Conversation Tips */}
          {conversationMode === 'audio' && selectedPartner && (
            <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-blue-900 mb-2">🎙️ Audio Conversation Tips:</h3>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• Speak clearly and at a moderate pace</li>
                <li>• Press and hold the microphone button while speaking</li>
                <li>• Wait for the AI to finish speaking before responding</li>
                <li>• Review your transcript and corrections after each exchange</li>
                <li>• Practice pronunciation of corrected words</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConversationPage;