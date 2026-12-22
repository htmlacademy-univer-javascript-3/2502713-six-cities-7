import { createReducer, isAnyOf } from '@reduxjs/toolkit';
import { SessionStatus, type UserProfile } from '../types/auth';
import { expireSession, setAuthorization } from './action';
import { checkAuthorization, login, logout } from './api-actions';

type SessionState = {
  checkStatus: SessionStatus;
  requestPending: boolean;
  user: UserProfile | null;
};

const INITIAL_STATE: SessionState = { checkStatus: SessionStatus.Unknown, requestPending: false, user: null };

export const sessionReducer = createReducer(INITIAL_STATE, (builder) => {
  builder
    .addCase(checkAuthorization.pending, (state) => {
      state.checkStatus = SessionStatus.Unknown;
    })
    .addCase(checkAuthorization.rejected, (state) => {
      state.checkStatus = SessionStatus.Error;
    })
    .addCase(setAuthorization, (state, action) => {
      state.user = action.payload;
      state.checkStatus = SessionStatus.Ready;
    })
    .addCase(expireSession, (state) => {
      state.user = null;
      state.checkStatus = SessionStatus.Expired;
    })
    .addMatcher(isAnyOf(login.pending, logout.pending), (state) => {
      state.requestPending = true;
    })
    .addMatcher(isAnyOf(login.fulfilled, login.rejected, logout.fulfilled, logout.rejected), (state) => {
      state.requestPending = false;
    });
});
