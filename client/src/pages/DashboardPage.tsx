import { useEffect, useState } from 'react';
import { getCurrentUser } from '../services/auth';
import type { User as UserType } from '../services/auth';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  MessageCircle,
  Mic,
  TrendingUp,
  Target,
  Flame,
  Star,
  Clock,
  Award,
  ChevronRight,
  Loader2
} from 'lucide-react';
import * as api from '../services/fetchApi';

interface DashboardStats {
  currentStreak: number;
  totalPoints: number;
  lessonsCompleted: number;
  weeklyGoal: { current: number; target: number };
  studyTime: string;
  accuracy: number;
}

interface RecentLesson {
  id: number;
  title: string;
  difficultyLevel: string;
  estimatedDuration: number;
  completed: boolean;
  progress?: number;
}

interface Achievement {
  id: number;
  title: string;
  description: string;
  points: number;
  earnedAt: string;
  action: string;
}

const DashboardPage = () => {
  const [user, setUser] = useState<UserType | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentLessons, setRecentLessons] = useState<RecentLesson[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setUser(getCurrentUser());
    fetchDashboardData();
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch user stats, lessons, and achievements in parallel
      const [statsResponse, lessonsResponse, achievementsResponse] = await Promise.all([
        api.get<any>('/users/stats'),
        api.get<any>('/lessons?limit=5'),
        api.get<any>('/rewards?limit=3')
      ]);

      setStats(statsResponse);
      setRecentLessons(lessonsResponse);
      setAchievements(achievementsResponse);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    {
      title: 'Continue Learning',
      description: 'Resume your English lessons',
      icon: <BookOpen className="w-6 h-6" />,
      link: '/lessons',
      color: 'bg-blue-500',
      progress: stats ? Math.round((stats.lessonsCompleted / 20) * 100) : null
    },
    {
      title: 'AI Conversation',
      description: 'Practice speaking with AI tutor',
      icon: <MessageCircle className="w-6 h-6" />,
      link: '/conversation',
      color: 'bg-green-500',
      progress: null
    },
    {
      title: 'Voice Practice',
      description: 'Improve your pronunciation',
      icon: <Mic className="w-6 h-6" />,
      link: '/voice',
      color: 'bg-purple-500',
      progress: null
    },
    {
      title: 'View Analytics',
      description: 'Track your progress',
      icon: <TrendingUp className="w-6 h-6" />,
      link: '/analytics',
      color: 'bg-orange-500',
      progress: null
    }
  ];

  const getAchievementIcon = (action: string) => {
    switch (action) {
      case 'lesson_completed': return '📚';
      case 'streak_milestone': return '🔥';
      case 'points_milestone': return '⭐';
      case 'conversation_milestone': return '💬';
      case 'perfect_score': return '🎯';
      case 'audio_conversation': return '🎙️';
      default: return '🏆';
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays} days ago`;
    return `${Math.floor(diffInDays / 7)} weeks ago`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading your dashboard...</p>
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
            onClick={fetchDashboardData}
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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Welcome back, {user?.name}! 👋
              </h1>
              <p className="text-gray-600 mt-1">
                Ready to continue your {user?.targetLanguage} learning journey?
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-center">
                <div className="flex items-center text-orange-600">
                  <Flame className="w-5 h-5 mr-1" />
                  <span className="font-bold text-lg">{stats?.currentStreak || 0}</span>
                </div>
                <p className="text-xs text-gray-500">Day Streak</p>
              </div>
              <div className="text-center">
                <div className="flex items-center text-yellow-600">
                  <Star className="w-5 h-5 mr-1" />
                  <span className="font-bold text-lg">{stats?.totalPoints || 0}</span>
                </div>
                <p className="text-xs text-gray-500">Points</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">

            {/* Quick Actions */}
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {quickActions.map((action, index) => (
                  <Link
                    key={index}
                    to={action.link}
                    className="bg-white rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow border"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center mb-2">
                          <div className={`${action.color} text-white p-2 rounded-lg mr-3`}>
                            {action.icon}
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">{action.title}</h3>
                            <p className="text-sm text-gray-600">{action.description}</p>
                          </div>
                        </div>
                        {action.progress && (
                          <div className="mt-3">
                            <div className="flex justify-between text-sm mb-1">
                              <span className="text-gray-600">Progress</span>
                              <span className="text-gray-900">{action.progress}%</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-blue-600 h-2 rounded-full"
                                style={{ width: `${action.progress}%` }}
                              ></div>
                            </div>
                          </div>
                        )}
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Today's Lessons */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">Today's Lessons</h2>
                <Link to="/lessons" className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                  View All
                </Link>
              </div>
              <div className="bg-white rounded-lg shadow-sm border">
                {recentLessons.length > 0 ? (
                  recentLessons.map((lesson, index) => (
                    <div key={lesson.id} className={`p-4 ${index !== recentLessons.length - 1 ? 'border-b' : ''}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div className={`w-3 h-3 rounded-full mr-3 ${lesson.completed ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                          <div>
                            <h3 className={`font-medium ${lesson.completed ? 'text-gray-500 line-through' : 'text-gray-900'}`}>
                              {lesson.title}
                            </h3>
                            <div className="flex items-center text-sm text-gray-500 mt-1">
                              <span className="mr-3">{lesson.difficultyLevel}</span>
                              <Clock className="w-4 h-4 mr-1" />
                              <span>{lesson.estimatedDuration} min</span>
                            </div>
                          </div>
                        </div>
                        {!lesson.completed && (
                          <Link
                            to={`/lessons/${lesson.id}`}
                            className="btn btn-primary btn-sm"
                          >
                            Start
                          </Link>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-gray-500">
                    <BookOpen className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>No lessons available yet</p>
                    <Link to="/lessons" className="text-blue-600 hover:text-blue-700 text-sm">
                      Browse all lessons
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">

            {/* Weekly Goal */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900">Weekly Goal</h3>
                <Target className="w-5 h-5 text-blue-600" />
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-gray-900 mb-2">
                  {stats?.weeklyGoal.current || 0}/{stats?.weeklyGoal.target || 7}
                </div>
                <p className="text-gray-600 mb-4">Lessons this week</p>
                <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
                  <div
                    className="bg-blue-600 h-3 rounded-full"
                    style={{
                      width: `${stats ? (stats.weeklyGoal.current / stats.weeklyGoal.target) * 100 : 0}%`
                    }}
                  ></div>
                </div>
                <p className="text-sm text-gray-500">
                  {stats ? Math.max(0, stats.weeklyGoal.target - stats.weeklyGoal.current) : 7} more to reach your goal!
                </p>
              </div>
            </div>

            {/* Recent Achievements */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900">Recent Achievements</h3>
                <Award className="w-5 h-5 text-yellow-600" />
              </div>
              <div className="space-y-3">
                {achievements.length > 0 ? (
                  achievements.map((achievement) => (
                    <div key={achievement.id} className="flex items-center">
                      <span className="text-2xl mr-3">{getAchievementIcon(achievement.action)}</span>
                      <div>
                        <p className="font-medium text-gray-900">{achievement.title}</p>
                        <p className="text-sm text-gray-500">{formatTimeAgo(achievement.earnedAt)}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4">
                    <Award className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                    <p className="text-gray-500 text-sm">No achievements yet</p>
                    <p className="text-gray-400 text-xs">Complete lessons to earn rewards!</p>
                  </div>
                )}
              </div>
              <Link
                to="/analytics"
                className="block text-center text-blue-600 hover:text-blue-700 text-sm font-medium mt-4"
              >
                View All Achievements
              </Link>
            </div>

            {/* Learning Stats */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <h3 className="font-semibold text-gray-900 mb-4">Learning Stats</h3>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Lessons Completed</span>
                  <span className="font-semibold text-gray-900">{stats?.lessonsCompleted || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Current Level</span>
                  <span className="font-semibold text-gray-900">{user?.proficiencyLevel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Study Time</span>
                  <span className="font-semibold text-gray-900">{stats?.studyTime || '0h 0m'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Accuracy</span>
                  <span className="font-semibold text-gray-900">{stats?.accuracy || 0}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;