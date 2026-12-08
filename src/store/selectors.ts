import { createSelector } from '@reduxjs/toolkit';
import type { State } from './reducer';

export const selectAuthorizationStatus = (state: State) => state.authorizationStatus;
export const selectUser = (state: State) => state.user;
export const selectAuthRequestPending = (state: State) => state.authRequestPending;

export const selectCity = (state: State) => state.city;
export const selectOffers = (state: State) => state.offers;
export const selectOffersStatus = (state: State) => state.offersStatus;
export const selectOfferPage = (state: State) => state.offerPage;

export const selectCityOffers = createSelector(
  [selectOffers, selectCity],
  (offers, city) => offers.filter((offer) => offer.city.name === city)
);

export const selectFavoriteOffers = createSelector(
  [selectOffers],
  (offers) => offers.filter((offer) => offer.isFavorite)
);
