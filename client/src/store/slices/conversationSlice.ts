import { createSlice } from '@reduxjs/toolkit';
import { ConversationState } from '@/types';

const initialState: ConversationState = {
  messages: [],
  isLoading: false,
  error: null,
};

const conversationSlice = createSlice({
  name: 'conversation',
  initialState,
  reducers: {
    // Add reducers as needed
  },
});

export default conversationSlice.reducer;