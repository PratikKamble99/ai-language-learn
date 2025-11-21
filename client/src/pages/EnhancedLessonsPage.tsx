import { useState, useEffect } from 'react';
import { getCurrentUser } from '../services/auth';
import type { User as UserType } from '../services/auth';
import { useNavigate } from 'react-router-dom';
import { 
  BookOpen, 
  Clock, 
  Play, 
  Search,
  Sparkles,
  Loader2,
  Brain,
  Target,
  TrendingUp,
  Star,
  Zap,
  Users,
  ChevronRight
} from 'lucide-react';
import { lessonFlowService } from '../services/lessonFlowService';
import { 
  LessonMetadata, 
  LessonPath, 
  LessonRecommendation, 
  LessonCategory, 
  DifficultyLevel,
  LessonType 
} from '../types/lessons';

const EnhancedLessonsPage = () => {
  const [user, setUser] = useState<UserType | null>(null);
  const navigate = useNavigate();
  
  useEffect(() => {
    setUser(getCurrentUser());
  }, []);
  
  // Core state
  const [lessons, setLessons] = useState<LessonMetadata[]>([]);
  const [recommendations, setRecommendations] = useState<LessonRecommendation[]>([]);
  const [lessonPaths, setLessonPaths] = useState<LessonPath[]>([]);
  const [dailyRecommendations, setDailyRecommendations] = useState<any>(null);
  
  // UI state
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'recommended' | 'browse' | 'paths' | 'ai-generate'>('recommended');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<LessonCategory | 'all'>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel | 'all'>('all');
  const [selectedType, setSelectedType] = useState<LessonType | 'all'>('all');
  
  // AI Generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiRequest, setAiRequest] = useState({
    topic: '',
    category: 'conversation' as LessonCategory,
    difficulty: 'intermediate' as DifficultyLevel,
    duration: 15
  });

  const categories: LessonCategory[] = ['grammar', 'vocabulary', 'conversation', 'pronunciation', 'listening', 'reading', 'writing'];
  const difficulties: DifficultyLevel[] = ['beginner', 'intermediate', 'advanced'];
  const lessonTypes: LessonType[] = ['manual', 'ai_generated', 'adaptive', 'personalized'];

  useEffect(() => {
    loadInitialData();
  }, [user?.id]);

  const loadInitialData = async () => {
    if (!user?.id) {
      console.log('No user ID, skipping data load');
      setLoading(false);
      return;
    }
    
    console.log('Loading lesson data for user:', user.id);
    setLoading(true);
    try {
      const [
        recommendationsData,
        pathsData,
        dailyData
      ] = await Promise.all([
        lessonFlowService.getPersonalizedRecommendations(user.id.toString()),
        lessonFlowService.getLessonPaths(),
        lessonFlowService.getDailyRecommendations(user.id.toString())
      ]);

      console.log('Loaded data:', {
        recommendations: recommendationsData.length,
        paths: pathsData.length,
        daily: dailyData
      });

      setRecommendations(recommendationsData);
      setLessonPaths(pathsData);
      setDailyRecommendations(dailyData);
    } catch (error) {
      console.error('Failed to load lesson data:', error);
      // Show empty state instead of error
      setRecommendations([]);
      setLessonPaths([]);
      setDailyRecommendations(null);
    } finally {
      setLoading(false);
    }
  };

  const searchLessons = async () => {
    try {
      const searchParams = {
        search: searchQuery || undefined,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        difficulty: selectedDifficulty !== 'all' ? selectedDifficulty : undefined,
        type: selectedType !== 'all' ? selectedType : undefined
      };

      const results = await lessonFlowService.searchLessons(searchParams);
      setLessons(results);
    } catch (error) {
      console.error('Failed to search lessons:', error);
    }
  };

  const generateAILesson = async () => {
    if (!aiRequest.topic.trim() || !user) return;

    setIsGenerating(true);
    try {
      const userProfile = await lessonFlowService.getUserLearningProfile(user.id.toString());
      
      const request = {
        ...aiRequest,
        userLevel: user.proficiencyLevel || 'intermediate',
        userInterests: userProfile.interests,
        weakAreas: [], // Could be populated from user analytics
        preferredStyle: userProfile.learningStyle
      };

      const result = await lessonFlowService.generateAILesson(request);
      
      if (result) {
        // Add the new lesson to the list
        setLessons(prev => [result.lesson, ...prev]);
        // Reset form
        setAiRequest({
          topic: '',
          category: 'conversation',
          difficulty: 'intermediate',
          duration: 15
        });
        // Switch to browse tab to show the new lesson
        setActiveTab('browse');
      }
    } catch (error) {
      console.error('Failed to generate AI lesson:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const startLesson = (lessonId: string) => {
    // Navigate to lesson player
    navigate(`/lesson/${lessonId}`);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'low': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getTypeIcon = (type: LessonType) => {
    switch (type) {
      case 'manual': return <BookOpen className="w-4 h-4" />;
      case 'ai_generated': return <Brain className="w-4 h-4" />;
      case 'adaptive': return <Target className="w-4 h-4" />;
      case 'personalized': return <Star className="w-4 h-4" />;
      default: return <BookOpen className="w-4 h-4" />;
    }
  };

  const getCategoryIcon = (category: LessonCategory) => {
    switch (category) {
      case 'grammar': return '📝';
      case 'vocabulary': return '📚';
      case 'conversation': return '💬';
      case 'pronunciation': return '🗣️';
      case 'listening': return '👂';
      case 'reading': return '📖';
      case 'writing': return '✍️';
      default: return '📚';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading your personalized lessons...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Smart Learning Hub</h1>
              <p className="text-gray-600">AI-powered personalized lessons for {user?.name}</p>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="bg-blue-50 px-4 py-2 rounded-lg">
                <div className="flex items-center text-blue-700">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  <span className="text-sm font-medium">Level: {user?.proficiencyLevel}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="mt-6 border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              {[
                { id: 'recommended', label: 'Recommended', icon: Target },
                { id: 'browse', label: 'Browse All', icon: Search },
                { id: 'paths', label: 'Learning Paths', icon: Users },
                { id: 'ai-generate', label: 'AI Generate', icon: Sparkles }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <tab.icon className="w-4 h-4 mr-2" />
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Daily Recommendations Banner */}
        {dailyRecommendations && activeTab === 'recommended' && (
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl text-white p-6 mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold mb-2">Today's Learning Plan</h2>
                <p className="text-blue-100">
                  {dailyRecommendations.newLessons.length} new lessons • 
                  {dailyRecommendations.reviewLessons.length} review sessions • 
                  ~{dailyRecommendations.estimatedTime} minutes
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold">{dailyRecommendations.estimatedTime}min</div>
                <div className="text-blue-100 text-sm">Estimated time</div>
              </div>
            </div>
          </div>
        )}

        {/* Tab Content */}
        {activeTab === 'recommended' && (
          <div className="space-y-8">
            {recommendations.length === 0 ? (
              <div className="bg-white rounded-lg shadow-sm p-12 text-center">
                <Brain className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Recommendations Yet</h3>
                <p className="text-gray-600 mb-6">
                  Complete some lessons to get personalized recommendations, or browse all lessons in the Browse tab.
                </p>
                <button
                  onClick={() => setActiveTab('browse')}
                  className="btn btn-primary"
                >
                  Browse All Lessons
                </button>
              </div>
            ) : (
              <>
                {/* High Priority Recommendations */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <Zap className="w-5 h-5 mr-2 text-yellow-500" />
                    Priority Lessons
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {recommendations.filter(r => r.priority === 'high').map((rec) => (
                  <div key={rec.lessonId} className="bg-white rounded-lg shadow-sm border border-red-200 p-6">
                    <div className="flex items-center justify-between mb-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(rec.priority)}`}>
                        {rec.priority.toUpperCase()}
                      </span>
                      <div className="text-sm text-gray-500">
                        {Math.round(rec.confidence * 100)}% match
                      </div>
                    </div>
                    
                    <h4 className="font-semibold text-gray-900 mb-2">Lesson #{rec.lessonId}</h4>
                    <p className="text-sm text-gray-600 mb-4">{rec.reason}</p>
                    
                    <button
                      onClick={() => startLesson(rec.lessonId)}
                      className="w-full btn btn-primary btn-sm"
                    >
                      Start Learning
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Other Recommendations */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">More Recommendations</h3>
              <div className="bg-white rounded-lg shadow-sm">
                {recommendations.filter(r => r.priority !== 'high').map((rec, index) => (
                  <div key={rec.lessonId} className={`p-4 flex items-center justify-between ${
                    index !== recommendations.length - 1 ? 'border-b border-gray-200' : ''
                  }`}>
                    <div className="flex-1">
                      <div className="flex items-center mb-1">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium mr-3 ${getPriorityColor(rec.priority)}`}>
                          {rec.priority}
                        </span>
                        <h4 className="font-medium text-gray-900">Lesson #{rec.lessonId}</h4>
                      </div>
                      <p className="text-sm text-gray-600">{rec.reason}</p>
                    </div>
                    
                    <div className="flex items-center space-x-3">
                      <div className="text-sm text-gray-500">
                        {Math.round(rec.confidence * 100)}% match
                      </div>
                      <button
                        onClick={() => startLesson(rec.lessonId)}
                        className="btn btn-outline btn-sm"
                      >
                        Start
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'browse' && (
          <div>
            {/* Search and Filters */}
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                  <input
                    type="text"
                    placeholder="Search lessons..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="input w-full"
                  />
                </div>
                
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as any)}
                  className="input"
                >
                  <option value="all">All Categories</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>
                      {getCategoryIcon(cat)} {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </option>
                  ))}
                </select>
                
                <select
                  value={selectedDifficulty}
                  onChange={(e) => setSelectedDifficulty(e.target.value as any)}
                  className="input"
                >
                  <option value="all">All Levels</option>
                  {difficulties.map(diff => (
                    <option key={diff} value={diff}>
                      {diff.charAt(0).toUpperCase() + diff.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="mt-4 flex justify-between items-center">
                <div className="flex items-center space-x-4">
                  <select
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value as any)}
                    className="input"
                  >
                    <option value="all">All Types</option>
                    {lessonTypes.map(type => (
                      <option key={type} value={type}>
                        {type.replace('_', ' ').charAt(0).toUpperCase() + type.replace('_', ' ').slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
                
                <button
                  onClick={searchLessons}
                  className="btn btn-primary"
                >
                  <Search className="w-4 h-4 mr-2" />
                  Search
                </button>
              </div>
            </div>

            {/* Lessons Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {lessons.map((lesson) => (
                <div key={lesson.id} className="bg-white rounded-lg shadow-sm border p-6 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center">
                      {getTypeIcon(lesson.type)}
                      <span className="ml-2 text-xs text-gray-500 capitalize">
                        {lesson.type.replace('_', ' ')}
                      </span>
                    </div>
                    <span className="text-2xl">{getCategoryIcon(lesson.category)}</span>
                  </div>
                  
                  <h3 className="font-semibold text-gray-900 mb-2">{lesson.title}</h3>
                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">{lesson.description}</p>
                  
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                    <span className="capitalize">{lesson.difficulty}</span>
                    <span className="flex items-center">
                      <Clock className="w-3 h-3 mr-1" />
                      {lesson.estimatedDuration}min
                    </span>
                  </div>
                  
                  <button
                    onClick={() => startLesson(lesson.id)}
                    className="w-full btn btn-primary btn-sm"
                  >
                    <Play className="w-4 h-4 mr-2" />
                    Start Lesson
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'paths' && (
          <div className="space-y-6">
            {lessonPaths.map((path) => (
              <div key={path.id} className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{path.name}</h3>
                    <p className="text-gray-600">{path.description}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-gray-500">
                      {path.lessons.length} lessons • {path.estimatedDuration}h
                    </div>
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 mt-1">
                      {path.difficulty}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center text-sm text-gray-500">
                    <span className="text-lg mr-2">{getCategoryIcon(path.category)}</span>
                    {path.category} • {path.isAdaptive ? 'Adaptive' : 'Fixed'} path
                  </div>
                  
                  <button className="btn btn-outline">
                    <ChevronRight className="w-4 h-4 mr-2" />
                    Start Path
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'ai-generate' && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-lg shadow-sm p-8">
              <div className="text-center mb-8">
                <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-8 h-8 text-purple-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Generate AI Lesson</h2>
                <p className="text-gray-600">Create a personalized lesson tailored to your needs</p>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    What would you like to learn about?
                  </label>
                  <input
                    type="text"
                    value={aiRequest.topic}
                    onChange={(e) => setAiRequest(prev => ({ ...prev, topic: e.target.value }))}
                    placeholder="e.g., Business presentations, Travel conversations, Grammar rules..."
                    className="input w-full"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                    <select
                      value={aiRequest.category}
                      onChange={(e) => setAiRequest(prev => ({ ...prev, category: e.target.value as LessonCategory }))}
                      className="input w-full"
                    >
                      {categories.map(cat => (
                        <option key={cat} value={cat}>
                          {getCategoryIcon(cat)} {cat.charAt(0).toUpperCase() + cat.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Difficulty</label>
                    <select
                      value={aiRequest.difficulty}
                      onChange={(e) => setAiRequest(prev => ({ ...prev, difficulty: e.target.value as DifficultyLevel }))}
                      className="input w-full"
                    >
                      {difficulties.map(diff => (
                        <option key={diff} value={diff}>
                          {diff.charAt(0).toUpperCase() + diff.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Duration (minutes)</label>
                    <select
                      value={aiRequest.duration}
                      onChange={(e) => setAiRequest(prev => ({ ...prev, duration: parseInt(e.target.value) }))}
                      className="input w-full"
                    >
                      <option value={10}>10 minutes</option>
                      <option value={15}>15 minutes</option>
                      <option value={20}>20 minutes</option>
                      <option value={30}>30 minutes</option>
                      <option value={45}>45 minutes</option>
                    </select>
                  </div>
                </div>

                <button
                  onClick={generateAILesson}
                  disabled={!aiRequest.topic.trim() || isGenerating}
                  className="w-full btn btn-primary btn-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Generating Lesson...
                    </>
                  ) : (
                    <>
                      <Brain className="w-5 h-5 mr-2" />
                      Generate Lesson
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EnhancedLessonsPage;