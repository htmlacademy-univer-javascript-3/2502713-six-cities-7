import { configureStore } from '@reduxjs/toolkit';
import { createAPI } from '../services/api';
import { reducer } from './reducer';

export const createAppStore = (client = createAPI()) => configureStore({
  reducer,
  middleware: (getDefaultMiddleware) => getDefaultMiddleware({
    thunk: { extraArgument: client },
  }),
});

export const store = createAppStore();
export type AppDispatch = typeof store.dispatch;
