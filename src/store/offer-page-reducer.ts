import { createReducer } from '@reduxjs/toolkit';
import type { OfferPageData } from '../types/offer';
import { fetchOfferPage, postReview } from './api-actions';

type OfferPageState =
  | null
  | { id: string; status: 'loading'; requestId: string }
  | { id: string; status: 'error' | 'not-found' }
  | { id: string; status: 'ready'; data: OfferPageData };

export const offerPageReducer = createReducer<OfferPageState>(null, (builder) => {
  builder
    .addCase(fetchOfferPage.pending, (_, { meta }) => ({
      id: meta.arg, status: 'loading' as const, requestId: meta.requestId,
    }))
    .addCase(fetchOfferPage.fulfilled, (state, { meta, payload }) => {
      if (state?.status === 'loading' && state.requestId === meta.requestId) {
        return { id: meta.arg, status: 'ready', data: payload };
      }
      return state;
    })
    .addCase(fetchOfferPage.rejected, (state, { meta, payload }) => {
      if (state?.status === 'loading' && state.requestId === meta.requestId) {
        return meta.aborted ? null : { id: meta.arg, status: payload === 404 ? 'not-found' : 'error' };
      }
      return state;
    })
    .addCase(postReview.fulfilled, (state, { meta, payload }) => {
      if (state?.status === 'ready' && state.id === meta.arg.offerId) {
        state.data.reviews = [payload, ...state.data.reviews.filter(({ id }) => id !== payload.id)];
      }
    });
});
