"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.use(auth_1.authenticate);
router.get('/exercises', async (req, res) => {
    try {
        const { category } = req.query;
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
        const filteredExercises = category && category !== 'All'
            ? exercises.filter(ex => ex.category === category)
            : exercises;
        return res.json({
            success: true,
            data: filteredExercises,
            message: `Found ${filteredExercises.length} exercises`
        });
    }
    catch (error) {
        console.error('Get exercises error:', error);
        return res.status(500).json({
            success: false,
            error: 'Failed to get exercises'
        });
    }
});
router.get('/', (req, res) => {
    return res.json({ success: true, message: 'Voice practice endpoint' });
});
exports.default = router;
//# sourceMappingURL=voice.js.map