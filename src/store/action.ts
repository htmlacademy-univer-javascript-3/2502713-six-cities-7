import { createAction } from '@reduxjs/toolkit';
import type { City } from '../cities';

export const changeCity = createAction<City>('offers/changeCity');
