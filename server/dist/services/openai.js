"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.openaiService = exports.OpenAIService = void 0;
const openai_1 = __importDefault(require("openai"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const openai = new openai_1.default({
    apiKey: process.env.OPENAI_API_KEY,
});
class OpenAIService {
    constructor() {
        this.uploadsDir = path_1.default.join(process.cwd(), 'uploads', 'audio');
        this.ensureUploadsDirectory();
    }
    ensureUploadsDirectory() {
        if (!fs_1.default.existsSync(this.uploadsDir)) {
            fs_1.default.mkdirSync(this.uploadsDir, { recursive: true });
        }
    }
    async generateConversationResponse(userMessage, context, generateAudio = false, voiceSettings) {
        try {
            const corrections = await this.checkGrammar(userMessage);
            const conversationPrompt = this.buildConversationPrompt(userMessage, context);
            const completion = await openai.chat.completions.create({
                model: "gpt-3.5-turbo",
                messages: [
                    {
                        role: "system",
                        content: `You are ${context.partnerName}, ${context.partnerPersonality}. 
            You are having a conversation with an English learner at ${context.userProficiencyLevel} level.
            Keep responses natural, encouraging, and appropriate for their level.
            Respond in 1-2 sentences maximum to maintain natural conversation flow.`
                    },
                    ...context.conversationHistory.slice(-6),
                    {
                        role: "user",
                        content: userMessage
                    }
                ],
                max_tokens: 150,
                temperature: 0.7,
            });
            const response = completion.choices[0]?.message?.content || "I understand. Please continue.";
            const suggestions = await this.generateSuggestions(userMessage, context.userProficiencyLevel);
            let audioUrl;
            if (generateAudio && response) {
                try {
                    audioUrl = await this.generateSpeech(response, voiceSettings);
                }
                catch (audioError) {
                    console.error('Audio generation error:', audioError);
                }
            }
            return {
                response,
                corrections,
                suggestions,
                audioUrl
            };
        }
        catch (error) {
            console.error('OpenAI API error:', error);
            return {
                response: "I'm sorry, I'm having trouble responding right now. Could you try again?",
                corrections: [],
                suggestions: []
            };
        }
    }
    async generateSpeech(text, voiceSettings) {
        try {
            const settings = voiceSettings || {
                voice: 'nova',
                speed: 1.0,
                model: 'tts-1'
            };
            const mp3 = await openai.audio.speech.create({
                model: settings.model,
                voice: settings.voice,
                input: text,
                speed: settings.speed,
            });
            const filename = `speech_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.mp3`;
            const filepath = path_1.default.join(this.uploadsDir, filename);
            const buffer = Buffer.from(await mp3.arrayBuffer());
            fs_1.default.writeFileSync(filepath, buffer);
            return `/api/audio/${filename}`;
        }
        catch (error) {
            console.error('Speech generation error:', error);
            throw new Error('Failed to generate speech');
        }
    }
    async transcribeAudio(audioFile, filename) {
        try {
            const tempPath = path_1.default.join(this.uploadsDir, `temp_${filename}`);
            if (Buffer.isBuffer(audioFile)) {
                fs_1.default.writeFileSync(tempPath, audioFile);
            }
            else {
                const writeStream = fs_1.default.createWriteStream(tempPath);
                audioFile.pipe(writeStream);
                await new Promise((resolve, reject) => {
                    writeStream.on('finish', () => resolve());
                    writeStream.on('error', reject);
                });
            }
            const transcription = await openai.audio.transcriptions.create({
                file: fs_1.default.createReadStream(tempPath),
                model: 'whisper-1',
                language: 'en',
                response_format: 'verbose_json',
                temperature: 0.2,
            });
            fs_1.default.unlinkSync(tempPath);
            const corrections = await this.checkGrammar(transcription.text);
            return {
                text: transcription.text,
                confidence: this.calculateConfidence(transcription),
                corrections
            };
        }
        catch (error) {
            console.error('Audio transcription error:', error);
            throw new Error('Failed to transcribe audio');
        }
    }
    calculateConfidence(transcription) {
        if (transcription.segments && transcription.segments.length > 0) {
            const avgConfidence = transcription.segments.reduce((sum, segment) => {
                return sum + (segment.avg_logprob || -1);
            }, 0) / transcription.segments.length;
            return Math.max(0, Math.min(100, (avgConfidence + 1) * 100));
        }
        const textLength = transcription.text?.length || 0;
        if (textLength > 50)
            return 85;
        if (textLength > 20)
            return 75;
        if (textLength > 5)
            return 65;
        return 50;
    }
    async generateConversationAudio(userAudioFile, filename, context, voiceSettings) {
        try {
            const transcription = await this.transcribeAudio(userAudioFile, filename);
            const aiResponse = await this.generateConversationResponse(transcription.text, context, true, voiceSettings);
            return {
                transcription,
                aiResponse
            };
        }
        catch (error) {
            console.error('Audio conversation error:', error);
            throw new Error('Failed to process audio conversation');
        }
    }
    getVoiceOptions() {
        return {
            'emma_friendly': {
                voice: 'nova',
                speed: 1.0,
                model: 'tts-1-hd'
            },
            'alex_casual': {
                voice: 'onyx',
                speed: 1.1,
                model: 'tts-1-hd'
            },
            'sarah_professional': {
                voice: 'shimmer',
                speed: 0.9,
                model: 'tts-1-hd'
            },
            'mike_energetic': {
                voice: 'echo',
                speed: 1.2,
                model: 'tts-1'
            },
            'lisa_calm': {
                voice: 'alloy',
                speed: 0.8,
                model: 'tts-1-hd'
            },
            'david_warm': {
                voice: 'fable',
                speed: 1.0,
                model: 'tts-1-hd'
            }
        };
    }
    async checkGrammar(text) {
        try {
            const completion = await openai.chat.completions.create({
                model: "gpt-3.5-turbo",
                messages: [
                    {
                        role: "system",
                        content: `You are a grammar checker for English learners. 
            Analyze the text and identify grammar mistakes.
            Return ONLY a JSON array of corrections in this format:
            [{"original": "mistake", "corrected": "correction", "explanation": "brief explanation"}]
            If no mistakes, return empty array [].`
                    },
                    {
                        role: "user",
                        content: text
                    }
                ],
                max_tokens: 200,
                temperature: 0.1,
            });
            const result = completion.choices[0]?.message?.content;
            if (result) {
                try {
                    return JSON.parse(result);
                }
                catch {
                    return [];
                }
            }
            return [];
        }
        catch (error) {
            console.error('Grammar check error:', error);
            return [];
        }
    }
    async generateSuggestions(text, level) {
        try {
            const completion = await openai.chat.completions.create({
                model: "gpt-3.5-turbo",
                messages: [
                    {
                        role: "system",
                        content: `Generate 2-3 brief learning suggestions for a ${level} English learner based on their message.
            Focus on vocabulary, grammar, or conversation skills.
            Return as JSON array of strings: ["suggestion1", "suggestion2"]`
                    },
                    {
                        role: "user",
                        content: text
                    }
                ],
                max_tokens: 100,
                temperature: 0.7,
            });
            const result = completion.choices[0]?.message?.content;
            if (result) {
                try {
                    return JSON.parse(result);
                }
                catch {
                    return ["Great job practicing!", "Keep up the conversation!"];
                }
            }
            return ["Great job practicing!", "Keep up the conversation!"];
        }
        catch (error) {
            console.error('Suggestions error:', error);
            return ["Great job practicing!", "Keep up the conversation!"];
        }
    }
    buildConversationPrompt(userMessage, context) {
        return `User said: "${userMessage}". Respond naturally as ${context.partnerName}.`;
    }
    async generateLesson(topic, level, language) {
        try {
            const completion = await openai.chat.completions.create({
                model: "gpt-4",
                messages: [
                    {
                        role: "system",
                        content: `Create a comprehensive ${language} lesson for ${level} learners about "${topic}".
            Return a JSON object with this structure:
            {
              "title": "lesson title",
              "description": "brief description",
              "vocabulary": [
                {
                  "word": "word",
                  "translation": "meaning",
                  "pronunciation": "IPA notation",
                  "example": "example sentence"
                }
              ],
              "examples": ["example sentence 1", "example sentence 2"],
              "exercises": [
                {
                  "type": "multiple_choice",
                  "question": "question text",
                  "options": ["option1", "option2", "option3", "option4"],
                  "correctAnswer": "correct option",
                  "explanation": "why this is correct"
                }
              ]
            }
            Include 5-8 vocabulary items, 3-5 examples, and 3-5 exercises.`
                    },
                    {
                        role: "user",
                        content: `Create a ${level} ${language} lesson about: ${topic}`
                    }
                ],
                max_tokens: 1500,
                temperature: 0.7,
            });
            const result = completion.choices[0]?.message?.content;
            if (result) {
                try {
                    return JSON.parse(result);
                }
                catch (parseError) {
                    console.error('Failed to parse lesson JSON:', parseError);
                    return this.getFallbackLesson(topic, level);
                }
            }
            return this.getFallbackLesson(topic, level);
        }
        catch (error) {
            console.error('Lesson generation error:', error);
            return this.getFallbackLesson(topic, level);
        }
    }
    async generateAdvancedLesson(request) {
        try {
            const systemPrompt = `You are an expert language learning curriculum designer. Create a comprehensive, engaging lesson that adapts to the learner's profile.

      LEARNER PROFILE:
      - Current Level: ${request.userLevel}
      - Difficulty Target: ${request.difficulty}
      - Category Focus: ${request.category}
      - Interests: ${request.userInterests.join(', ')}
      - Weak Areas: ${request.weakAreas.join(', ')}
      - Learning Style: ${request.preferredStyle}
      - Duration: ${request.duration} minutes

      Create a lesson that:
      1. Addresses their weak areas while building on strengths
      2. Incorporates their interests for engagement
      3. Matches their learning style (visual/auditory/kinesthetic/mixed)
      4. Fits the specified duration
      5. Provides appropriate challenge level

      Return a detailed JSON object with this structure:
      {
        "metadata": {
          "title": "engaging lesson title",
          "description": "compelling description",
          "category": "${request.category}",
          "difficulty": "${request.difficulty}",
          "estimatedDuration": ${request.duration},
          "tags": ["relevant", "tags"],
          "objectives": ["learning objective 1", "learning objective 2"]
        },
        "content": {
          "introduction": "engaging introduction that connects to user interests",
          "sections": [
            {
              "title": "section title",
              "type": "explanation|example|practice",
              "content": "section content",
              "interactiveElements": ["highlight key terms", "provide tooltips"]
            }
          ],
          "vocabulary": [
            {
              "word": "word",
              "translation": "meaning",
              "pronunciation": "IPA notation",
              "example": "contextual example",
              "difficulty": "beginner|intermediate|advanced"
            }
          ],
          "exercises": [
            {
              "type": "multiple_choice|fill_blank|drag_drop|speaking|listening",
              "question": "question text",
              "options": ["option1", "option2", "option3", "option4"],
              "correctAnswer": "correct answer",
              "explanation": "detailed explanation",
              "hints": ["helpful hint"],
              "points": 10,
              "focusArea": "grammar|vocabulary|pronunciation|comprehension"
            }
          ],
          "summary": "lesson summary and key takeaways",
          "nextSteps": ["suggestion for next learning step"]
        },
        "adaptations": {
          "weakAreaFocus": "how this lesson addresses weak areas",
          "interestIntegration": "how user interests are incorporated",
          "styleAdaptation": "how learning style is accommodated"
        }
      }`;
            const completion = await openai.chat.completions.create({
                model: "gpt-4",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: `Create a ${request.duration}-minute ${request.category} lesson about "${request.topic}" for a ${request.difficulty} level learner.` }
                ],
                max_tokens: 2500,
                temperature: 0.8,
            });
            const result = completion.choices[0]?.message?.content;
            if (result) {
                try {
                    return JSON.parse(result);
                }
                catch (parseError) {
                    console.error('Failed to parse advanced lesson JSON:', parseError);
                    return this.getFallbackAdvancedLesson(request);
                }
            }
            return this.getFallbackAdvancedLesson(request);
        }
        catch (error) {
            console.error('Advanced lesson generation error:', error);
            return this.getFallbackAdvancedLesson(request);
        }
    }
    async generatePersonalizedRecommendations(userProfile) {
        try {
            const systemPrompt = `You are an AI learning advisor. Analyze the user's profile and generate personalized lesson recommendations.

      USER PROFILE:
      - Proficiency: ${userProfile.proficiencyLevel}
      - Completed Lessons: ${userProfile.completedLessons.length}
      - Weak Areas: ${userProfile.weakAreas.join(', ')}
      - Strong Areas: ${userProfile.strongAreas.join(', ')}
      - Interests: ${userProfile.interests.join(', ')}
      - Goals: ${userProfile.learningGoals.join(', ')}

      Generate 5-8 lesson recommendations with priority levels. Return JSON array:
      [
        {
          "lessonId": "generated_lesson_id",
          "title": "lesson title",
          "category": "grammar|vocabulary|conversation|pronunciation|listening|reading|writing",
          "difficulty": "beginner|intermediate|advanced",
          "priority": "high|medium|low",
          "reason": "why this lesson is recommended",
          "confidence": 0.85,
          "estimatedDuration": 15,
          "focusAreas": ["area1", "area2"],
          "adaptations": ["adaptation1", "adaptation2"]
        }
      ]`;
            const completion = await openai.chat.completions.create({
                model: "gpt-4",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: `Generate personalized recommendations for this user profile.` }
                ],
                max_tokens: 1500,
                temperature: 0.7,
            });
            const result = completion.choices[0]?.message?.content;
            if (result) {
                try {
                    return JSON.parse(result);
                }
                catch (parseError) {
                    console.error('Failed to parse recommendations JSON:', parseError);
                    return this.getFallbackRecommendations();
                }
            }
            return this.getFallbackRecommendations();
        }
        catch (error) {
            console.error('Recommendations generation error:', error);
            return this.getFallbackRecommendations();
        }
    }
    async adaptLessonDifficulty(lessonContent, adjustment, userPerformance) {
        try {
            const systemPrompt = `You are an adaptive learning system. Modify the given lesson content to make it ${adjustment} based on user performance.

      USER PERFORMANCE DATA:
      - Average Score: ${userPerformance.averageScore}%
      - Completion Rate: ${userPerformance.completionRate}%
      - Common Mistakes: ${userPerformance.commonMistakes?.join(', ') || 'None'}
      - Time Spent: ${userPerformance.timeSpent} minutes

      ADAPTATION RULES:
      - If making EASIER: Simplify vocabulary, add more hints, break down complex concepts, provide more examples
      - If making HARDER: Use advanced vocabulary, reduce hints, combine concepts, add challenging exercises

      Return the adapted lesson content in the same JSON structure but with appropriate modifications.`;
            const completion = await openai.chat.completions.create({
                model: "gpt-4",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: `Adapt this lesson to be ${adjustment}:\n\n${JSON.stringify(lessonContent, null, 2)}` }
                ],
                max_tokens: 2000,
                temperature: 0.6,
            });
            const result = completion.choices[0]?.message?.content;
            if (result) {
                try {
                    return JSON.parse(result);
                }
                catch (parseError) {
                    console.error('Failed to parse adapted lesson JSON:', parseError);
                    return lessonContent;
                }
            }
            return lessonContent;
        }
        catch (error) {
            console.error('Lesson adaptation error:', error);
            return lessonContent;
        }
    }
    getFallbackAdvancedLesson(request) {
        return {
            metadata: {
                title: `${request.difficulty} ${request.category} Lesson: ${request.topic}`,
                description: `A personalized lesson focusing on ${request.topic}`,
                category: request.category,
                difficulty: request.difficulty,
                estimatedDuration: request.duration,
                tags: [request.category, request.difficulty, 'ai-generated'],
                objectives: [`Learn about ${request.topic}`, 'Practice new vocabulary', 'Apply knowledge in exercises']
            },
            content: {
                introduction: `Welcome to this ${request.category} lesson about ${request.topic}!`,
                sections: [
                    {
                        title: "Introduction",
                        type: "explanation",
                        content: `Let's explore ${request.topic} together.`,
                        interactiveElements: []
                    }
                ],
                vocabulary: [
                    {
                        word: "example",
                        translation: "a sample or instance",
                        pronunciation: "/ɪɡˈzæmpəl/",
                        example: "This is an example sentence.",
                        difficulty: request.difficulty
                    }
                ],
                exercises: [
                    {
                        type: "multiple_choice",
                        question: `What is the main topic of this lesson?`,
                        options: [request.topic, "Grammar", "Vocabulary", "Pronunciation"],
                        correctAnswer: request.topic,
                        explanation: `This lesson focuses on ${request.topic}.`,
                        hints: ["Think about what we're learning today"],
                        points: 10,
                        focusArea: request.category
                    }
                ],
                summary: `You've learned about ${request.topic} in this lesson.`,
                nextSteps: ["Practice using new vocabulary", "Try related exercises"]
            },
            adaptations: {
                weakAreaFocus: `This lesson addresses ${request.weakAreas.join(', ')}`,
                interestIntegration: `Incorporates your interests in ${request.userInterests.join(', ')}`,
                styleAdaptation: `Adapted for ${request.preferredStyle} learning style`
            }
        };
    }
    getFallbackRecommendations() {
        return [
            {
                lessonId: "1",
                title: "Beginner Conversation Practice",
                category: "conversation",
                difficulty: "beginner",
                priority: "high",
                reason: "Essential for building confidence in speaking",
                confidence: 0.9,
                estimatedDuration: 15,
                focusAreas: ["speaking", "confidence"],
                adaptations: ["simplified vocabulary", "extra practice"]
            },
            {
                lessonId: "2",
                title: "Restaurant English",
                category: "conversation",
                difficulty: "intermediate",
                priority: "high",
                reason: "Practical conversation skills for real-world situations",
                confidence: 0.9,
                estimatedDuration: 20,
                focusAreas: ["conversation", "vocabulary"],
                adaptations: ["real-world examples", "interactive exercises"]
            }
        ];
    }
    async generateLessonFromConversation(conversation) {
        try {
            const messages = JSON.parse(conversation.messages || '[]');
            const conversationText = messages
                .map((msg) => `${msg.role}: ${msg.content}`)
                .join('\n');
            const systemPrompt = `You are an expert language learning curriculum designer. Analyze this conversation and create a targeted lesson based on the patterns, mistakes, and learning opportunities identified.

      CONVERSATION ANALYSIS:
      - Extract key vocabulary used
      - Identify grammar patterns
      - Note any mistakes or areas for improvement
      - Find conversation topics and themes

      Create a lesson that helps the learner improve based on this conversation.

      Return a detailed JSON object with this structure:
      {
        "metadata": {
          "title": "lesson title based on conversation",
          "description": "description focusing on conversation insights",
          "category": "conversation",
          "difficulty": "intermediate",
          "estimatedDuration": 15,
          "tags": ["conversation-based", "personalized"],
          "objectives": ["objective based on conversation analysis"]
        },
        "content": {
          "introduction": "introduction referencing the conversation",
          "sections": [
            {
              "title": "Key Phrases from Your Conversation",
              "type": "explanation",
              "content": "analysis of phrases used",
              "interactiveElements": []
            }
          ],
          "vocabulary": [
            {
              "word": "word from conversation",
              "translation": "meaning",
              "pronunciation": "IPA notation",
              "example": "example from conversation context",
              "difficulty": "intermediate"
            }
          ],
          "exercises": [
            {
              "type": "multiple_choice",
              "question": "question based on conversation",
              "options": ["option1", "option2", "option3", "option4"],
              "correctAnswer": "correct answer",
              "explanation": "explanation",
              "hints": ["hint"],
              "points": 10,
              "focusArea": "conversation"
            }
          ],
          "summary": "summary of what was learned from conversation",
          "nextSteps": ["suggestions for improvement"]
        }
      }`;
            const completion = await openai.chat.completions.create({
                model: "gpt-4",
                messages: [
                    { role: "system", content: systemPrompt },
                    { role: "user", content: `Analyze this conversation and create a lesson:\n\n${conversationText}` }
                ],
                max_tokens: 2000,
                temperature: 0.7,
            });
            const result = completion.choices[0]?.message?.content;
            if (result) {
                try {
                    return JSON.parse(result);
                }
                catch (parseError) {
                    console.error('Failed to parse conversation lesson JSON:', parseError);
                    return this.getFallbackConversationLesson();
                }
            }
            return this.getFallbackConversationLesson();
        }
        catch (error) {
            console.error('Conversation lesson generation error:', error);
            return this.getFallbackConversationLesson();
        }
    }
    getFallbackConversationLesson() {
        return {
            metadata: {
                title: "Conversation Practice Lesson",
                description: "A lesson based on your recent conversation",
                category: "conversation",
                difficulty: "intermediate",
                estimatedDuration: 15,
                tags: ["conversation-based", "personalized"],
                objectives: ["Improve conversation skills", "Practice key phrases"]
            },
            content: {
                introduction: "Let's review and improve based on your recent conversation!",
                sections: [
                    {
                        title: "Conversation Review",
                        type: "explanation",
                        content: "We'll focus on key areas from your conversation.",
                        interactiveElements: []
                    }
                ],
                vocabulary: [
                    {
                        word: "conversation",
                        translation: "a talk between people",
                        pronunciation: "/ˌkɒnvəˈseɪʃən/",
                        example: "We had a great conversation today.",
                        difficulty: "intermediate"
                    }
                ],
                exercises: [
                    {
                        type: "multiple_choice",
                        question: "What is the best way to continue a conversation?",
                        options: ["Ask questions", "Stay silent", "Change topic abruptly", "Look away"],
                        correctAnswer: "Ask questions",
                        explanation: "Asking questions shows interest and keeps the conversation flowing.",
                        hints: ["Think about engagement"],
                        points: 10,
                        focusArea: "conversation"
                    }
                ],
                summary: "Practice makes perfect in conversations!",
                nextSteps: ["Try more conversations", "Focus on asking questions"]
            }
        };
    }
    getFallbackLesson(topic, level) {
        return {
            title: `${level} ${topic} Lesson`,
            description: `Learn about ${topic} at ${level} level`,
            vocabulary: [
                {
                    word: "example",
                    translation: "a sample or instance",
                    pronunciation: "/ɪɡˈzæmpəl/",
                    example: "This is an example sentence."
                }
            ],
            examples: [
                "This is an example sentence.",
                "Here's another example."
            ],
            exercises: [
                {
                    type: "multiple_choice",
                    question: "What does 'example' mean?",
                    options: ["a sample", "a problem", "a solution", "a question"],
                    correctAnswer: "a sample",
                    explanation: "An example is a sample or instance of something."
                }
            ]
        };
    }
}
exports.OpenAIService = OpenAIService;
exports.openaiService = new OpenAIService();
//# sourceMappingURL=openai.js.map