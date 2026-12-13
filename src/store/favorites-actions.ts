import { createAsyncThunk } from '@reduxjs/toolkit';
import type { AxiosInstance } from 'axios';
import { StatusCodes } from 'http-status-codes';
import { ApiRoute, getList, isUnauthorized } from '../services/api';
import { dropToken } from '../services/token';
import type { Offer, OfferDetails } from '../types/offer';
import { expireSession } from './action';
import type { FavoritesState } from './favorites-reducer';
import type { SessionState } from './session-reducer';

type FavoriteChange = { id: string; isFavorite: boolean };
type FavoriteResponse = OfferDetails & { previewImage?: string };
type FetchMode = 'refresh' | void;

type FavoritesConfig = {
  extra: AxiosInstance;
  state: { favorites: FavoritesState; session: SessionState };
  rejectValue: number;
};

export const fetchFavorites = createAsyncThunk<Offer[], FetchMode, FavoritesConfig>(
  'favorites/fetch',
  async (_, { extra: api, signal, requestId, getState, dispatch }) => {
    try {
      return await getList<Offer>(api, ApiRoute.Favorites, signal);
    } catch (error) {
      if (isUnauthorized(error) && getState().favorites.requestId === requestId) {
        dropToken();
        dispatch(expireSession());
      }
      throw error;
    }
  },
  { condition: (mode, { getState }) => {
    const { favorites, session } = getState();
    return session.user !== null && favorites.status !== 'loading'
      && (mode === 'refresh' || favorites.status !== 'ready');
  } }
);

export const changeFavorite = createAsyncThunk<Offer, FavoriteChange, FavoritesConfig>(
  'favorites/change',
  async ({ id, isFavorite }, { extra: api, signal, requestId, getState, dispatch, rejectWithValue }) => {
    try {
      const { data } = await api.post<FavoriteResponse>(
        `${ApiRoute.Favorites}/${encodeURIComponent(id)}/${Number(isFavorite)}`, undefined, { signal }
      );
      return { ...data, previewImage: data.previewImage ?? data.images[0] };
    } catch (error) {
      if (isUnauthorized(error) && getState().favorites.pending[id] === requestId) {
        dropToken();
        dispatch(expireSession());
        return rejectWithValue(StatusCodes.UNAUTHORIZED);
      }
      throw error;
    }
  },
  { condition: ({ id }, { getState }) => {
    const { favorites, session } = getState();
    return session.user !== null && favorites.status === 'ready' && !favorites.pending[id];
  } }
);
