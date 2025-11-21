import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Get pronunciation exercises
router.get('/exercises', async (req: AuthenticatedRequest, res) => {
  try {
    const { category } = req.query;
    
    // For now, return fallback exercises since we don't have a exercises table
    // In a real implementation, you'd fetch from database
    const exercises = [
      {
        id: 1,
        text: "Hello, how are you today?",
        difficulty: 'Easy',
        category: 'Common Words',
        phonetic: "/həˈloʊ, haʊ ɑr ju təˈdeɪ/",
        tips: [
          "Focus on the 'h' sound at the beginning",
          "Make sure to pronounce the 'r' in 'are'",
          "End with a rising intonation for the question"
        ]
      },
      {
        id: 2,
        text: "The weather is beautiful today.",
        difficulty: 'Medium',
        category: 'Sentences',
        phonetic: "/ðə ˈwɛðər ɪz ˈbjutəfəl təˈdeɪ/",
        tips: [
          "Practice the 'th' sound in 'the' and 'weather'",
          "Stress 'weather' and 'beautiful'",
          "Connect words smoothly"
        ]
      },
      {
        id: 3,
        text: "I would like to schedule a meeting.",
        difficulty: 'Hard',
        category: 'Business',
        phonetic: "/aɪ wʊd laɪk tu ˈskɛdʒul ə ˈmitɪŋ/",
        tips: [
          "Practice the 'sch' sound in 'schedule'",
          "Use weak forms for 'to' and 'a'",
          "Maintain professional intonation"
        ]
      }
    ];

    // Filter by category if specified
    const filteredExercises = category && category !== 'All' 
      ? exercises.filter(ex => ex.category === category)
      : exercises;

    return res.json({
      success: true,
      data: filteredExercises,
      message: `Found ${filteredExercises.length} exercises`
    });
  } catch (error) {
    console.error('Get exercises error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to get exercises'
    });
  }
});

// Voice practice endpoints
router.get('/', (req, res) => {
  return res.json({ success: true, message: 'Voice practice endpoint' });
});

export default router;