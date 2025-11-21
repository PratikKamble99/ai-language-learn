import { useState, useEffect } from 'react';
import {
  Play,
  SkipForward,
  SkipBack,
  CheckCircle,
  XCircle,
  Lightbulb,
  RotateCcw,
  Award,
  Clock,
  Target,
  TrendingUp
} from 'lucide-react';
import { LessonContent, LessonProgress } from '../types/lessons';

interface LessonPlayerProps {
  content: LessonContent | null;
  progress: LessonProgress | null;
  onProgressUpdate: (progress: Partial<LessonProgress>) => void;
  onComplete: (score: number) => void;
}

const LessonPlayer = ({ content, progress, onProgressUpdate, onComplete }: LessonPlayerProps) => {
  // Lesson state
  const [currentSection, setCurrentSection] = useState(0);
  const [currentExercise, setCurrentExercise] = useState(0);
  const [phase, setPhase] = useState<'intro' | 'content' | 'exercises' | 'summary'>('intro');

  // Progress state
  const [score, setScore] = useState(progress?.score || 0);
  const [totalPoints, setTotalPoints] = useState(0);
  const [completedExercises, setCompletedExercises] = useState<string[]>([]);
  const [exerciseResults, setExerciseResults] = useState<any[]>([]);
  const [startTime] = useState(Date.now());

  // UI state
  const [selectedAnswer, setSelectedAnswer] = useState<string | string[]>('');
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);

  useEffect(() => {
    if (content && content.exercises) {
      const total = content.exercises.reduce((sum: number, ex: any) => sum + (ex.points || 10), 0);
      setTotalPoints(total);
    }
  }, [content]);

  // Initialize from existing progress
  useEffect(() => {
    if (progress) {
      setScore(progress.score || 0);
      if (progress.completionPercentage > 0) {
        // If there's existing progress, start from exercises
        setPhase('exercises');
      }
    }
  }, [progress]);

  const handleAnswerSubmit = () => {
    if (!content || !selectedAnswer) return;

    const exercise = content.exercises[currentExercise];
    const correct = Array.isArray(exercise.correctAnswer)
      ? JSON.stringify(selectedAnswer) === JSON.stringify(exercise.correctAnswer)
      : selectedAnswer === exercise.correctAnswer;

    setIsCorrect(correct);
    setShowFeedback(true);

    const result = {
      exerciseId: exercise.id || `exercise_${currentExercise}`,
      isCorrect: correct,
      userAnswer: selectedAnswer,
      timeSpent: Math.floor((Date.now() - startTime) / 1000),
      hintsUsed,
      attempts: 1
    };

    const newExerciseResults = [...exerciseResults, result];
    setExerciseResults(newExerciseResults);

    let newScore = score;
    if (correct) {
      newScore = score + (exercise.points || 10);
      setScore(newScore);
      setCompletedExercises(prev => [...prev, exercise.id || `exercise_${currentExercise}`]);
    }

    // Update progress
    const completionPercentage = Math.round(((currentExercise + 1) / content.exercises.length) * 100);
    onProgressUpdate({
      completionPercentage,
      score: newScore,
      timeSpent: Math.floor((Date.now() - startTime) / 1000),
      exerciseResults: newExerciseResults
    });
  };

  const nextExercise = () => {
    if (!content) return;

    setShowFeedback(false);
    setSelectedAnswer('');
    setShowHint(false);
    setHintsUsed(0);

    if (currentExercise < content.exercises.length - 1) {
      setCurrentExercise(prev => prev + 1);
    } else {
      setPhase('summary');
    }
  };

  const nextSection = () => {
    if (!content) return;

    if (content.sections && currentSection < content.sections.length - 1) {
      setCurrentSection(prev => prev + 1);
    } else {
      setPhase('exercises');
    }
  };

  const completeLesson = async () => {
    const finalScore = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;

    // Update progress to 100%
    onProgressUpdate({
      completionPercentage: 100,
      score: finalScore,
      timeSpent: Math.floor((Date.now() - startTime) / 1000),
      exerciseResults
    });

    onComplete(finalScore);
  };

  const getScoreColor = (percentage: number) => {
    if (percentage >= 90) return 'text-green-600';
    if (percentage >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreMessage = (percentage: number) => {
    if (percentage >= 90) return 'Excellent work! 🎉';
    if (percentage >= 70) return 'Good job! 👍';
    if (percentage >= 50) return 'Keep practicing! 💪';
    return 'Let\'s review and try again! 📚';
  };

  if (!content) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600">No lesson content available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold text-gray-900">Lesson Progress</h1>
              <p className="text-sm text-gray-600">
                {phase === 'intro' && 'Introduction'}
                {phase === 'content' && `Section ${currentSection + 1} of ${content.sections?.length || 1}`}
                {phase === 'exercises' && `Exercise ${currentExercise + 1} of ${content.exercises?.length || 0}`}
                {phase === 'summary' && 'Lesson Complete'}
              </p>
            </div>

            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-600">
                Score: <span className={getScoreColor((score / totalPoints) * 100)}>
                  {score}/{totalPoints}
                </span>
              </div>
              <div className="text-sm text-gray-600">
                <Clock className="w-4 h-4 inline mr-1" />
                {Math.floor((Date.now() - startTime) / 60000)}min
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4">
            <div className="bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{
                  width: `${phase === 'intro' ? 10 :
                      phase === 'content' ? 10 + (currentSection / (content.sections?.length || 1)) * 40 :
                        phase === 'exercises' ? 50 + (currentExercise / (content.exercises?.length || 1)) * 40 :
                          100
                    }%`
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Introduction Phase */}
        {phase === 'intro' && (
          <div className="bg-white rounded-lg shadow-sm p-8">
            <div className="text-center mb-8">
              <Target className="w-12 h-12 text-blue-600 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Welcome to Your Lesson!</h2>
              <p className="text-gray-600 text-lg">{content.introduction || 'Let\'s start learning!'}</p>
            </div>

            {content.objectives && content.objectives.length > 0 && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Learning Objectives</h3>
                <ul className="space-y-2">
                  {content.objectives.map((objective, index) => (
                    <li key={index} className="flex items-center text-gray-700">
                      <CheckCircle className="w-5 h-5 text-green-500 mr-3 flex-shrink-0" />
                      {objective}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="text-center">
              <button
                onClick={() => {
                  // Skip to exercises if no content sections
                  if (!content.sections || content.sections.length === 0) {
                    setPhase('exercises');
                  } else {
                    setPhase('content');
                  }
                }}
                className="btn btn-primary btn-lg"
              >
                <Play className="w-5 h-5 mr-2" />
                Start Learning
              </button>
            </div>
          </div>
        )}

        {/* Content Phase */}
        {phase === 'content' && (
          <div className="bg-white rounded-lg shadow-sm p-8">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                {content.sections?.[currentSection]?.title || `Section ${currentSection + 1}`}
              </h2>
              <div className="prose max-w-none">
                <p className="text-gray-700 leading-relaxed">
                  {content.sections?.[currentSection]?.content || 'Content coming soon...'}
                </p>
              </div>
            </div>

            <div className="flex justify-between">
              <button
                onClick={() => currentSection > 0 ? setCurrentSection(prev => prev - 1) : setPhase('intro')}
                className="btn btn-outline"
              >
                <SkipBack className="w-4 h-4 mr-2" />
                Previous
              </button>

              <button
                onClick={nextSection}
                className="btn btn-primary"
              >
                Next
                <SkipForward className="w-4 h-4 ml-2" />
              </button>
            </div>
          </div>
        )}

        {/* No Exercises Fallback */}
        {phase === 'exercises' && (!content.exercises || content.exercises.length === 0) && (
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <Target className="w-12 h-12 text-blue-600 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-4">Lesson Content Complete!</h2>
            <p className="text-gray-600 mb-6">This lesson doesn't have interactive exercises, but you've completed the content.</p>
            <button
              onClick={() => setPhase('summary')}
              className="btn btn-primary"
            >
              Finish Lesson
            </button>
          </div>
        )}

        {/* Exercises Phase */}
        {phase === 'exercises' && content.exercises && content.exercises.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm p-8">
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">
                  Exercise {currentExercise + 1}
                </h2>
                <span className="text-sm text-gray-500">
                  {content.exercises?.[currentExercise]?.points || 10} points
                </span>
              </div>

              <p className="text-gray-700 text-lg mb-6">
                {content.exercises?.[currentExercise]?.question || 'Question not available'}
              </p>

              {/* Multiple Choice */}
              {content.exercises?.[currentExercise]?.type === 'multiple_choice' && (
                <div className="space-y-3 mb-6">
                  {content.exercises[currentExercise]?.options?.map((option, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedAnswer(option)}
                      className={`w-full text-left p-4 border rounded-lg transition-colors ${selectedAnswer === option
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                        }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}

              {/* Feedback */}
              {showFeedback && (
                <div className={`p-4 rounded-lg mb-6 ${isCorrect ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                  }`}>
                  <div className="flex items-center mb-2">
                    {isCorrect ? (
                      <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-600 mr-2" />
                    )}
                    <span className={`font-medium ${isCorrect ? 'text-green-800' : 'text-red-800'}`}>
                      {isCorrect ? 'Correct!' : 'Incorrect'}
                    </span>
                  </div>
                  <p className={`text-sm ${isCorrect ? 'text-green-700' : 'text-red-700'}`}>
                    {content.exercises?.[currentExercise]?.explanation || 'No explanation available'}
                  </p>
                </div>
              )}

              {/* Hint */}
              {showHint && content.exercises?.[currentExercise]?.hints && (
                <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-6">
                  <div className="flex items-center mb-2">
                    <Lightbulb className="w-5 h-5 text-yellow-600 mr-2" />
                    <span className="font-medium text-yellow-800">Hint</span>
                  </div>
                  <p className="text-sm text-yellow-700">
                    {content.exercises[currentExercise]?.hints?.[0]}
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-between">
              <div className="flex space-x-2">
                {!showFeedback && content.exercises?.[currentExercise]?.hints && (
                  <button
                    onClick={() => {
                      setShowHint(true);
                      setHintsUsed(prev => prev + 1);
                    }}
                    className="btn btn-outline btn-sm"
                    disabled={showHint}
                  >
                    <Lightbulb className="w-4 h-4 mr-2" />
                    Hint
                  </button>
                )}
              </div>

              <div className="flex space-x-2">
                {!showFeedback ? (
                  <button
                    onClick={handleAnswerSubmit}
                    disabled={!selectedAnswer}
                    className="btn btn-primary disabled:opacity-50"
                  >
                    Submit Answer
                  </button>
                ) : (
                  <button
                    onClick={nextExercise}
                    className="btn btn-primary"
                  >
                    {currentExercise < (content.exercises?.length || 1) - 1 ? 'Next Exercise' : 'Finish Lesson'}
                    <SkipForward className="w-4 h-4 ml-2" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Summary Phase */}
        {phase === 'summary' && (
          <div className="bg-white rounded-lg shadow-sm p-8">
            <div className="text-center mb-8">
              <Award className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Lesson Complete!</h2>
              <p className="text-gray-600">{getScoreMessage((score / totalPoints) * 100)}</p>
            </div>

            {/* Score Summary */}
            <div className="bg-gray-50 rounded-lg p-6 mb-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className={`text-3xl font-bold ${getScoreColor((score / totalPoints) * 100)}`}>
                    {Math.round((score / totalPoints) * 100)}%
                  </div>
                  <div className="text-sm text-gray-600">Final Score</div>
                </div>

                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">
                    {completedExercises.length}/{content.exercises?.length || 0}
                  </div>
                  <div className="text-sm text-gray-600">Exercises Completed</div>
                </div>

                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600">
                    {Math.floor((Date.now() - startTime) / 60000)}min
                  </div>
                  <div className="text-sm text-gray-600">Time Spent</div>
                </div>
              </div>
            </div>

            {/* Summary Content */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Lesson Summary</h3>
              <p className="text-gray-700 mb-6">{content.summary || 'Great job completing this lesson!'}</p>

              {content.nextSteps && content.nextSteps.length > 0 && (
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Next Steps</h4>
                  <ul className="space-y-1">
                    {content.nextSteps.map((step, index) => (
                      <li key={index} className="flex items-center text-gray-700">
                        <TrendingUp className="w-4 h-4 text-blue-500 mr-2 flex-shrink-0" />
                        {step}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex justify-center space-x-4">
              <button
                onClick={() => {
                  setPhase('exercises');
                  setCurrentExercise(0);
                  setScore(0);
                  setCompletedExercises([]);
                  setExerciseResults([]);
                }}
                className="btn btn-outline"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Retry Exercises
              </button>

              <button
                onClick={completeLesson}
                className="btn btn-primary"
              >
                Complete Lesson
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LessonPlayer;