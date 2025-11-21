import { createSlice } from '@reduxjs/toolkit';
import { RewardState } from '@/types';

const initialState: RewardState = {
  rewards: [],
  totalPoints: 0,
  streak: {
    currentStreak: 0,
    longestStreak: 0,
  },
  isLoading: false,
  error: null,
};

const rewardSlice = createSlice({
  name: 'rewards',
  initialState,
  reducers: {
    // Add reducers as needed
  },
});

export default rewardSlice.reducer;