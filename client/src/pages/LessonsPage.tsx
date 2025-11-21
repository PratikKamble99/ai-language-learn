import { useState, useEffect } from 'react';
import { getCurrentUser } from '../services/auth';
import type { User as UserType } from '../services/auth';
import { 
  BookOpen, 
  Clock, 
  Play, 
  CheckCircle, 
  Search,
  Plus,
  Sparkles,
  Loader2
} from 'lucide-react';
import { ProficiencyLevel } from '../types';
import * as api from '../services/fetchApi';

interface Lesson {
  id: number;
  title: string;
  description: string;
  difficultyLevel: ProficiencyLevel;
  estimatedDuration: number;
  language: string;
  content: any;
  createdAt: string;
  progress?: {
    completed: boolean;
    score: number;
    completedAt?: string;
  };
}

const LessonsPage = () => {
  const [user, setUser] = useState<UserType | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<ProficiencyLevel | 'All'>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateTopic, setGenerateTopic] = useState('');

  useEffect(() => {
    setUser(getCurrentUser());
  }, []);
  const [generateLevel, setGenerateLevel] = useState<ProficiencyLevel>('Beginner');
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const levels: (ProficiencyLevel | 'All')[] = ['All', 'Beginner', 'Intermediate', 'Advanced'];

  useEffect(() => {
    fetchLessons();
  }, []);

  const fetchLessons = async () => {
    try {
      setLoading(true);
      const response = await api.get<Lesson[]>('/lessons');
      setLessons(response);
    } catch (error) {
      console.error('Failed to fetch lessons:', error);
      setError('Failed to load lessons');
    } finally {
      setLoading(false);
    }
  };

  const filteredLessons = lessons.filter(lesson => {
    const matchesLevel = selectedLevel === 'All' || lesson.difficultyLevel === selectedLevel;
    const matchesSearch = lesson.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         lesson.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesLevel && matchesSearch;
  });

  const stats = {
    completed: lessons.filter(l => l.progress?.completed).length,
    inProgress: lessons.filter(l => l.progress && !l.progress.completed).length,
    total: lessons.length,
    averageRating: lessons.length > 0 ? 
      (lessons.reduce((acc, l) => acc + (l.progress?.score || 0), 0) / lessons.length).toFixed(1) : 
      '0.0'
  };

  const getDifficultyColor = (level: ProficiencyLevel) => {
    switch (level) {
      case 'Beginner': return 'bg-green-100 text-green-800';
      case 'Intermediate': return 'bg-yellow-100 text-yellow-800';
      case 'Advanced': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const generateAILesson = async () => {
    if (!generateTopic.trim()) return;

    setIsGenerating(true);
    try {
      const response = await api.postWithResponse('/lessons/generate', {
        topic: generateTopic,
        level: generateLevel,
        language: user?.targetLanguage || 'English'
      });
      
      if (response.success) {
        // Refresh lessons list to include the new lesson
        await fetchLessons();
        setShowGenerateModal(false);
        setGenerateTopic('');
      } else {
        throw new Error(response.error || 'Failed to generate lesson');
      }
    } catch (error) {
      console.error('Generate lesson error:', error);
      alert('Failed to generate lesson. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading lessons...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={fetchLessons}
            className="btn btn-primary"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">English Lessons</h1>
              <p className="text-gray-600 mt-1">
                Master English with AI-powered lessons and interactive exercises
              </p>
            </div>
            
            <div className="flex items-center space-x-3 mt-4 md:mt-0">
              <button
                onClick={() => setShowGenerateModal(true)}
                className="btn btn-primary"
              >
                <Plus className="w-4 h-4 mr-2" />
                Generate AI Lesson
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg p-6 shadow-sm border text-center">
            <div className="text-2xl font-bold text-blue-600 mb-1">{stats.total}</div>
            <div className="text-sm text-gray-600">Total Lessons</div>
          </div>
          <div className="bg-white rounded-lg p-6 shadow-sm border text-center">
            <div className="text-2xl font-bold text-green-600 mb-1">{stats.completed}</div>
            <div className="text-sm text-gray-600">Completed</div>
          </div>
          <div className="bg-white rounded-lg p-6 shadow-sm border text-center">
            <div className="text-2xl font-bold text-yellow-600 mb-1">{stats.inProgress}</div>
            <div className="text-sm text-gray-600">In Progress</div>
          </div>
          <div className="bg-white rounded-lg p-6 shadow-sm border text-center">
            <div className="text-2xl font-bold text-purple-600 mb-1">{stats.averageRating}</div>
            <div className="text-sm text-gray-600">Avg Score</div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg p-6 shadow-sm border mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search lessons..."
                  className="input pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              
              <select
                className="input"
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value as ProficiencyLevel | 'All')}
              >
                {levels.map(level => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Lessons Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredLessons.map((lesson) => (
            <div key={lesson.id} className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-shadow">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 mb-2">{lesson.title}</h3>
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">{lesson.description}</p>
                    
                    <div className="flex items-center space-x-3 mb-4">
                      <span className={`badge ${getDifficultyColor(lesson.difficultyLevel)}`}>
                        {lesson.difficultyLevel}
                      </span>
                      <div className="flex items-center text-sm text-gray-500">
                        <Clock className="w-4 h-4 mr-1" />
                        <span>{lesson.estimatedDuration} min</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  {lesson.progress?.completed ? (
                    <button className="btn btn-outline btn-sm">
                      <CheckCircle className="w-4 h-4 mr-1 text-green-600" />
                      Review ({lesson.progress.score}%)
                    </button>
                  ) : (
                    <button className="btn btn-primary btn-sm">
                      <Play className="w-4 h-4 mr-1" />
                      {lesson.progress ? 'Continue' : 'Start'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {filteredLessons.length === 0 && (
          <div className="text-center py-12">
            <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No lessons found</h3>
            <p className="text-gray-600">Try adjusting your filters or search terms.</p>
          </div>
        )}
      </div>

      {/* Generate Lesson Modal */}
      {showGenerateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Generate AI Lesson</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Lesson Topic
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g., Past Tense Verbs, Business Meetings"
                  value={generateTopic}
                  onChange={(e) => setGenerateTopic(e.target.value)}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Difficulty Level
                </label>
                <select
                  className="input"
                  value={generateLevel}
                  onChange={(e) => setGenerateLevel(e.target.value as ProficiencyLevel)}
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
            </div>
            
            <div className="flex items-center justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowGenerateModal(false)}
                className="btn btn-secondary"
                disabled={isGenerating}
              >
                Cancel
              </button>
              <button
                onClick={generateAILesson}
                disabled={isGenerating || !generateTopic.trim()}
                className="btn btn-primary"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LessonsPage;