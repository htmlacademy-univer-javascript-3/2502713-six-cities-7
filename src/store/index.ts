import { configureStore } from '@reduxjs/toolkit';
import { createAPI } from '../services/api';
import { reducer } from './reducer';

const api = createAPI();

export const createAppStore = (client = api) => configureStore({
  reducer,
  middleware: (getDefaultMiddleware) => getDefaultMiddleware({
    thunk: { extraArgument: client },
  }),
});

export const store = createAppStore();
export type AppDispatch = typeof store.dispatch;
