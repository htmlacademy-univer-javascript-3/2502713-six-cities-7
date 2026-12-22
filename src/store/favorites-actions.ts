import { createAsyncThunk } from '@reduxjs/toolkit';
import type { AxiosInstance } from 'axios';
import { StatusCodes } from 'http-status-codes';
import { ApiRoute, getList, isUnauthorized } from '../services/api';
import { parseOffer } from '../services/offer';
import { dropToken } from '../services/token';
import type { Offer, OfferDetails } from '../types/offer';
import { RequestStatus } from '../types/request';
import { expireSession } from './action';
import type { State } from './reducer';
import {
  selectFavoriteChangeId, selectFavoritePending, selectFavoritesRequestId,
  selectFavoritesStatus, selectHasPendingFavorites, selectUser,
} from './selectors';

type FavoriteChange = { id: string; isFavorite: boolean };
type FavoriteResponse = FavoriteChange & (Offer | OfferDetails);
type FetchMode = 'refresh' | void;

type FavoritesConfig = {
  extra: AxiosInstance;
  state: State;
  rejectValue: number;
};

export const fetchFavorites = createAsyncThunk<Offer[], FetchMode, FavoritesConfig>(
  'favorites/fetch',
  async (_, { extra: api, signal, requestId, getState, dispatch }) => {
    try {
      return await getList(api, ApiRoute.Favorites, signal, parseOffer);
    } catch (error) {
      if (isUnauthorized(error) && selectFavoritesRequestId(getState()) === requestId) {
        dropToken();
        dispatch(expireSession());
      }
      throw error;
    }
  },
  { condition: (mode, { getState }) => {
    const state = getState();
    const status = selectFavoritesStatus(state);
    return selectUser(state) !== null && status !== RequestStatus.Loading && !selectHasPendingFavorites(state)
      && (mode === 'refresh' || status !== RequestStatus.Ready);
  } }
);

export const changeFavorite = createAsyncThunk<Offer, FavoriteChange, FavoritesConfig>(
  'favorites/change',
  async ({ id, isFavorite }, { extra: api, signal, requestId, getState, dispatch, rejectWithValue }) => {
    try {
      const { data } = await api.post<FavoriteResponse>(
        `${ApiRoute.Favorites}/${encodeURIComponent(id)}/${Number(isFavorite)}`, undefined, { signal }
      );
      if (data?.id !== id || data.isFavorite !== isFavorite) {
        throw new Error('Unexpected bookmark response.');
      }
      const previewImage = 'previewImage' in data ? data.previewImage : data.images?.[0];
      return parseOffer({ ...data, previewImage });
    } catch (error) {
      if (isUnauthorized(error) && selectFavoriteChangeId(getState(), id) === requestId) {
        dropToken();
        dispatch(expireSession());
        return rejectWithValue(StatusCodes.UNAUTHORIZED);
      }
      throw error;
    }
  },
  { condition: ({ id }, { getState }) => {
    const state = getState();
    return selectUser(state) !== null && selectFavoritesStatus(state) === RequestStatus.Ready && !selectFavoritePending(state, id);
  } }
);
