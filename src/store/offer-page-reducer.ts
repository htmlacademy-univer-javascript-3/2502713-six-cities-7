import { createReducer } from '@reduxjs/toolkit';
import { StatusCodes } from 'http-status-codes';
import type { OfferPageData } from '../types/offer';
import { fetchOfferPage, postReview } from './api-actions';

type OfferPageState =
  | null
  | { id: string; status: 'loading'; requestId: string }
  | { id: string; status: 'error' | 'not-found' }
  | { status: 'ready'; data: OfferPageData };

export const offerPageReducer = createReducer<OfferPageState>(null, (builder) => {
  builder
    .addCase(fetchOfferPage.pending, (_, { meta }) => ({
      id: meta.arg, status: 'loading' as const, requestId: meta.requestId,
    }))
    .addCase(fetchOfferPage.fulfilled, (state, { meta, payload }) => {
      if (state?.status === 'loading' && state.requestId === meta.requestId) {
        return { status: 'ready', data: payload };
      }
      return state;
    })
    .addCase(fetchOfferPage.rejected, (state, { meta, payload }) => {
      if (state?.status === 'loading' && state.requestId === meta.requestId) {
        return meta.aborted ? null : { id: meta.arg, status: payload === StatusCodes.NOT_FOUND ? 'not-found' : 'error' };
      }
      return state;
    })
    .addCase(postReview.fulfilled, (state, { meta, payload }) => {
      if (state?.status === 'ready' && state.data.offer.id === meta.arg.offerId) {
        state.data.reviews = [payload, ...state.data.reviews.filter(({ id }) => id !== payload.id)];
      }
    });
});
