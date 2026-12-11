import { createReducer, isAnyOf } from '@reduxjs/toolkit';
import type { AuthorizationStatus, UserProfile } from '../types/auth';
import { setAuthorization } from './action';
import { checkAuthorization, login, logout } from './api-actions';

type SessionState = {
  status: AuthorizationStatus;
  requestPending: boolean;
  user: UserProfile | null;
};

const initialState: SessionState = { status: 'unknown', requestPending: false, user: null };

export const sessionReducer = createReducer(initialState, (builder) => {
  builder
    .addCase(checkAuthorization.pending, (state) => {
      state.status = 'unknown';
    })
    .addCase(checkAuthorization.rejected, (state) => {
      state.status = 'error';
    })
    .addCase(setAuthorization, (state, action) => {
      state.user = action.payload;
      state.status = action.payload ? 'authorized' : 'guest';
    })
    .addMatcher(isAnyOf(login.pending, logout.pending), (state) => {
      state.requestPending = true;
    })
    .addMatcher(isAnyOf(login.fulfilled, login.rejected, logout.fulfilled, logout.rejected), (state) => {
      state.requestPending = false;
    });
});
