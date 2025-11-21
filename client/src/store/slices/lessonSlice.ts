import { createSlice } from '@reduxjs/toolkit';
import { LessonState } from '@/types';

const initialState: LessonState = {
  lessons: [],
  currentLesson: null,
  progress: [],
  isLoading: false,
  error: null,
};

const lessonSlice = createSlice({
  name: 'lessons',
  initialState,
  reducers: {
    // Add reducers as needed
  },
});

export default lessonSlice.reducer;