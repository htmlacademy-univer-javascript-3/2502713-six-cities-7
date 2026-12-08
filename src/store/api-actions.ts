import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAxiosError } from 'axios';
import type { AxiosInstance } from 'axios';
import type { Offer, OfferDetails, OfferPageData, Review } from '../types/offer';

export const fetchOffers = createAsyncThunk<Offer[], void, { extra: AxiosInstance }>(
  'offers/fetch',
  async (_, { extra: api, signal }) => {
    const { data } = await api.get<Offer[]>('/offers', { signal });
    return data;
  }
);

export const fetchOfferPage = createAsyncThunk<OfferPageData, string, { extra: AxiosInstance; rejectValue: number }>(
  'offers/fetchPage',
  async (id, { extra: api, signal, rejectWithValue }) => {
    const offerPath = `/offers/${encodeURIComponent(id)}`;
    try {
      const [offer, reviews, nearby] = await Promise.all([
        api.get<OfferDetails>(offerPath, { signal }),
        api.get<Review[]>(`/comments/${encodeURIComponent(id)}`, { signal }),
        api.get<Offer[]>(`${offerPath}/nearby`, { signal }),
      ]);
      return { offer: offer.data, reviews: reviews.data, nearbyOffers: nearby.data.slice(0, 3) };
    } catch (error) {
      if (isAxiosError(error) && error.response) {
        return rejectWithValue(error.response.status);
      }
      throw error;
    }
  }
);
