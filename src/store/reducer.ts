import { createReducer } from '@reduxjs/toolkit';
import type { City } from '../cities';
import type { Offer, OfferPageData } from '../types/offer';
import { changeCity } from './action';
import { fetchOfferPage, fetchOffers } from './api-actions';

type OfferPageState =
  | { id: string; status: 'loading' | 'error' | 'not-found' }
  | { id: string; status: 'ready'; data: OfferPageData };

export type State = {
  city: City;
  offers: Offer[];
  offersStatus: 'idle' | 'loading' | 'ready' | 'error';
  offerPage: OfferPageState | null;
};

const initialState: State = {
  city: 'Paris',
  offers: [],
  offersStatus: 'idle',
  offerPage: null,
};

export const reducer = createReducer(initialState, (builder) => {
  builder
    .addCase(changeCity, (state, action) => {
      state.city = action.payload;
    })
    .addCase(fetchOffers.pending, (state) => {
      state.offersStatus = 'loading';
    })
    .addCase(fetchOffers.fulfilled, (state, action) => {
      state.offers = action.payload;
      state.offersStatus = 'ready';
    })
    .addCase(fetchOffers.rejected, (state) => {
      state.offersStatus = 'error';
    })
    .addCase(fetchOfferPage.pending, (state, action) => {
      state.offerPage = { id: action.meta.arg, status: 'loading' };
    })
    .addCase(fetchOfferPage.fulfilled, (state, action) => {
      state.offerPage = { id: action.meta.arg, status: 'ready', data: action.payload };
    })
    .addCase(fetchOfferPage.rejected, (state, action) => {
      if (!action.meta.aborted) {
        state.offerPage = { id: action.meta.arg, status: action.payload === 404 ? 'not-found' : 'error' };
      }
    });
});
