import { createReducer, type EntityState } from '@reduxjs/toolkit';
import type { Offer } from '../types/offer';
import { RequestStatus, type ListStatus } from '../types/request';
import { expireSession, setAuthorization } from './action';
import { favoritesAdapter } from './favorites-adapter';
import { changeFavorite, fetchFavorites } from './favorites-actions';

type FavoritesState = EntityState<Offer> & {
  status: ListStatus;
  requestId: string | null;
  pending: Record<string, string | undefined>;
};

const INITIAL_STATE: FavoritesState = favoritesAdapter.getInitialState({ status: RequestStatus.Idle, requestId: null, pending: {} });

export const favoritesReducer = createReducer(INITIAL_STATE, (builder) => {
  builder
    .addCase(setAuthorization, () => INITIAL_STATE)
    .addCase(expireSession, () => INITIAL_STATE)
    .addCase(fetchFavorites.pending, (state, { meta }) => {
      state.status = RequestStatus.Loading;
      state.requestId = meta.requestId;
    })
    .addCase(fetchFavorites.fulfilled, (state, { meta, payload }) => {
      if (state.requestId === meta.requestId) {
        favoritesAdapter.setAll(state, payload);
        state.status = RequestStatus.Ready;
        state.requestId = null;
      }
    })
    .addCase(fetchFavorites.rejected, (state, { meta }) => {
      if (state.requestId === meta.requestId) {
        state.status = RequestStatus.Error;
        state.requestId = null;
      }
    })
    .addCase(changeFavorite.pending, (state, { meta }) => {
      state.pending[meta.arg.id] = meta.requestId;
    })
    .addCase(changeFavorite.fulfilled, (state, { meta, payload }) => {
      if (state.pending[meta.arg.id] !== meta.requestId) {
        return;
      }
      if (meta.arg.isFavorite) {
        favoritesAdapter.setOne(state, payload);
      } else {
        favoritesAdapter.removeOne(state, payload.id);
      }
      delete state.pending[meta.arg.id];
    })
    .addCase(changeFavorite.rejected, (state, { meta }) => {
      if (state.pending[meta.arg.id] === meta.requestId) {
        delete state.pending[meta.arg.id];
      }
    });
});
