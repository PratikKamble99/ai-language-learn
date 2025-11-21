import { useState, useEffect } from 'react';
import {
  Clock,
  BookOpen,
  MessageCircle,
  Mic,
  Star,
  Flame,
  Loader2
} from 'lucide-react';
import api from '../services/api';

interface AnalyticsData {
  totalLessons: number;
  completedLessons: number;
  studyTime: number;
  currentStreak: number;
  longestStreak: number;
  averageScore: number;
  vocabularyLearned: number;
  conversationSessions: number;
  voiceSessions: number;
  achievements: number;
  weeklyData: Array<{
    day: string;
    lessons: number;
    time: number;
    score: number;
  }>;
}

const AnalyticsPage = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('7d');
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const periods = [
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: '90d', label: 'Last 3 months' },
    { value: '1y', label: 'Last year' }
  ];

  const getMaxValue = (data: any[], metric: string) => {
    return Math.max(...data.map(d => d[metric] || 0));
  };

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      const response = await api.get<AnalyticsData>(`/analytics?period=${selectedPeriod}`);
      setAnalyticsData(response);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, [selectedPeriod]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading analytics...</p>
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
            onClick={fetchAnalyticsData}
            className="btn btn-primary"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!analyticsData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">No analytics data available</p>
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
              <h1 className="text-2xl font-bold text-gray-900">Learning Analytics</h1>
              <p className="text-gray-600 mt-1">Track your progress and achievements</p>
            </div>
            
            <div className="mt-4 md:mt-0">
              <select
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="input"
              >
                {periods.map((period) => (
                  <option key={period.value} value={period.value}>
                    {period.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg p-6 shadow-sm border">
            <div className="flex items-center">
              <Clock className="w-8 h-8 text-blue-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Study Time</p>
                <p className="text-2xl font-bold text-gray-900">{formatTime(analyticsData.studyTime)}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border">
            <div className="flex items-center">
              <BookOpen className="w-8 h-8 text-green-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Lessons Completed</p>
                <p className="text-2xl font-bold text-gray-900">{analyticsData.completedLessons}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border">
            <div className="flex items-center">
              <Flame className="w-8 h-8 text-orange-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Current Streak</p>
                <p className="text-2xl font-bold text-gray-900">{analyticsData.currentStreak} days</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border">
            <div className="flex items-center">
              <Star className="w-8 h-8 text-yellow-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Average Score</p>
                <p className="text-2xl font-bold text-gray-900">{analyticsData.averageScore}%</p>
              </div>
            </div>
          </div>
        </div>

        {/* Weekly Progress Chart */}
        <div className="bg-white rounded-lg p-6 shadow-sm border mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Weekly Progress</h2>
          
          <div className="h-64">
            <div className="flex items-end justify-between h-48 mb-4">
              {analyticsData.weeklyData.map((day, index) => {
                const value = day.lessons;
                const maxValue = getMaxValue(analyticsData.weeklyData, 'lessons');
                const height = maxValue > 0 ? (value / maxValue) * 100 : 0;
                
                return (
                  <div key={index} className="flex flex-col items-center flex-1">
                    <div className="w-full flex justify-center mb-2">
                      <div
                        className="bg-blue-500 rounded-t w-8 transition-all duration-300 hover:bg-blue-600"
                        style={{ height: `${height}%` }}
                        title={`${day.day}: ${value} lessons`}
                      ></div>
                    </div>
                    <span className="text-xs text-gray-600">{day.day}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Activity Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Activity Summary</h2>
              
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <BookOpen className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-blue-600">{analyticsData.completedLessons}</div>
                  <div className="text-sm text-gray-600">Lessons</div>
                </div>

                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <MessageCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-green-600">{analyticsData.conversationSessions}</div>
                  <div className="text-sm text-gray-600">Conversations</div>
                </div>

                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <Mic className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-purple-600">{analyticsData.voiceSessions}</div>
                  <div className="text-sm text-gray-600">Voice Sessions</div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <h3 className="font-semibold text-gray-900 mb-4">Quick Stats</h3>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Longest Streak</span>
                  <span className="font-medium">{analyticsData.longestStreak} days</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Words Learned</span>
                  <span className="font-medium">{analyticsData.vocabularyLearned}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Sessions</span>
                  <span className="font-medium">{analyticsData.conversationSessions + analyticsData.voiceSessions}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Achievements</span>
                  <span className="font-medium">{analyticsData.achievements}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;