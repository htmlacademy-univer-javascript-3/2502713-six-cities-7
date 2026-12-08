import { createReducer, isAnyOf } from '@reduxjs/toolkit';
import type { City } from '../cities';
import type { AuthorizationStatus, UserProfile } from '../types/auth';
import type { Offer, OfferPageData } from '../types/offer';
import { changeCity, setAuthorization } from './action';
import { checkAuthorization, fetchOfferPage, fetchOffers, login, logout, postReview } from './api-actions';

type OfferPageState =
  | { id: string; status: 'loading' | 'error' | 'not-found' }
  | { id: string; status: 'ready'; data: OfferPageData };

export type State = {
  authorizationStatus: AuthorizationStatus;
  authRequestPending: boolean;
  user: UserProfile | null;
  city: City;
  offers: Offer[];
  offersStatus: 'idle' | 'loading' | 'ready' | 'error';
  offersRequestId: string | null;
  offerPage: OfferPageState | null;
};

const initialState: State = {
  authorizationStatus: 'unknown',
  authRequestPending: false,
  user: null,
  city: 'Paris',
  offers: [],
  offersStatus: 'idle',
  offersRequestId: null,
  offerPage: null,
};

export const reducer = createReducer(initialState, (builder) => {
  builder
    .addCase(checkAuthorization.pending, (state) => {
      state.authorizationStatus = 'unknown';
    })
    .addCase(checkAuthorization.rejected, (state) => {
      state.authorizationStatus = 'error';
    })
    .addCase(setAuthorization, (state, action) => {
      state.user = action.payload;
      state.authorizationStatus = action.payload ? 'authorized' : 'guest';
    })
    .addCase(changeCity, (state, action) => {
      state.city = action.payload;
    })
    .addCase(fetchOffers.pending, (state, action) => {
      state.offersRequestId = action.meta.requestId;
      state.offersStatus = 'loading';
    })
    .addCase(fetchOffers.fulfilled, (state, action) => {
      if (state.offersRequestId !== action.meta.requestId) {
        return;
      }
      state.offers = action.payload;
      state.offersStatus = 'ready';
    })
    .addCase(fetchOffers.rejected, (state, action) => {
      if (state.offersRequestId === action.meta.requestId) {
        state.offersStatus = 'error';
      }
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
    })
    .addCase(postReview.fulfilled, (state, action) => {
      const page = state.offerPage;
      if (page?.status === 'ready' && page.id === action.meta.arg.offerId) {
        const review = action.payload;
        page.data.reviews = [review, ...page.data.reviews.filter(({ id }) => id !== review.id)];
      }
    })
    .addMatcher(isAnyOf(login.fulfilled, logout.fulfilled), (state) => {
      state.offers = [];
      state.offersRequestId = null;
      state.offersStatus = 'idle';
    })
    .addMatcher(isAnyOf(login.pending, logout.pending), (state) => {
      state.authRequestPending = true;
    })
    .addMatcher(isAnyOf(login.fulfilled, login.rejected, logout.fulfilled, logout.rejected), (state) => {
      state.authRequestPending = false;
    });
});
