import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAxiosError, type AxiosInstance } from 'axios';
import { dropToken } from '../services/token';
import type { AuthorizationStatus } from '../types/auth';
import type { Offer, OfferDetails } from '../types/offer';
import { setAuthorization } from './action';
import type { FavoritesState } from './favorites-reducer';

type FavoritesConfig = {
  extra: AxiosInstance;
  state: { favorites: FavoritesState; session: { status: AuthorizationStatus } };
  rejectValue: number;
};

export const fetchFavorites = createAsyncThunk<Offer[], void, FavoritesConfig>(
  'favorites/fetch',
  async (_, { extra: api, signal, requestId, getState, dispatch }) => {
    try {
      const { data } = await api.get<Offer[]>('/favorite', { signal });
      return data;
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 401 && getState().favorites.requestId === requestId) {
        dropToken();
        dispatch(setAuthorization(null));
      }
      throw error;
    }
  },
  { condition: (_, { getState }) => {
    const { favorites, session } = getState();
    return session.status === 'authorized' && (favorites.status === 'idle' || favorites.status === 'error');
  } }
);

export const changeFavorite = createAsyncThunk<Offer, { id: string; isFavorite: boolean }, FavoritesConfig>(
  'favorites/change',
  async ({ id, isFavorite }, { extra: api, signal, requestId, getState, dispatch, rejectWithValue }) => {
    try {
      const { data } = await api.post<OfferDetails & { previewImage?: string }>(
        `/favorite/${encodeURIComponent(id)}/${Number(isFavorite)}`, undefined, { signal }
      );
      return { ...data, previewImage: data.previewImage ?? data.images[0] };
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 401 && getState().favorites.pending[id] === requestId) {
        dropToken();
        dispatch(setAuthorization(null));
        return rejectWithValue(401);
      }
      throw error;
    }
  },
  { condition: ({ id }, { getState }) => {
    const { favorites, session } = getState();
    return session.status === 'authorized' && favorites.status === 'ready' && !favorites.pending[id];
  } }
);
