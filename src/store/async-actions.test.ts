import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { getDetails, offers, profile, review } from '../test-data';
import { setAuthorization } from './action';
import { fetchOfferPage, fetchOffers, postReview } from './api-actions';
import { changeFavorite, fetchFavorites } from './favorites-actions';
import { createAppStore } from './index';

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

  it('encodes the offer id and combines details, reviews and at most three nearby offers', async () => {
    const { server, store } = setup();
    const offer = { ...getDetails(offers[0]), id: 'a/b' };
    server.onGet('/offers/a%2Fb').reply(200, offer);
    server.onGet('/comments/a%2Fb').reply(200, [review]);
    server.onGet('/offers/a%2Fb/nearby').reply(200, offers.slice(1));
    const data = await store.dispatch(fetchOfferPage(offer.id)).unwrap();
    expect(data).toEqual({ offer, reviews: [review], nearbyOffers: offers.slice(1, 4) });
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

  it('uses the requested status, falls back to the first image and skips duplicate changes', async () => {
    const { server, store } = setup();
    store.dispatch(setAuthorization(profile));
    server.onGet('/favorite').reply(200, []);
    await store.dispatch(fetchFavorites()).unwrap();
    server.onPost('/favorite/a/1').reply(201, { ...getDetails(offer), isFavorite: true });
    server.onPost('/favorite/a/0').reply(200, offer);
    const first = store.dispatch(changeFavorite(add));
    expect((await store.dispatch(changeFavorite(add))).meta).toMatchObject({ condition: true });
    expect(await first.unwrap()).toMatchObject({ ...offer, isFavorite: true });
    expect(await store.dispatch(changeFavorite({ id: offer.id, isFavorite: false })).unwrap()).toEqual(offer);
    expect(server.history.post).toHaveLength(2);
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
