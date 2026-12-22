import { createReducer, isAnyOf } from '@reduxjs/toolkit';
import { CITIES, type City } from '../cities';
import type { Offer } from '../types/offer';
import { RequestStatus, type ListStatus } from '../types/request';
import { changeCity } from './action';
import { fetchOffers, login, logout } from './api-actions';

type CatalogState = {
  city: City;
  offers: Offer[];
  status: ListStatus;
  requestId: string | null;
};

const INITIAL_STATE: CatalogState = { city: CITIES[0], offers: [], status: RequestStatus.Idle, requestId: null };

export const catalogReducer = createReducer(INITIAL_STATE, (builder) => {
  builder
    .addCase(changeCity, (state, action) => {
      state.city = action.payload;
    })
    .addCase(fetchOffers.pending, (state, action) => {
      state.requestId = action.meta.requestId;
      state.status = RequestStatus.Loading;
    })
    .addCase(fetchOffers.fulfilled, (state, action) => {
      if (state.requestId === action.meta.requestId) {
        state.offers = action.payload;
        state.status = RequestStatus.Ready;
        state.requestId = null;
      }
    })
    .addCase(fetchOffers.rejected, (state, action) => {
      if (state.requestId === action.meta.requestId) {
        state.status = RequestStatus.Error;
        state.requestId = null;
      }
    })
    .addMatcher(isAnyOf(login.fulfilled, logout.fulfilled), (state) => {
      state.offers = [];
      state.status = RequestStatus.Idle;
      state.requestId = null;
    });
});
