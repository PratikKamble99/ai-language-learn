import { useState, useEffect } from 'react';
import { getCurrentUser } from '../services/auth';
import type { User as UserType } from '../services/auth';
import {
  BookOpen,
  TrendingUp,
  Target,
  Clock,
  Award,
  Zap,
  Brain,
  Users,
  Calendar,
  BarChart3,
  PieChart,
  Activity,
  CheckCircle,
  AlertCircle,
  Star,
  Flame
} from 'lucide-react';
import { lessonFlowService } from '../services/lessonFlowService';

const LessonDashboard = () => {
  const [user, setUser] = useState<UserType | null>(null);
  
  useEffect(() => {
    setUser(getCurrentUser());
  }, []);
  
  // Dashboard data
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [dailyPlan, setDailyPlan] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      loadDashboardData();
    }
  }, [user?.id]);

  const loadDashboardData = async () => {
    if (!user?.id) return;

    try {
      setLoading(true);
      
      const [progress, recs, daily] = await Promise.all([
        lessonFlowService.getUserProgress(user.id.toString()),
        lessonFlowService.getPersonalizedRecommendations(user.id.toString()),
        lessonFlowService.getDailyRecommendations(user.id.toString())
      ]);

      setDashboardData(progress);
      setRecommendations(recs);
      setDailyPlan(daily);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStreakColor = (streak: number) => {
    if (streak >= 30) return 'text-purple-600';
    if (streak >= 14) return 'text-blue-600';
    if (streak >= 7) return 'text-green-600';
    if (streak >= 3) return 'text-yellow-600';
    return 'text-gray-600';
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 80) return 'bg-green-500';
    if (percentage >= 60) return 'bg-blue-500';
    if (percentage >= 40) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your learning dashboard...</p>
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
              <h1 className="text-2xl font-bold text-gray-900">Learning Dashboard</h1>
              <p className="text-gray-600">Track your progress and discover new lessons</p>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-2 rounded-lg">
                <div className="flex items-center">
                  <Flame className={`w-5 h-5 mr-2 ${getStreakColor(dashboardData?.currentStreak || 0)}`} />
                  <span className="font-semibold">{dashboardData?.currentStreak || 0} day streak</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="bg-blue-100 p-3 rounded-lg">
                <BookOpen className="w-6 h-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Lessons Completed</p>
                <p className="text-2xl font-bold text-gray-900">
                  {dashboardData?.completedLessons || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="bg-green-100 p-3 rounded-lg">
                <TrendingUp className="w-6 h-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Average Score</p>
                <p className="text-2xl font-bold text-gray-900">
                  {Math.round(dashboardData?.averageScore || 0)}%
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="bg-purple-100 p-3 rounded-lg">
                <Clock className="w-6 h-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Time Spent</p>
                <p className="text-2xl font-bold text-gray-900">
                  {Math.round((dashboardData?.timeSpent || 0) / 3600)}h
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center">
              <div className="bg-yellow-100 p-3 rounded-lg">
                <Target className="w-6 h-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm text-gray-600">Current Streak</p>
                <p className="text-2xl font-bold text-gray-900">
                  {dashboardData?.currentStreak || 0} days
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Today's Plan */}
            {dailyPlan && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-gray-900">Today's Learning Plan</h2>
                  <span className="text-sm text-gray-500">
                    ~{dailyPlan.estimatedTime} minutes
                  </span>
                </div>

                <div className="space-y-4">
                  {/* Review Lessons */}
                  {dailyPlan.reviewLessons?.length > 0 && (
                    <div>
                      <h3 className="font-medium text-gray-900 mb-3 flex items-center">
                        <BarChart3 className="w-4 h-4 mr-2 text-orange-500" />
                        Review ({dailyPlan.reviewLessons.length})
                      </h3>
                      <div className="space-y-2">
                        {dailyPlan.reviewLessons.map((lesson: any, index: number) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                            <div>
                              <p className="font-medium text-gray-900">{lesson.title}</p>
                              <p className="text-sm text-gray-600">{lesson.category} • {lesson.difficultyLevel}</p>
                            </div>
                            <button className="btn btn-sm btn-outline">
                              Review
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* New Lessons */}
                  {dailyPlan.newLessons?.length > 0 && (
                    <div>
                      <h3 className="font-medium text-gray-900 mb-3 flex items-center">
                        <Zap className="w-4 h-4 mr-2 text-blue-500" />
                        New Lessons ({dailyPlan.newLessons.length})
                      </h3>
                      <div className="space-y-2">
                        {dailyPlan.newLessons.map((lesson: any, index: number) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                            <div>
                              <p className="font-medium text-gray-900">{lesson.title}</p>
                              <p className="text-sm text-gray-600">{lesson.category} • {lesson.difficulty}</p>
                            </div>
                            <button className="btn btn-sm btn-primary">
                              Start
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Progress by Category */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Progress by Category</h2>
              
              <div className="space-y-4">
                {dashboardData?.progressByCategory && Object.entries(dashboardData.progressByCategory).map(([category, progress]: [string, any]) => (
                  <div key={category}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-gray-900 capitalize">{category}</span>
                      <span className="text-sm text-gray-600">{Math.round(progress)}%</span>
                    </div>
                    <div className="bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full transition-all duration-300 ${getProgressColor(progress)}`}
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Weak Areas Focus */}
            {dashboardData?.weakAreas?.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-6">Areas for Improvement</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {dashboardData.weakAreas.map((area: string, index: number) => (
                    <div key={index} className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <div className="flex items-center mb-2">
                        <AlertCircle className="w-5 h-5 text-red-600 mr-2" />
                        <span className="font-medium text-red-800 capitalize">{area}</span>
                      </div>
                      <p className="text-sm text-red-700 mb-3">
                        Focus on this area to improve your overall performance
                      </p>
                      <button className="btn btn-sm bg-red-600 text-white hover:bg-red-700">
                        Practice {area}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="font-bold text-gray-900 mb-4">Quick Actions</h3>
              
              <div className="space-y-3">
                <button className="w-full btn btn-primary">
                  <Brain className="w-4 h-4 mr-2" />
                  Generate AI Lesson
                </button>
                
                <button className="w-full btn btn-outline">
                  <Users className="w-4 h-4 mr-2" />
                  Browse Learning Paths
                </button>
                
                <button className="w-full btn btn-outline">
                  <Activity className="w-4 h-4 mr-2" />
                  Practice Exercises
                </button>
              </div>
            </div>

            {/* Recommendations */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="font-bold text-gray-900 mb-4">Recommended for You</h3>
              
              <div className="space-y-3">
                {recommendations.slice(0, 3).map((rec, index) => (
                  <div key={index} className="p-3 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        rec.priority === 'high' ? 'bg-red-100 text-red-800' :
                        rec.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {rec.priority}
                      </span>
                      <span className="text-xs text-gray-500">
                        {Math.round(rec.confidence * 100)}% match
                      </span>
                    </div>
                    <p className="font-medium text-gray-900 text-sm mb-1">{rec.title}</p>
                    <p className="text-xs text-gray-600 mb-2">{rec.reason}</p>
                    <button className="w-full btn btn-sm btn-outline">
                      Start Lesson
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Achievements */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="font-bold text-gray-900 mb-4">Recent Achievements</h3>
              
              <div className="space-y-3">
                <div className="flex items-center p-3 bg-yellow-50 rounded-lg">
                  <Award className="w-8 h-8 text-yellow-600 mr-3" />
                  <div>
                    <p className="font-medium text-gray-900 text-sm">First Lesson!</p>
                    <p className="text-xs text-gray-600">Completed your first lesson</p>
                  </div>
                </div>
                
                <div className="flex items-center p-3 bg-blue-50 rounded-lg">
                  <Star className="w-8 h-8 text-blue-600 mr-3" />
                  <div>
                    <p className="font-medium text-gray-900 text-sm">Perfect Score</p>
                    <p className="text-xs text-gray-600">Scored 100% on a lesson</p>
                  </div>
                </div>
                
                <div className="flex items-center p-3 bg-green-50 rounded-lg">
                  <Flame className="w-8 h-8 text-green-600 mr-3" />
                  <div>
                    <p className="font-medium text-gray-900 text-sm">3 Day Streak</p>
                    <p className="text-xs text-gray-600">Learning consistently</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Learning Stats */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="font-bold text-gray-900 mb-4">This Week</h3>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Lessons Completed</span>
                  <span className="font-medium text-gray-900">5</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Time Spent</span>
                  <span className="font-medium text-gray-900">2h 30m</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Average Score</span>
                  <span className="font-medium text-gray-900">87%</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Streak</span>
                  <span className="font-medium text-gray-900">
                    {dashboardData?.currentStreak || 0} days
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LessonDashboard;