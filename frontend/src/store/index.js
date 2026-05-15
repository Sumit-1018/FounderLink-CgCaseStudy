import { configureStore } from '@reduxjs/toolkit';
import authReducer         from './authSlice';
import startupReducer      from './startupSlice';
import investmentReducer   from './investmentSlice';
import teamReducer         from './teamSlice';
import messageReducer      from './messageSlice';
import notificationReducer from './notificationSlice';

const store = configureStore({
  reducer: {
    auth:          authReducer,
    startups:      startupReducer,
    investments:   investmentReducer,
    team:          teamReducer,
    messages:      messageReducer,
    notifications: notificationReducer,
  },
});

export default store;
