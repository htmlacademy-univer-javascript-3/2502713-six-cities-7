import { createReducer } from '@reduxjs/toolkit';
import { StatusCodes } from 'http-status-codes';
import type { OfferPageData } from '../types/offer';
import { RequestStatus } from '../types/request';
import { fetchOfferPage, postReview } from './api-actions';

type OfferPageState =
  | null
  | { id: string; status: RequestStatus.Loading; requestId: string }
  | { id: string; status: RequestStatus.Error | RequestStatus.NotFound }
  | { status: RequestStatus.Ready; data: OfferPageData };

export const offerPageReducer = createReducer<OfferPageState>(null, (builder) => {
  builder
    .addCase(fetchOfferPage.pending, (_, { meta }) => ({
      id: meta.arg, status: RequestStatus.Loading as const, requestId: meta.requestId,
    }))
    .addCase(fetchOfferPage.fulfilled, (state, { meta, payload }) => {
      if (state?.status === RequestStatus.Loading && state.requestId === meta.requestId) {
        return { status: RequestStatus.Ready, data: payload };
      }
      return state;
    })
    .addCase(fetchOfferPage.rejected, (state, { meta, payload }) => {
      if (state?.status === RequestStatus.Loading && state.requestId === meta.requestId) {
        const status = payload === StatusCodes.NOT_FOUND ? RequestStatus.NotFound : RequestStatus.Error;
        return meta.aborted ? null : { id: meta.arg, status };
      }
      return state;
    })
    .addCase(postReview.fulfilled, (state, { meta, payload }) => {
      if (state?.status === RequestStatus.Ready && state.data.offer.id === meta.arg.offerId) {
        state.data.reviews = [payload, ...state.data.reviews.filter(({ id }) => id !== payload.id)];
      }
    });
});
