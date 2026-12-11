import { combineReducers } from '@reduxjs/toolkit';
import { catalogReducer } from './catalog-reducer';
import { favoritesReducer } from './favorites-reducer';
import { offerPageReducer } from './offer-page-reducer';
import { sessionReducer } from './session-reducer';

export const reducer = combineReducers({
  session: sessionReducer,
  catalog: catalogReducer,
  favorites: favoritesReducer,
  offerPage: offerPageReducer,
});

export type State = ReturnType<typeof reducer>;
