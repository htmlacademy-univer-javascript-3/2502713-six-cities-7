import { getDetails, offers, review } from '../test-data';
import { fetchOfferPage, postReview } from './api-actions';
import { offerPageReducer } from './offer-page-reducer';

describe('Offer page reducer', () => {
  const offer = getDetails(offers[0]);
  const data = { offer, nearbyOffers: offers.slice(1, 4), reviews: [review] };
  const loading = offerPageReducer(undefined, fetchOfferPage.pending('current', offer.id));
  const ready = offerPageReducer(loading, fetchOfferPage.fulfilled(data, 'current', offer.id));

  it('stores the current offer and ignores late responses', () => {
    expect(loading).toEqual({ id: offer.id, status: 'loading', requestId: 'current' });
    expect(offerPageReducer(loading, fetchOfferPage.fulfilled(data, 'old', offer.id))).toBe(loading);
    expect(offerPageReducer(loading, fetchOfferPage.rejected(null, 'old', offer.id))).toBe(loading);
    expect(ready).toEqual({ id: offer.id, status: 'ready', data });
  });

  it.each([[404, 'not-found'], [500, 'error']] as const)('handles HTTP %i', (code, status) => {
    const failure = fetchOfferPage.rejected(null, 'current', offer.id, code);
    expect(offerPageReducer(loading, failure)).toEqual({ id: offer.id, status });
  });

  it('clears the page when the active request is cancelled', () => {
    const abort = new DOMException('Cancelled', 'AbortError');
    expect(offerPageReducer(loading, fetchOfferPage.rejected(abort, 'current', offer.id))).toBeNull();
  });

  it('prepends reviews once and ignores reviews for other offers', () => {
    const draft = { rating: 4, comment: 'Great location' };
    const newReview = { ...review, ...draft, id: 'new' };
    const action = postReview.fulfilled(newReview, 'post', { offerId: offer.id, draft });
    const updated = offerPageReducer(ready, action);
    expect(updated).toMatchObject({ data: { reviews: [newReview, review] } });
    expect(offerPageReducer(updated, action)).toEqual(updated);
    const other = postReview.fulfilled(newReview, 'other', { offerId: 'other', draft });
    expect(offerPageReducer(ready, other)).toBe(ready);
    expect(offerPageReducer(loading, action)).toBe(loading);
  });
});
