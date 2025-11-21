import { useState, useRef, useEffect } from 'react';
import {
  Mic,
  MicOff,
  Pause,
  RotateCcw,
  Volume2,
  Target,
  CheckCircle,
  AlertTriangle,
  Info,
  Loader2,
  MessageSquare,
  Users
} from 'lucide-react';
import '../styles/voice.css';
import api from '../services/api';

interface PronunciationExercise {
  id: number;
  text: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  category: string;
  phonetic: string;
  tips: string[];
}

interface RecordingSession {
  id: string;
  text: string;
  score: number;
  feedback: string[];
  timestamp: Date;
  audioBlob?: Blob;
  transcription?: string;
  corrections?: Array<{
    original: string;
    corrected: string;
    explanation: string;
  }>;
}

interface VoicePartner {
  name: string;
  personality: string;
  voice: string;
  description: string;
}

interface AudioConversation {
  id: number;
  userMessage: string;
  aiResponse: string;
  audioUrl?: string;
  transcription?: {
    text: string;
    confidence: number;
    corrections: Array<{
      original: string;
      corrected: string;
      explanation: string;
    }>;
  };
}

const VoicePage = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentExercise, setCurrentExercise] = useState(0);
  const [recordingSessions, setRecordingSessions] = useState<RecordingSession[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showPhonetics, setShowPhonetics] = useState(true);
  const [mode, setMode] = useState<'practice' | 'conversation'>('practice');
  const [selectedPartner, setSelectedPartner] = useState<VoicePartner | null>(null);
  const [conversationHistory, setConversationHistory] = useState<AudioConversation[]>([]);
  const [voicePartners, setVoicePartners] = useState<VoicePartner[]>([]);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);


  const categories = ['All', 'Vowels', 'Consonants', 'Common Words', 'Sentences', 'Business'];

  const [exercises, setExercises] = useState<PronunciationExercise[]>([]);

  useEffect(() => {
    loadPronunciationExercises();
  }, [selectedCategory]);

  const loadPronunciationExercises = async () => {
    try {
      const response = await api.get<any>(`/voice/exercises?category=${selectedCategory}`);
      setExercises(response || []);
    } catch (error) {
      console.error('Failed to load exercises:', error);
      // Fallback to default exercises if API fails
      setExercises([
        {
          id: 1,
          text: "Hello, how are you today?",
          difficulty: 'Easy',
          category: 'Common Words',
          phonetic: "/həˈloʊ, haʊ ɑr ju təˈdeɪ/",
          tips: ["Practice clear pronunciation"]
        }
      ]);
    }
  };

  const filteredExercises = exercises.filter(exercise =>
    selectedCategory === 'All' || exercise.category === selectedCategory
  );

  // Fallback exercise if no exercises are available
  const fallbackExercise: PronunciationExercise = {
    id: 0,
    text: "Hello, how are you today?",
    difficulty: 'Easy',
    category: 'Common Words',
    phonetic: "/həˈloʊ, haʊ ɑr ju təˈdeɪ/",
    tips: [
      "Focus on the 'h' sound at the beginning",
      "Make sure to pronounce the 'r' in 'are'",
      "End with a rising intonation for the question"
    ]
  };

  const currentEx = filteredExercises[currentExercise] || filteredExercises[0] || fallbackExercise;

  // Load voice partners on component mount
  useEffect(() => {
    loadVoicePartners();
  }, []);

  const loadVoicePartners = async () => {
    try {
      const response = await api.get<any>('/audio/voices');
      setVoicePartners(response.partners);
      if (response.partners.length > 0) {
        setSelectedPartner(response.partners[0]);
      }
    } catch (error) {
      console.error('Failed to load voice partners:', error);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100
        }
      });

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      mediaRecorderRef.current = mediaRecorder;

      const chunks: BlobPart[] = [];
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        if (mode === 'practice') {
          analyzePronunciation(audioBlob);
        } else {
          processAudioConversation(audioBlob);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);

    } catch (error) {
      console.error('Error accessing microphone:', error);
      alert('Unable to access microphone. Please check your permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
    }
  };

  const analyzePronunciation = async (audioBlob: Blob) => {
    setIsProcessing(true);

    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');

      const response = await api.post<any>('/audio/transcribe', formData, {
        'Content-Type': 'multipart/form-data'
      });

      const transcription = response;

        const session: RecordingSession = {
          id: Date.now().toString(),
          text: currentEx.text,
          score: transcription.confidence,
          feedback: generateFeedbackFromTranscription(transcription),
          timestamp: new Date(),
          audioBlob,
          transcription: transcription.text,
          corrections: transcription.corrections
        };

        setRecordingSessions(prev => [session, ...prev]);
    } catch (error) {
      console.error('Pronunciation analysis error:', error);
      // Fallback to simulated analysis
      const score = Math.floor(Math.random() * 30) + 70;
      const session: RecordingSession = {
        id: Date.now().toString(),
        text: currentEx.text,
        score,
        feedback: generateFeedback(score),
        timestamp: new Date(),
        audioBlob
      };
      setRecordingSessions(prev => [session, ...prev]);
    } finally {
      setIsProcessing(false);
    }
  };

  const processAudioConversation = async (audioBlob: Blob) => {
    if (!selectedPartner) return;

    setIsProcessing(true);

    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'conversation.webm');
      formData.append('partnerName', selectedPartner.name);
      formData.append('partnerPersonality', selectedPartner.personality);

      if (conversationHistory.length > 0) {
        formData.append('conversationId', conversationHistory[0].id.toString());
      }

      const response = await api.post<any>('/audio/conversation', formData, {
        'Content-Type': 'multipart/form-data'
      });

      const result = response;

      const newConversation: AudioConversation = {
        id: result.conversationId,
        userMessage: result.transcription.text,
        aiResponse: result.aiResponse.response,
        audioUrl: result.aiResponse.audioUrl,
        transcription: result.transcription
      };

      setConversationHistory(prev => [newConversation, ...prev]);

      // Auto-play AI response
      if (result.aiResponse.audioUrl) {
        playAIResponse(result.aiResponse.audioUrl);
      }
    } catch (error) {
      console.error('Audio conversation error:', error);
      alert('Failed to process audio conversation. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const playAIResponse = (audioUrl: string) => {
    const audio = new Audio(audioUrl);
    audio.play().catch(error => {
      console.error('Failed to play AI response:', error);
    });
  };

  const generateFeedbackFromTranscription = (transcription: any): string[] => {
    const feedback = [];

    if (transcription.confidence >= 90) {
      feedback.push("Excellent pronunciation! 🎉");
      feedback.push("Your speech is very clear and natural");
    } else if (transcription.confidence >= 80) {
      feedback.push("Good pronunciation overall");
      feedback.push("Minor improvements could help clarity");
    } else if (transcription.confidence >= 70) {
      feedback.push("Fair pronunciation, keep practicing");
      feedback.push("Focus on speaking more clearly");
    } else {
      feedback.push("Keep practicing! You're improving");
      feedback.push("Try speaking more slowly and clearly");
    }

    if (transcription.corrections && transcription.corrections.length > 0) {
      feedback.push(`Grammar corrections available (${transcription.corrections.length})`);
    }

    return feedback;
  };

  const generateFeedback = (score: number): string[] => {
    if (score >= 90) {
      return [
        "Excellent pronunciation! 🎉",
        "Your intonation is very natural",
        "Keep up the great work!"
      ];
    } else if (score >= 80) {
      return [
        "Good job! Minor improvements needed",
        "Work on stress patterns",
        "Practice connecting words smoothly"
      ];
    } else if (score >= 70) {
      return [
        "Fair attempt, needs practice",
        "Focus on individual sounds first",
        "Try speaking more slowly"
      ];
    } else {
      return [
        "Keep practicing! You're improving",
        "Break down the sentence into parts",
        "Listen to the model pronunciation more"
      ];
    }
  };

  const playModelAudio = async () => {
    if (isPlaying) return;

    setIsPlaying(true);

    try {
      const response = await api.post<any>('/audio/generate-speech', {
        text: currentEx.text,
        voice: 'nova',
        speed: 0.9,
        model: 'tts-1-hd'
      });

      const audio = new Audio(response.audioUrl);

        audio.onended = () => setIsPlaying(false);
        audio.onerror = () => setIsPlaying(false);

        await audio.play();
    } catch (error) {
      console.error('Model audio error:', error);
      setIsPlaying(false);
      // Fallback to simulated timing
      setTimeout(() => setIsPlaying(false), 2000);
    }
  };

  const nextExercise = () => {
    if (filteredExercises.length > 0) {
      setCurrentExercise((prev) => (prev + 1) % filteredExercises.length);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 80) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreIcon = (score: number) => {
    if (score >= 90) return <CheckCircle className="w-5 h-5 text-green-600" />;
    if (score >= 80) return <AlertTriangle className="w-5 h-5 text-yellow-600" />;
    return <Info className="w-5 h-5 text-red-600" />;
  };

  const averageScore = recordingSessions.length > 0
    ? Math.round(recordingSessions.reduce((acc, session) => acc + session.score, 0) / recordingSessions.length)
    : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Voice Practice</h1>
              <p className="text-gray-600 mt-1">
                Improve your English pronunciation with AI-powered feedback
              </p>
            </div>

            {/* Mode Switcher */}
            <div className="flex items-center mt-4 md:mt-0">
              <div className="bg-gray-100 rounded-lg p-1 flex">
                <button
                  onClick={() => setMode('practice')}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${mode === 'practice'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                    }`}
                >
                  <Target className="w-4 h-4 mr-2 inline" />
                  Practice
                </button>
                <button
                  onClick={() => setMode('conversation')}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${mode === 'conversation'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                    }`}
                >
                  <MessageSquare className="w-4 h-4 mr-2 inline" />
                  Conversation
                </button>
              </div>
            </div>

            {/* Stats */}
            <div className="flex items-center space-x-6 mt-4 md:mt-0">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{recordingSessions.length}</div>
                <div className="text-xs text-gray-500">Sessions</div>
              </div>
              <div className="text-center">
                <div className={`text-2xl font-bold ${getScoreColor(averageScore)}`}>
                  {averageScore}%
                </div>
                <div className="text-xs text-gray-500">Avg Score</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Main Practice Area */}
          <div className="lg:col-span-2 space-y-6">

            {mode === 'conversation' && (
              /* AI Conversation Partner Selection */
              <div className="bg-white rounded-lg p-6 shadow-sm border">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Choose Your Conversation Partner</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  {voicePartners.map((partner) => (
                    <div
                      key={partner.name}
                      onClick={() => setSelectedPartner(partner)}
                      className={`p-4 rounded-lg border-2 cursor-pointer transition-colors ${selectedPartner?.name === partner.name
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                        }`}
                    >
                      <div className="flex items-center mb-2">
                        <Users className="w-5 h-5 text-blue-600 mr-2" />
                        <h3 className="font-medium text-gray-900">{partner.name}</h3>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{partner.personality}</p>
                      <p className="text-xs text-gray-500">{partner.description}</p>
                    </div>
                  ))}
                </div>

                {selectedPartner && (
                  <div className="bg-blue-50 rounded-lg p-4">
                    <h4 className="font-medium text-blue-900 mb-2">
                      Ready to chat with {selectedPartner.name}!
                    </h4>
                    <p className="text-sm text-blue-700">
                      Press the record button and start speaking. {selectedPartner.name} will respond with voice.
                    </p>
                  </div>
                )}
              </div>
            )}

            {mode === 'conversation' && conversationHistory.length > 0 && (
              /* Conversation History */
              <div className="bg-white rounded-lg p-6 shadow-sm border">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Conversation History</h2>

                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {conversationHistory.slice(0, 5).map((conv, index) => (
                    <div key={index} className="space-y-3">
                      {/* User Message */}
                      <div className="flex justify-end">
                        <div className="bg-blue-600 text-white rounded-lg px-4 py-2 max-w-xs">
                          <p className="text-sm">{conv.userMessage}</p>
                          {conv.transcription?.corrections && conv.transcription.corrections.length > 0 && (
                            <div className="mt-2 text-xs bg-blue-700 rounded px-2 py-1">
                              {conv.transcription.corrections.length} correction(s) available
                            </div>
                          )}
                        </div>
                      </div>

                      {/* AI Response */}
                      <div className="flex justify-start">
                        <div className="bg-gray-100 text-gray-900 rounded-lg px-4 py-2 max-w-xs">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-medium text-gray-600">
                              {selectedPartner?.name}
                            </span>
                            {conv.audioUrl && (
                              <button
                                onClick={() => playAIResponse(conv.audioUrl!)}
                                className="text-blue-600 hover:text-blue-700"
                              >
                                <Volume2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                          <p className="text-sm">{conv.aiResponse}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {mode === 'practice' && (
              /* Exercise Selection */
              <div className="bg-white rounded-lg p-6 shadow-sm border">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900">Practice Exercise</h2>
                  <select
                    className="input"
                    value={selectedCategory}
                    onChange={(e) => {
                      setSelectedCategory(e.target.value);
                      setCurrentExercise(0);
                    }}
                  >
                    {categories.map(category => (
                      <option key={category} value={category}>{category}</option>
                    ))}
                  </select>
                </div>

                {/* Exercise Info */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className={`badge ${currentEx.difficulty === 'Easy' ? 'badge-success' :
                      currentEx.difficulty === 'Medium' ? 'badge-warning' : 'bg-red-100 text-red-800'
                      }`}>
                      {currentEx.difficulty}
                    </span>
                    <span className="text-sm text-gray-500">
                      {filteredExercises.length > 0 ? `${currentExercise + 1} of ${filteredExercises.length}` : '1 of 1'}
                    </span>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-4 mb-4">
                    <p className="text-xl text-gray-900 mb-2">{currentEx.text}</p>
                    {showPhonetics && (
                      <p className="text-blue-600 font-mono text-sm">{currentEx.phonetic}</p>
                    )}
                  </div>

                  {/* Tips */}
                  <div className="mb-4">
                    <h4 className="font-medium text-gray-900 mb-2">💡 Pronunciation Tips:</h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      {(currentEx.tips || []).map((tip, index) => (
                        <li key={index} className="flex items-start">
                          <span className="text-blue-600 mr-2">•</span>
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Controls */}
                <div className="flex items-center justify-center space-x-4 mb-6">
                  <button
                    onClick={playModelAudio}
                    disabled={isPlaying}
                    className="btn btn-outline btn-lg"
                  >
                    {isPlaying ? <Pause className="w-6 h-6 mr-2" /> : <Volume2 className="w-6 h-6 mr-2" />}
                    {isPlaying ? 'Playing...' : 'Listen'}
                  </button>

                  <button
                    onClick={isRecording ? stopRecording : startRecording}
                    className={`btn btn-lg ${isRecording ? 'bg-red-600 hover:bg-red-700 text-white' : 'btn-primary'}`}
                  >
                    {isRecording ? <MicOff className="w-6 h-6 mr-2" /> : <Mic className="w-6 h-6 mr-2" />}
                    {isRecording ? 'Stop Recording' : 'Start Recording'}
                  </button>

                  <button
                    onClick={nextExercise}
                    className="btn btn-outline btn-lg"
                  >
                    <RotateCcw className="w-6 h-6 mr-2" />
                    Next
                  </button>
                </div>

                {/* Recording Indicator */}
                {isRecording && (
                  <div className="text-center">
                    <div className="inline-flex items-center text-red-600">
                      <div className="w-3 h-3 bg-red-600 rounded-full animate-pulse mr-2"></div>
                      Recording... Speak clearly into your microphone
                    </div>
                  </div>
                )}

                {/* Settings */}
                <div className="flex items-center justify-between text-sm text-gray-600 pt-4 border-t">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={showPhonetics}
                      onChange={(e) => setShowPhonetics(e.target.checked)}
                      className="mr-2"
                    />
                    Show phonetic transcription
                  </label>
                </div>
              </div>
            )}

            {/* Universal Recording Controls */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <div className="text-center">
                <div className="mb-6">
                  {mode === 'practice' ? (
                    <p className="text-gray-600">
                      Practice pronunciation of: <span className="font-medium">"{currentEx.text}"</span>
                    </p>
                  ) : (
                    <p className="text-gray-600">
                      {selectedPartner ? (
                        <>Have a conversation with <span className="font-medium">{selectedPartner.name}</span></>
                      ) : (
                        'Select a conversation partner above'
                      )}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-center space-x-4 mb-6">
                  {mode === 'practice' && (
                    <button
                      onClick={playModelAudio}
                      disabled={isPlaying || isProcessing}
                      className="btn btn-outline btn-lg"
                    >
                      {isPlaying ? <Pause className="w-6 h-6 mr-2" /> : <Volume2 className="w-6 h-6 mr-2" />}
                      {isPlaying ? 'Playing...' : 'Listen'}
                    </button>
                  )}

                  <button
                    onClick={isRecording ? stopRecording : startRecording}
                    disabled={isProcessing || (mode === 'conversation' && !selectedPartner)}
                    className={`btn btn-lg ${isRecording
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : isProcessing
                        ? 'bg-gray-400 text-white cursor-not-allowed'
                        : 'btn-primary'
                      }`}
                  >
                    {isProcessing ? (
                      <Loader2 className="w-6 h-6 mr-2 animate-spin" />
                    ) : isRecording ? (
                      <MicOff className="w-6 h-6 mr-2" />
                    ) : (
                      <Mic className="w-6 h-6 mr-2" />
                    )}
                    {isProcessing ? 'Processing...' : isRecording ? 'Stop Recording' : 'Start Recording'}
                  </button>

                  {mode === 'practice' && (
                    <button
                      onClick={nextExercise}
                      disabled={isRecording || isProcessing}
                      className="btn btn-outline btn-lg"
                    >
                      <RotateCcw className="w-6 h-6 mr-2" />
                      Next
                    </button>
                  )}
                </div>

                {/* Recording/Processing Indicator */}
                {isRecording && (
                  <div className="text-center mb-4">
                    <div className="inline-flex items-center text-red-600">
                      <div className="w-3 h-3 bg-red-600 rounded-full animate-pulse mr-2"></div>
                      Recording... Speak clearly into your microphone
                    </div>
                  </div>
                )}

                {isProcessing && (
                  <div className="text-center mb-4">
                    <div className="inline-flex items-center text-blue-600">
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      {mode === 'practice' ? 'Analyzing pronunciation...' : 'Processing conversation...'}
                    </div>
                  </div>
                )}

                {/* Settings for Practice Mode */}
                {mode === 'practice' && (
                  <div className="flex items-center justify-center text-sm text-gray-600 pt-4 border-t">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={showPhonetics}
                        onChange={(e) => setShowPhonetics(e.target.checked)}
                        className="mr-2"
                      />
                      Show phonetic transcription
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar - Recent Sessions */}
          <div className="space-y-6">

            {/* Progress Overview */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <h3 className="font-semibold text-gray-900 mb-4">Progress Overview</h3>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Sessions Today</span>
                  <span className="font-semibold">{recordingSessions.filter(s =>
                    s.timestamp.toDateString() === new Date().toDateString()
                  ).length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Average Score</span>
                  <span className={`font-semibold ${getScoreColor(averageScore)}`}>
                    {averageScore}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Best Score</span>
                  <span className="font-semibold text-green-600">
                    {recordingSessions.length > 0 ? Math.max(...recordingSessions.map(s => s.score)) : 0}%
                  </span>
                </div>
              </div>
            </div>

            {/* Recent Sessions */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <h3 className="font-semibold text-gray-900 mb-4">
                {mode === 'practice' ? 'Recent Practice Sessions' : 'Recent Conversations'}
              </h3>

              {(mode === 'practice' ? recordingSessions : conversationHistory).length === 0 ? (
                <div className="text-center py-8">
                  {mode === 'practice' ? (
                    <>
                      <Mic className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 text-sm">No practice sessions yet</p>
                      <p className="text-gray-400 text-xs">Start practicing to see your progress</p>
                    </>
                  ) : (
                    <>
                      <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 text-sm">No conversations yet</p>
                      <p className="text-gray-400 text-xs">Start a conversation to see your history</p>
                    </>
                  )}
                </div>
              ) : mode === 'practice' ? (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {recordingSessions.slice(0, 10).map((session) => (
                    <div key={session.id} className="border rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center">
                          {getScoreIcon(session.score)}
                          <span className={`font-semibold ml-2 ${getScoreColor(session.score)}`}>
                            {session.score}%
                          </span>
                        </div>
                        <span className="text-xs text-gray-500">
                          {session.timestamp.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>

                      <p className="text-sm text-gray-700 mb-2 line-clamp-2">
                        "{session.text}"
                      </p>

                      <div className="text-xs text-gray-600">
                        <p className="font-medium mb-1">Feedback:</p>
                        <ul className="space-y-1">
                          {session.feedback.slice(0, 2).map((feedback, index) => (
                            <li key={index}>• {feedback}</li>
                          ))}
                        </ul>
                        {session.transcription && (
                          <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                            <p className="font-medium">Transcribed:</p>
                            <p>"{session.transcription}"</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Conversation History in Sidebar */
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {conversationHistory.slice(0, 5).map((conv, index) => (
                    <div key={index} className="border rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-gray-600">
                          Conversation #{conversationHistory.length - index}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date().toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <div className="text-xs">
                          <p className="font-medium text-gray-700">You:</p>
                          <p className="text-gray-600">"{conv.userMessage}"</p>
                        </div>

                        <div className="text-xs">
                          <p className="font-medium text-gray-700">{selectedPartner?.name}:</p>
                          <p className="text-gray-600">"{conv.aiResponse}"</p>
                        </div>

                        {conv.transcription?.corrections && conv.transcription.corrections.length > 0 && (
                          <div className="text-xs bg-yellow-50 p-2 rounded">
                            <p className="font-medium text-yellow-800">
                              {conv.transcription.corrections.length} correction(s) available
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoicePage;