import { Readable } from 'stream';
export interface ConversationContext {
    partnerName: string;
    partnerPersonality: string;
    userProficiencyLevel: string;
    conversationHistory: Array<{
        role: 'user' | 'assistant';
        content: string;
    }>;
}
export interface GrammarCorrection {
    original: string;
    corrected: string;
    explanation: string;
}
export interface AIResponse {
    response: string;
    corrections: GrammarCorrection[];
    suggestions: string[];
    audioUrl?: string;
}
export interface AudioTranscription {
    text: string;
    confidence: number;
    corrections: GrammarCorrection[];
}
export interface VoiceSettings {
    voice: 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer';
    speed: number;
    model: 'tts-1' | 'tts-1-hd';
}
export declare class OpenAIService {
    private readonly uploadsDir;
    constructor();
    private ensureUploadsDirectory;
    generateConversationResponse(userMessage: string, context: ConversationContext, generateAudio?: boolean, voiceSettings?: VoiceSettings): Promise<AIResponse>;
    generateSpeech(text: string, voiceSettings?: VoiceSettings): Promise<string>;
    transcribeAudio(audioFile: Buffer | Readable, filename: string): Promise<AudioTranscription>;
    private calculateConfidence;
    generateConversationAudio(userAudioFile: Buffer | Readable, filename: string, context: ConversationContext, voiceSettings?: VoiceSettings): Promise<{
        transcription: AudioTranscription;
        aiResponse: AIResponse;
    }>;
    getVoiceOptions(): {
        [key: string]: VoiceSettings;
    };
    private checkGrammar;
    private generateSuggestions;
    private buildConversationPrompt;
    generateLesson(topic: string, level: string, language: string): Promise<any>;
    generateAdvancedLesson(request: {
        topic: string;
        difficulty: string;
        category: string;
        userLevel: string;
        userInterests: string[];
        weakAreas: string[];
        preferredStyle: string;
        duration: number;
    }): Promise<any>;
    generatePersonalizedRecommendations(userProfile: {
        userId: string;
        proficiencyLevel: string;
        completedLessons: string[];
        weakAreas: string[];
        strongAreas: string[];
        interests: string[];
        learningGoals: string[];
        recentPerformance: any[];
    }): Promise<any[]>;
    adaptLessonDifficulty(lessonContent: any, adjustment: 'easier' | 'harder', userPerformance: any): Promise<any>;
    private getFallbackAdvancedLesson;
    private getFallbackRecommendations;
    generateLessonFromConversation(conversation: any): Promise<any>;
    private getFallbackConversationLesson;
    private getFallbackLesson;
}
export declare const openaiService: OpenAIService;
//# sourceMappingURL=openai.d.ts.map