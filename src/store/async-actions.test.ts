import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { createAPI } from '../services/api';
import { getDetails, offers, profile, review, stubLocalStorage } from '../test-data';
import { setAuthorization } from './action';
import { checkAuthorization, fetchOfferPage, fetchOffers, login, logout, postReview } from './api-actions';
import { changeFavorite, fetchFavorites } from './favorites-actions';
import { createAppStore } from './index';
import { selectAuthorizationStatus } from './selectors';

function setup() {
  const api = axios.create();
  const server = new MockAdapter(api);
  return { server, store: createAppStore(api) };
}

describe('Offer requests', () => {
  it('loads the catalog once for concurrent requests', async () => {
    const { server, store } = setup();
    server.onGet('/offers').reply(200, offers);
    const first = store.dispatch(fetchOffers());
    expect(store.getState().catalog.status).toBe('loading');
    const duplicate = await store.dispatch(fetchOffers());
    expect(duplicate.meta).toMatchObject({ condition: true });
    expect(await first).toMatchObject({ type: fetchOffers.fulfilled.type, payload: offers });
    expect(server.history.get).toHaveLength(1);
  });

  it('allows retry after a network failure', async () => {
    const { server, store } = setup();
    server.onGet('/offers').networkErrorOnce();
    server.onGet('/offers').reply(200, []);
    expect((await store.dispatch(fetchOffers())).type).toBe(fetchOffers.rejected.type);
    expect(await store.dispatch(fetchOffers()).unwrap()).toEqual([]);
  });

  it('keeps bookmark membership out of catalog and offer page data', async () => {
    const { server, store } = setup();
    const [offer, nearby] = offers;
    server.onGet('/offers').reply(200, [{ ...offer, isFavorite: true }]);
    server.onGet('/offers/a').reply(200, { ...getDetails(offer), isFavorite: false });
    server.onGet('/offers/a/nearby').reply(200, [{ ...nearby, isFavorite: true }]);
    server.onGet('/comments/a').reply(200, []);
    await store.dispatch(fetchOffers()).unwrap();
    await store.dispatch(fetchOfferPage(offer.id)).unwrap();
    expect(store.getState().catalog.offers).toEqual([offer]);
    expect(store.getState().offerPage).toEqual({
      status: 'ready', data: { offer: getDetails(offer), nearbyOffers: [nearby], reviews: [] },
    });
  });

  it('encodes the offer id and combines details, reviews and at most three nearby offers', async () => {
    const { server, store } = setup();
    const offer = { ...getDetails(offers[0]), id: 'a/b' };
    server.onGet('/offers/a%2Fb').reply(200, offer);
    server.onGet('/comments/a%2Fb').reply(200, [review]);
    server.onGet('/offers/a%2Fb/nearby').reply(200, offers.slice(1));
    const data = await store.dispatch(fetchOfferPage(offer.id)).unwrap();
    expect(data).toEqual({ offer, reviews: [review], nearbyOffers: offers.slice(1, 4) });
  });

  it('handles empty comments and nearby responses without hiding the offer', async () => {
    const { server, store } = setup();
    const offer = getDetails(offers[0]);
    server.onGet('/offers/a').reply(200, offer);
    server.onGet('/comments/a').reply(200, null);
    server.onGet('/offers/a/nearby').reply(204);
    expect(await store.dispatch(fetchOfferPage(offer.id)).unwrap()).toEqual({ offer, reviews: [], nearbyOffers: [] });
  });

  it('rejects empty offer details without requesting related resources', async () => {
    const { server, store } = setup();
    server.onGet('/offers/a').reply(204);
    await expect(store.dispatch(fetchOfferPage('a')).unwrap()).rejects.toBe(404);
    expect(server.history.get).toHaveLength(1);
  });

  it('returns the HTTP status and skips dependent requests if details are missing', async () => {
    const { server, store } = setup();
    server.onGet('/offers/missing').reply(404);
    const result = await store.dispatch(fetchOfferPage('missing'));
    expect(result).toMatchObject({ type: fetchOfferPage.rejected.type, payload: 404 });
    expect(server.history.get).toHaveLength(1);
  });

  it('does not report the offer as missing when a related request fails', async () => {
    const { server, store } = setup();
    server.onGet('/offers/a').reply(200, getDetails(offers[0]));
    server.onGet('/comments/a').reply(404);
    server.onGet('/offers/a/nearby').reply(200, []);
    const result = await store.dispatch(fetchOfferPage('a'));
    expect(result.type).toBe(fetchOfferPage.rejected.type);
    expect(result.payload).toBeUndefined();
  });

  it('posts the draft and returns the review assigned by the server', async () => {
    const { server, store } = setup();
    const draft = { comment: review.comment, rating: review.rating };
    server.onPost('/comments/a', draft).reply(201, review);
    expect(await store.dispatch(postReview({ offerId: 'a', draft })).unwrap()).toEqual(review);
  });

  it('rejects unsuccessful review submissions', async () => {
    const { server, store } = setup();
    server.onPost('/comments/a').reply(400);
    const result = await store.dispatch(postReview({ offerId: 'a', draft: { rating: 1, comment: '' } }));
    expect(result.type).toBe(postReview.rejected.type);
  });

  it('rejects a malformed review before it reaches the review list', async () => {
    const { server, store } = setup();
    const draft = { comment: 'x'.repeat(50), rating: 5 };
    server.onPost('/comments/a', draft).reply(201, { ...review, ...draft, date: null });
    await expect(store.dispatch(postReview({ offerId: 'a', draft })).unwrap()).rejects.toMatchObject({ message: 'Invalid review.' });
  });
});

describe('Favorite requests', () => {
  const [offer, saved] = offers;
  const add = { id: offer.id, isFavorite: true };

  it('skips requests from guests', async () => {
    const { server, store } = setup();
    store.dispatch(setAuthorization(null));
    expect((await store.dispatch(fetchFavorites())).meta).toMatchObject({ condition: true });
    expect((await store.dispatch(changeFavorite(add))).meta).toMatchObject({ condition: true });
    expect(server.history.get).toHaveLength(0);
    expect(server.history.post).toHaveLength(0);
  });

  it('retries failed loads and reuses the saved list once ready', async () => {
    const { server, store } = setup();
    store.dispatch(setAuthorization(profile));
    server.onGet('/favorite').replyOnce(500);
    server.onGet('/favorite').reply(200, [saved]);
    expect((await store.dispatch(fetchFavorites())).type).toBe(fetchFavorites.rejected.type);
    expect(await store.dispatch(fetchFavorites()).unwrap()).toEqual([saved]);
    expect((await store.dispatch(fetchFavorites())).meta).toMatchObject({ condition: true });
    expect(server.history.get).toHaveLength(2);
  });

  it('can refresh the cached list and skips duplicate requests during a refresh', async () => {
    const { server, store } = setup();
    store.dispatch(setAuthorization(profile));
    server.onGet('/favorite').replyOnce(200, [saved]);
    server.onGet('/favorite').reply(200, []);
    await store.dispatch(fetchFavorites()).unwrap();
    const refresh = store.dispatch(fetchFavorites('refresh'));
    const duplicate = await store.dispatch(fetchFavorites('refresh'));
    expect(duplicate.meta).toMatchObject({ condition: true });
    expect(await refresh.unwrap()).toEqual([]);
    expect(store.getState().favorites.ids).toEqual([]);
    expect(server.history.get).toHaveLength(2);
  });

  it('uses the requested status, falls back to the first image and skips duplicate changes', async () => {
    const { server, store } = setup();
    store.dispatch(setAuthorization(profile));
    server.onGet('/favorite').reply(200, []);
    await store.dispatch(fetchFavorites()).unwrap();
    server.onPost('/favorite/a/1').reply(201, { ...getDetails(offer), isFavorite: true });
    server.onPost('/favorite/a/0').reply(200, { ...offer, isFavorite: false });
    const first = store.dispatch(changeFavorite(add));
    const duplicate = store.dispatch(changeFavorite(add));
    const refresh = store.dispatch(fetchFavorites('refresh'));
    expect((await duplicate).meta).toMatchObject({ condition: true });
    expect((await refresh).meta).toMatchObject({ condition: true });
    expect(await first.unwrap()).toEqual(offer);
    expect(store.getState().favorites.entities[offer.id]).toEqual(offer);
    expect(await store.dispatch(changeFavorite({ id: offer.id, isFavorite: false })).unwrap()).toEqual(offer);
    expect(server.history.post).toHaveLength(2);
  });

  it.each([
    { ...offer, id: 'wrong', isFavorite: true },
    { ...offer, isFavorite: false },
  ])('keeps the previous saved list if the server did not confirm the requested change', async (response) => {
    const { server, store } = setup();
    store.dispatch(setAuthorization(profile));
    server.onGet('/favorite').reply(200, [saved]);
    await store.dispatch(fetchFavorites()).unwrap();
    server.onPost('/favorite/a/1').reply(201, response);
    await expect(store.dispatch(changeFavorite(add)).unwrap()).rejects.toMatchObject({ message: 'Unexpected bookmark response.' });
    expect(store.getState().favorites.ids).toEqual([saved.id]);
    expect(store.getState().favorites.pending).toEqual({});
  });

  it('allows retry after a failed change', async () => {
    const { server, store } = setup();
    store.dispatch(setAuthorization(profile));
    server.onGet('/favorite').reply(200, []);
    await store.dispatch(fetchFavorites()).unwrap();
    server.onPost('/favorite/a/1').networkErrorOnce();
    server.onPost('/favorite/a/1').reply(201, { ...offer, isFavorite: true });
    expect((await store.dispatch(changeFavorite(add))).type).toBe(changeFavorite.rejected.type);
    expect((await store.dispatch(changeFavorite(add))).type).toBe(changeFavorite.fulfilled.type);
  });
});

describe('Session requests', () => {
  const credentials = { email: profile.email, password: 'pass123' };
  const account = { ...profile, token: 'test-token' };
  const api = createAPI();
  const server = new MockAdapter(api);

  beforeEach(() => {
    server.reset();
    stubLocalStorage();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('starts in guest mode without contacting the login endpoint when there is no token', async () => {
    const store = createAppStore(api);
    await store.dispatch(checkAuthorization()).unwrap();
    expect(selectAuthorizationStatus(store.getState())).toBe('guest');
    expect(server.history.get).toHaveLength(0);
  });

  it('loads public offers as a guest when the browser denies storage access', async () => {
    vi.stubGlobal('localStorage', {
      getItem() {
        throw new DOMException('Storage access denied', 'SecurityError');
      },
    });
    server.onGet('/offers').reply(200, offers);
    const store = createAppStore(api);
    await store.dispatch(checkAuthorization()).unwrap();
    expect(selectAuthorizationStatus(store.getState())).toBe('guest');
    expect(await store.dispatch(fetchOffers()).unwrap()).toEqual(offers);
    expect(server.history.get[0].headers?.['X-Token']).toBeUndefined();
  });

  it('rejects invalid profile data before saving the session', async () => {
    server.onPost('/login').reply(200, { ...account, email: {} });
    const store = createAppStore(api);
    await expect(store.dispatch(login(credentials)).unwrap()).rejects.toMatchObject({ message: 'Missing account information.' });
    expect(localStorage.getItem('six-cities-token')).toBeNull();
    expect(store.getState().session.user).toBeNull();
  });

  it('returns a readable validation message when the server sends a non-text error', async () => {
    server.onPost('/login').reply(400, { message: { error: 'Invalid email' } });
    const store = createAppStore(api);
    await expect(store.dispatch(login(credentials)).unwrap()).rejects.toBe('Check your email and password.');
  });

  it('ignores a late 401 for a review from a previous session', async () => {
    const store = createAppStore(api);
    store.dispatch(setAuthorization(profile));
    server.onPost('/comments/a').reply(401);
    const request = store.dispatch(postReview({ offerId: 'a', draft: { rating: 4, comment: 'x'.repeat(50) } }));
    const nextProfile = { ...profile, email: 'next@example.com' };
    localStorage.setItem('six-cities-token', 'next-token');
    store.dispatch(setAuthorization(nextProfile));
    expect((await request).type).toBe(postReview.rejected.type);
    expect(store.getState().session.user).toEqual(nextProfile);
    expect(localStorage.getItem('six-cities-token')).toBe('next-token');
  });

  it('clears private data on an expired session when loading favorites', async () => {
    const store = createAppStore(api);
    store.dispatch(setAuthorization(profile));
    localStorage.setItem('six-cities-token', account.token);
    server.onGet('/favorite').replyOnce(200, [offers[1]]);
    server.onGet('/favorite').reply(401);
    await store.dispatch(fetchFavorites()).unwrap();
    expect(store.getState().favorites.ids).toHaveLength(1);
    await store.dispatch(fetchFavorites('refresh'));
    expect(selectAuthorizationStatus(store.getState())).toBe('guest');
    expect(store.getState().favorites.ids).toEqual([]);
    expect(localStorage.getItem('six-cities-token')).toBeNull();
  });

  it('saves the login token, restores the profile and uses the token until logout', async () => {
    server.onPost('/login', credentials).reply(200, account);
    server.onGet('/login').reply(200, account);
    server.onDelete('/logout').reply(204);
    const store = createAppStore(api);
    await store.dispatch(login(credentials)).unwrap();
    expect(localStorage.getItem('six-cities-token')).toBe(account.token);
    expect(store.getState().session.user).toEqual(profile);

    const nextStore = createAppStore(api);
    await nextStore.dispatch(checkAuthorization()).unwrap();
    expect(server.history.get[0].headers?.['X-Token']).toBe(account.token);
    expect(selectAuthorizationStatus(nextStore.getState())).toBe('authorized');
    expect(nextStore.getState().session.user).toEqual(profile);
    await nextStore.dispatch(logout()).unwrap();
    expect(server.history.delete[0].headers?.['X-Token']).toBe(account.token);
    expect(localStorage.getItem('six-cities-token')).toBeNull();
    expect(selectAuthorizationStatus(nextStore.getState())).toBe('guest');
    expect(nextStore.getState().session.user).toBeNull();
  });

  it('keeps the session on a network failure and clears an expired token on 401', async () => {
    const store = createAppStore(api);
    localStorage.setItem('six-cities-token', account.token);
    server.onGet('/login').networkErrorOnce();
    server.onGet('/login').reply(401);
    expect((await store.dispatch(checkAuthorization())).type).toBe(checkAuthorization.rejected.type);
    expect(localStorage.getItem('six-cities-token')).toBe(account.token);
    await store.dispatch(checkAuthorization()).unwrap();
    expect(localStorage.getItem('six-cities-token')).toBeNull();
    expect(selectAuthorizationStatus(store.getState())).toBe('guest');
  });

  it('exposes a login validation error and leaves storage empty', async () => {
    server.onPost('/login').reply(400, { message: 'Invalid credentials.' });
    const store = createAppStore(api);
    await expect(store.dispatch(login(credentials)).unwrap()).rejects.toBe('Invalid credentials.');
    expect(localStorage.getItem('six-cities-token')).toBeNull();
    expect(store.getState().session.requestPending).toBe(false);
  });
});
