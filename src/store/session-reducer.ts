import { createReducer, isAnyOf } from '@reduxjs/toolkit';
import type { UserProfile } from '../types/auth';
import { expireSession, setAuthorization } from './action';
import { checkAuthorization, login, logout } from './api-actions';

export type SessionState = {
  checkStatus: 'unknown' | 'ready' | 'error' | 'expired';
  requestPending: boolean;
  user: UserProfile | null;
};

const INITIAL_STATE: SessionState = { checkStatus: 'unknown', requestPending: false, user: null };

export const sessionReducer = createReducer(INITIAL_STATE, (builder) => {
  builder
    .addCase(checkAuthorization.pending, (state) => {
      state.checkStatus = 'unknown';
    })
    .addCase(checkAuthorization.rejected, (state) => {
      state.checkStatus = 'error';
    })
    .addCase(setAuthorization, (state, action) => {
      state.user = action.payload;
      state.checkStatus = 'ready';
    })
    .addCase(expireSession, (state) => {
      state.user = null;
      state.checkStatus = 'expired';
    })
    .addMatcher(isAnyOf(login.pending, logout.pending), (state) => {
      state.requestPending = true;
    })
    .addMatcher(isAnyOf(login.fulfilled, login.rejected, logout.fulfilled, logout.rejected), (state) => {
      state.requestPending = false;
    });
});
