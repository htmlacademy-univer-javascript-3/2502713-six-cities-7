import { createEntityAdapter } from '@reduxjs/toolkit';
import type { Offer } from '../types/offer';

export const favoritesAdapter = createEntityAdapter<Offer>();
