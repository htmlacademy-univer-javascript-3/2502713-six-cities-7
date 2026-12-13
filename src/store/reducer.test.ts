import { offers, profile } from '../test-data';
import { changeCity, expireSession, setAuthorization } from './action';
import { checkAuthorization, fetchOffers, login, logout } from './api-actions';
import { catalogReducer } from './catalog-reducer';
import { reducer } from './reducer';
import { sessionReducer } from './session-reducer';

const credentials = { email: profile.email, password: 'pass123' };
const unknown = { type: 'unknown' };

describe('Root reducer', () => {
  it('initializes every domain and preserves the state for unknown actions', () => {
    const initial = reducer(undefined, unknown);
    expect(initial).toEqual({
      session: { checkStatus: 'unknown', user: null, requestPending: false },
      catalog: { city: 'Paris', offers: [], status: 'idle', requestId: null },
      favorites: { ids: [], entities: {}, status: 'idle', requestId: null, pending: {} },
      offerPage: null,
    });
    const state = reducer(initial, changeCity('Hamburg'));
    expect(reducer(state, unknown)).toBe(state);
    expect(state.session).toBe(initial.session);
    expect(state.favorites).toBe(initial.favorites);
  });
});

describe('Session reducer', () => {
  it('marks a failed check and resets its status on retry', () => {
    const failed = sessionReducer(undefined, checkAuthorization.rejected(null, 'check'));
    expect(failed.checkStatus).toBe('error');
    expect(sessionReducer(failed, checkAuthorization.pending('retry')).checkStatus).toBe('unknown');
  });

  it('stores the signed-in profile and clears it for guests', () => {
    const signedIn = sessionReducer(undefined, setAuthorization(profile));
    expect(signedIn).toEqual({ user: profile, checkStatus: 'ready', requestPending: false });
    expect(sessionReducer(signedIn, setAuthorization(null))).toEqual({
      user: null, checkStatus: 'ready', requestPending: false,
    });
  });

  it('clears the expired profile and dismisses the notice after signing in', () => {
    const active = sessionReducer(undefined, setAuthorization(profile));
    const expired = sessionReducer(active, expireSession());
    expect(expired).toEqual({ checkStatus: 'expired', requestPending: false, user: null });
    expect(sessionReducer(expired, setAuthorization(profile))).toEqual(active);
  });

  it.each([
    [login.pending('in', credentials), login.fulfilled(undefined, 'in', credentials)],
    [login.pending('in', credentials), login.rejected(null, 'in', credentials)],
    [logout.pending('out'), logout.fulfilled(undefined, 'out')],
    [logout.pending('out'), logout.rejected(null, 'out')],
  ])('tracks the pending flag for %o ending with %o', (start, end) => {
    const pending = sessionReducer(undefined, start);
    expect(pending.requestPending).toBe(true);
    expect(sessionReducer(pending, end).requestPending).toBe(false);
  });
});

describe('Catalog reducer', () => {
  const loading = catalogReducer(undefined, fetchOffers.pending('current'));
  const ready = catalogReducer(loading, fetchOffers.fulfilled(offers, 'current'));

  it('loads offers and keeps them when the city changes', () => {
    expect(loading).toEqual({ city: 'Paris', offers: [], status: 'loading', requestId: 'current' });
    expect(ready).toEqual({ city: 'Paris', offers, status: 'ready', requestId: null });
    expect(catalogReducer(ready, changeCity('Brussels'))).toEqual({ ...ready, city: 'Brussels' });
  });

  it('handles failure and ignores stale responses', () => {
    expect(catalogReducer(loading, fetchOffers.rejected(null, 'current'))).toMatchObject({
      status: 'error', requestId: null,
    });
    expect(catalogReducer(loading, fetchOffers.rejected(null, 'old'))).toBe(loading);
    expect(catalogReducer(loading, fetchOffers.fulfilled(offers, 'old'))).toBe(loading);
  });

  it.each([login.fulfilled(undefined, 'in', credentials), logout.fulfilled(undefined, 'out')])(
    'invalidates the catalog while retaining the selected city on $type', (action) => {
      const state = catalogReducer(ready, changeCity('Amsterdam'));
      expect(catalogReducer(state, action)).toEqual({ city: 'Amsterdam', status: 'idle', offers: [], requestId: null });
    }
  );
});
