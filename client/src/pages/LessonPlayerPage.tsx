import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getCurrentUser } from '../services/auth';
import type { User as UserType } from '../services/auth';
import { useAbortController } from '../hooks/useAbortController';
import { 
  ArrowLeft, 
  Clock, 
  CheckCircle, 
  XCircle,
  Lightbulb,
  Volume2,
  RotateCcw,
  ChevronRight,
  Trophy,
  Star
} from 'lucide-react';
import { lessonFlowService } from '../services/lessonFlowService';
import { LessonContent, LessonProgress } from '../types/lessons';
import LessonPlayer from '../components/LessonPlayer';

const LessonPlayerPage = () => {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  const [user, setUser] = useState<UserType | null>(null);
  const { createController } = useAbortController();

  useEffect(() => {
    setUser(getCurrentUser());
  }, []);
  
  const [lessonContent, setLessonContent] = useState<LessonContent | null>(null);
  const [progress, setProgress] = useState<LessonProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (lessonId && user) {
      loadLessonData();
    }
  }, [lessonId, user]);

  const loadLessonData = async () => {
    if (!lessonId || !user) return;

    setLoading(true);
    setError(null);

    try {
      const [contentData, progressData] = await Promise.all([
        lessonFlowService.getLessonContent(lessonId),
        lessonFlowService.getLessonProgress(lessonId, user.id.toString())
      ]);

      if (!contentData) {
        setError('Lesson not found');
        return;
      }

      setLessonContent(contentData);
      setProgress(progressData);
    } catch (err) {
      console.error('Failed to load lesson:', err);
      setError('Failed to load lesson. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleProgressUpdate = async (newProgress: Partial<LessonProgress>) => {
    if (!lessonId || !user) return;

    try {
      const success = await lessonFlowService.updateLessonProgress({
        lessonId,
        userId: user.id.toString(),
        ...newProgress
      });

      if (success) {
        // Reload progress data
        const updatedProgress = await lessonFlowService.getLessonProgress(lessonId, user.id.toString());
        setProgress(updatedProgress);
      }
    } catch (err) {
      console.error('Failed to update progress:', err);
    }
  };

  const handleLessonComplete = async (finalScore: number) => {
    if (!lessonId || !user) return;

    try {
      const result = await lessonFlowService.completeLesson(lessonId, user.id.toString(), finalScore);
      
      if (result.success) {
        // Show completion modal or navigate to results
        navigate('/lessons', { 
          state: { 
            completed: true, 
            score: finalScore,
            achievements: result.achievements,
            recommendations: result.nextRecommendations
          }
        });
      }
    } catch (err) {
      console.error('Failed to complete lesson:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading lesson...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Oops! Something went wrong</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <div className="space-x-4">
            <button
              onClick={() => navigate('/lessons')}
              className="btn btn-outline"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Lessons
            </button>
            <button
              onClick={loadLessonData}
              className="btn btn-primary"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!lessonContent) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Lesson content not available</p>
          <button
            onClick={() => navigate('/lessons')}
            className="btn btn-primary mt-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Lessons
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <button
                onClick={() => navigate('/lessons')}
                className="mr-4 p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-gray-600" />
              </button>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">
                  {lessonContent.metadata?.title || `Lesson ${lessonId}`}
                </h1>
                <div className="flex items-center text-sm text-gray-500 mt-1">
                  <Clock className="w-4 h-4 mr-1" />
                  <span>{lessonContent.metadata?.estimatedDuration || 15} minutes</span>
                  {progress && (
                    <>
                      <span className="mx-2">•</span>
                      <span>{progress.completionPercentage || 0}% complete</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            
            {progress && progress.completionPercentage > 0 && (
              <div className="flex items-center">
                <div className="w-32 bg-gray-200 rounded-full h-2 mr-3">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${progress.completionPercentage}%` }}
                  ></div>
                </div>
                <span className="text-sm font-medium text-gray-700">
                  {progress.completionPercentage}%
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Lesson Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <LessonPlayer
          content={lessonContent}
          progress={progress}
          onProgressUpdate={handleProgressUpdate}
          onComplete={handleLessonComplete}
        />
      </div>
    </div>
  );
};

export default LessonPlayerPage;