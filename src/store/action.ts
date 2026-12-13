import { createAction } from '@reduxjs/toolkit';
import type { City } from '../cities';
import type { UserProfile } from '../types/auth';

export const changeCity = createAction<City>('offers/changeCity');
export const setAuthorization = createAction<UserProfile | null>('user/setAuthorization');
export const expireSession = createAction('user/expireSession');
