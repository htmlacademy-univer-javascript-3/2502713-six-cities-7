import { createSelector } from '@reduxjs/toolkit';
import type { City } from '../cities';
import { AuthorizationStatus, SessionStatus } from '../types/auth';
import type { Offer } from '../types/offer';
import { RequestStatus } from '../types/request';
import type { State } from './reducer';
import { favoritesAdapter } from './favorites-adapter';

export function selectAuthorizationStatus({ session }: State) {
  if (session.checkStatus === SessionStatus.Unknown || session.checkStatus === SessionStatus.Error) {
    return session.checkStatus;
  }
  return session.user ? AuthorizationStatus.Authorized : AuthorizationStatus.Guest;
}

export const selectSessionExpired = (state: State) => state.session.checkStatus === SessionStatus.Expired;
export const selectUser = (state: State) => state.session.user;
export const selectAuthRequestPending = (state: State) => state.session.requestPending;

export const selectCity = (state: State) => state.catalog.city;
const selectOffers = (state: State) => state.catalog.offers;
export const selectOffersStatus = (state: State) => state.catalog.status;
export function selectOfferPage({ offerPage }: State, id: string | undefined) {
  const offerId = offerPage?.status === RequestStatus.Ready ? offerPage.data.offer.id : offerPage?.id;
  return offerId === id ? offerPage : null;
}

export const selectCityOffers = createSelector(
  [selectOffers, selectCity],
  (offers, city) => offers.filter((offer) => offer.city.name === city)
);

const favoritesSelectors = favoritesAdapter.getSelectors((state: State) => state.favorites);
const selectFavoriteOffers = favoritesSelectors.selectAll;
export const selectFavoritesStatus = (state: State) => state.favorites.status;
export const selectIsFavorite = (state: State, id: string) => Boolean(favoritesSelectors.selectById(state, id));
export const selectFavoritesRequestId = (state: State) => state.favorites.requestId;
export const selectFavoriteChangeId = (state: State, id: string) => state.favorites.pending[id];
export const selectFavoritePending = (state: State, id: string) => Boolean(selectFavoriteChangeId(state, id));
export const selectHasPendingFavorites = (state: State) => Object.keys(state.favorites.pending).length > 0;

export const selectFavoritesCount = createSelector(
  [selectFavoritesStatus, favoritesSelectors.selectTotal],
  (status, total) => status === RequestStatus.Ready ? total : undefined
);

export const selectFavoritesByCity = createSelector([selectFavoriteOffers], (offers) => {
  const groups = new Map<City, Offer[]>();
  for (const offer of offers) {
    const city = offer.city.name;
    const group = groups.get(city);
    if (group) {
      group.push(offer);
    } else {
      groups.set(city, [offer]);
    }
  }
  return Array.from(groups);
});
