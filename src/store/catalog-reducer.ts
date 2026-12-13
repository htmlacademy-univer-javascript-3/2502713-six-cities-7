import { createReducer, isAnyOf } from '@reduxjs/toolkit';
import { CITIES, type City } from '../cities';
import type { Offer } from '../types/offer';
import { changeCity } from './action';
import { fetchOffers, login, logout } from './api-actions';

export type CatalogState = {
  city: City;
  offers: Offer[];
  status: 'idle' | 'loading' | 'ready' | 'error';
  requestId: string | null;
};

const INITIAL_STATE: CatalogState = { city: CITIES[0], offers: [], status: 'idle', requestId: null };

export const catalogReducer = createReducer(INITIAL_STATE, (builder) => {
  builder
    .addCase(changeCity, (state, action) => {
      state.city = action.payload;
    })
    .addCase(fetchOffers.pending, (state, action) => {
      state.requestId = action.meta.requestId;
      state.status = 'loading';
    })
    .addCase(fetchOffers.fulfilled, (state, action) => {
      if (state.requestId === action.meta.requestId) {
        state.offers = action.payload;
        state.status = 'ready';
        state.requestId = null;
      }
    })
    .addCase(fetchOffers.rejected, (state, action) => {
      if (state.requestId === action.meta.requestId) {
        state.status = 'error';
        state.requestId = null;
      }
    })
    .addMatcher(isAnyOf(login.fulfilled, logout.fulfilled), (state) => {
      state.offers = [];
      state.status = 'idle';
      state.requestId = null;
    });
});
