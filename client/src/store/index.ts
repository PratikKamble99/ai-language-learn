import { configureStore } from '@reduxjs/toolkit';
import authSlice from './slices/authSlice';
import lessonSlice from './slices/lessonSlice';
import conversationSlice from './slices/conversationSlice';
import rewardSlice from './slices/rewardSlice';

export const store = configureStore({
  reducer: {
    auth: authSlice,
    lessons: lessonSlice,
    conversation: conversationSlice,
    rewards: rewardSlice,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;