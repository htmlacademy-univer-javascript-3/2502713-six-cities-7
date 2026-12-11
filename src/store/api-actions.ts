import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAxiosError } from 'axios';
import type { AxiosInstance } from 'axios';
import { dropToken, saveToken } from '../services/token';
import type { AuthCredentials, AuthInfo } from '../types/auth';
import type { Offer, OfferDetails, OfferPageData, Review, ReviewDraft } from '../types/offer';
import type { CatalogState } from './catalog-reducer';
import { setAuthorization } from './action';

function acceptSession({ token, ...user }: AuthInfo) {
  saveToken(token);
  return setAuthorization(user);
}

export const checkAuthorization = createAsyncThunk<void, void, { extra: AxiosInstance }>(
  'user/checkAuthorization',
  async (_, { extra: api, dispatch }) => {
    try {
      const { data } = await api.get<AuthInfo>('/login');
      dispatch(acceptSession(data));
    } catch (error) {
      if (!isAxiosError(error) || error.response?.status !== 401) {
        throw error;
      }
      dropToken();
      dispatch(setAuthorization(null));
    }
  }
);

export const fetchOffers = createAsyncThunk<Offer[], void, { extra: AxiosInstance; state: { catalog: CatalogState } }>(
  'offers/fetch',
  async (_, { extra: api, signal }) => {
    const { data } = await api.get<Offer[]>('/offers', { signal });
    return data;
  },
  { condition: (_, { getState }) => getState().catalog.status !== 'loading' }
);

export const login = createAsyncThunk<void, AuthCredentials, { extra: AxiosInstance; rejectValue: string }>(
  'user/login',
  async (credentials, { extra: api, dispatch, rejectWithValue }) => {
    try {
      const { data } = await api.post<AuthInfo>('/login', credentials);
      dispatch(acceptSession(data));
    } catch (error) {
      if (isAxiosError<{ message?: string }>(error) && error.response?.status === 400) {
        return rejectWithValue(error.response.data?.message || 'Check your email and password.');
      }
      throw error;
    }
  }
);

export const logout = createAsyncThunk<void, void, { extra: AxiosInstance }>(
  'user/logout',
  async (_, { extra: api, dispatch }) => {
    try {
      await api.delete('/logout');
    } catch (error) {
      if (!isAxiosError(error) || error.response?.status !== 401) {
        throw error;
      }
    }
    dropToken();
    dispatch(setAuthorization(null));
  }
);

export const fetchOfferPage = createAsyncThunk<OfferPageData, string, { extra: AxiosInstance; rejectValue: number }>(
  'offers/fetchPage',
  async (id, { extra: api, signal, rejectWithValue }) => {
    const offerPath = `/offers/${encodeURIComponent(id)}`;
    let offer: OfferDetails;
    try {
      const { data } = await api.get<OfferDetails>(offerPath, { signal });
      offer = data;
    } catch (error) {
      if (isAxiosError(error) && error.response) {
        return rejectWithValue(error.response.status);
      }
      throw error;
    }
    const [reviews, nearby] = await Promise.all([
      api.get<Review[]>(`/comments/${encodeURIComponent(id)}`, { signal }),
      api.get<Offer[]>(`${offerPath}/nearby`, { signal }),
    ]);
    return { offer, reviews: reviews.data, nearbyOffers: nearby.data.slice(0, 3) };
  }
);

export const postReview = createAsyncThunk<Review, { offerId: string; draft: ReviewDraft }, { extra: AxiosInstance }>(
  'reviews/post',
  async ({ offerId, draft }, { extra: api }) => {
    const { data } = await api.post<Review>(`/comments/${encodeURIComponent(offerId)}`, draft);
    return data;
  }
);
