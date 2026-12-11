import { createSelector } from '@reduxjs/toolkit';
import type { City } from '../cities';
import type { Offer } from '../types/offer';
import type { State } from './reducer';

export const selectAuthorizationStatus = (state: State) => state.session.status;
export const selectUser = (state: State) => state.session.user;
export const selectAuthRequestPending = (state: State) => state.session.requestPending;

export const selectCity = (state: State) => state.catalog.city;
export const selectOffers = (state: State) => state.catalog.offers;
export const selectOffersStatus = (state: State) => state.catalog.status;
export const selectOfferPage = (state: State) => state.offerPage;

export const selectCityOffers = createSelector(
  [selectOffers, selectCity],
  (offers, city) => offers.filter((offer) => offer.city.name === city)
);

export const selectFavoriteOffers = createSelector(
  [selectOffers],
  (offers) => offers.filter((offer) => offer.isFavorite)
);

export const selectFavoritesCount = createSelector(
  [selectOffersStatus, selectFavoriteOffers],
  (status, favorites) => status === 'ready' ? favorites.length : undefined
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
