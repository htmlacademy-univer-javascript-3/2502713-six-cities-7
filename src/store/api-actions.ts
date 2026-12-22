import { createAsyncThunk } from '@reduxjs/toolkit';
import { isAxiosError } from 'axios';
import type { AxiosInstance } from 'axios';
import { StatusCodes } from 'http-status-codes';
import { ApiRoute, getList, isUnauthorized } from '../services/api';
import { parseOffer, parseOfferDetails, parseReview } from '../services/offer';
import { dropToken, getToken, saveToken } from '../services/token';
import type { AuthCredentials, AuthInfo } from '../types/auth';
import type { Offer, OfferDetails, OfferPageData, Review, ReviewDraft } from '../types/offer';
import { RequestStatus } from '../types/request';
import type { State } from './reducer';
import { selectOffersStatus, selectUser } from './selectors';
import { expireSession, setAuthorization } from './action';

const MAX_NEARBY_OFFERS = 3;

type ApiConfig = { extra: AxiosInstance; state: State };
type ReviewRequest = { offerId: string; draft: ReviewDraft };

function acceptSession({ token, ...user }: AuthInfo) {
  if (typeof token !== 'string' || !token.trim() || typeof user.email !== 'string' || !user.email.trim()) {
    throw new Error('Missing account information.');
  }
  saveToken(token);
  return setAuthorization(user);
}

export const checkAuthorization = createAsyncThunk<void, void, ApiConfig>(
  'user/checkAuthorization',
  async (_, { extra: api, dispatch }) => {
    if (!getToken()) {
      dispatch(setAuthorization(null));
      return;
    }
    try {
      const { data } = await api.get<AuthInfo>(ApiRoute.Login);
      dispatch(acceptSession(data));
    } catch (error) {
      if (!isUnauthorized(error)) {
        throw error;
      }
      dropToken();
      dispatch(setAuthorization(null));
    }
  }
);

export const fetchOffers = createAsyncThunk<Offer[], void, ApiConfig>(
  'offers/fetch',
  (_, { extra: api, signal }) => getList(api, ApiRoute.Offers, signal, parseOffer),
  { condition: (_, { getState }) => selectOffersStatus(getState()) !== RequestStatus.Loading }
);

export const login = createAsyncThunk<void, AuthCredentials, ApiConfig & { rejectValue: string }>(
  'user/login',
  async (credentials, { extra: api, dispatch, rejectWithValue }) => {
    try {
      const { data } = await api.post<AuthInfo>(ApiRoute.Login, credentials);
      dispatch(acceptSession(data));
    } catch (error) {
      if (isAxiosError<{ message?: unknown }>(error) && error.response?.status === StatusCodes.BAD_REQUEST) {
        const message = error.response.data?.message;
        return rejectWithValue(typeof message === 'string' && message.trim() ? message : 'Check your email and password.');
      }
      throw error;
    }
  }
);

export const logout = createAsyncThunk<void, void, ApiConfig>(
  'user/logout',
  async (_, { extra: api, dispatch }) => {
    try {
      await api.delete(ApiRoute.Logout);
    } catch (error) {
      if (!isUnauthorized(error)) {
        throw error;
      }
    }
    dropToken();
    dispatch(setAuthorization(null));
  }
);

export const fetchOfferPage = createAsyncThunk<OfferPageData, string, ApiConfig & { rejectValue: number }>(
  'offers/fetchPage',
  async (id, { extra: api, signal, rejectWithValue }) => {
    const encodedId = encodeURIComponent(id);
    const offerPath = `${ApiRoute.Offers}/${encodedId}`;
    let offer: OfferDetails;
    try {
      const { data } = await api.get<OfferDetails>(offerPath, { signal });
      if (!data) {
        return rejectWithValue(StatusCodes.NOT_FOUND);
      }
      if (data.id !== id) {
        throw new Error('Unexpected offer id.');
      }
      offer = parseOfferDetails(data);
    } catch (error) {
      if (isAxiosError(error) && error.response) {
        return rejectWithValue(error.response.status);
      }
      throw error;
    }
    const [reviews, nearby] = await Promise.all([
      getList(api, `${ApiRoute.Comments}/${encodedId}`, signal, parseReview),
      getList(api, `${offerPath}${ApiRoute.Nearby}`, signal, parseOffer),
    ]);
    return { offer, reviews, nearbyOffers: nearby.slice(0, MAX_NEARBY_OFFERS) };
  }
);

export const postReview = createAsyncThunk<Review, ReviewRequest, ApiConfig>(
  'reviews/post',
  async ({ offerId, draft }, { extra: api, getState, dispatch, signal }) => {
    const user = selectUser(getState());
    try {
      const { data } = await api.post<Review>(`${ApiRoute.Comments}/${encodeURIComponent(offerId)}`, draft, { signal });
      return parseReview(data);
    } catch (error) {
      if (isUnauthorized(error) && user && user === selectUser(getState())) {
        dropToken();
        dispatch(expireSession());
      }
      throw error;
    }
  }
);
