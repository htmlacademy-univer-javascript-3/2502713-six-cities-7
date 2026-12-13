import { offers, profile } from '../test-data';
import { setAuthorization } from './action';
import { changeFavorite, fetchFavorites } from './favorites-actions';
import { favoritesReducer } from './favorites-reducer';

describe('Favorites reducer', () => {
  const [offer, saved] = offers;
  const add = { id: offer.id, isFavorite: true };
  const remove = { id: saved.id, isFavorite: false };
  const loading = favoritesReducer(undefined, fetchFavorites.pending('list'));
  const ready = favoritesReducer(loading, fetchFavorites.fulfilled([saved], 'list'));

  it('indexes the saved offers by id after loading', () => {
    expect(loading).toMatchObject({ status: 'loading', requestId: 'list' });
    expect(ready).toEqual({
      ids: [saved.id], entities: { [saved.id]: saved }, status: 'ready', requestId: null, pending: {},
    });
  });

  it('only accepts responses for the active list request', () => {
    expect(favoritesReducer(loading, fetchFavorites.fulfilled([], 'old'))).toBe(loading);
    expect(favoritesReducer(loading, fetchFavorites.rejected(null, 'old'))).toBe(loading);
    expect(favoritesReducer(loading, fetchFavorites.rejected(null, 'list'))).toMatchObject({
      status: 'error', requestId: null,
    });
  });

  it('tracks concurrent changes independently and applies the server responses', () => {
    const adding = favoritesReducer(ready, changeFavorite.pending('add', add));
    const both = favoritesReducer(adding, changeFavorite.pending('remove', remove));
    expect(both.pending).toEqual({ [offer.id]: 'add', [saved.id]: 'remove' });
    expect(both.ids).toEqual([saved.id]);
    const removed = favoritesReducer(both, changeFavorite.fulfilled({ ...saved, ...remove }, 'remove', remove));
    expect(removed.ids).toEqual([]);
    expect(removed.pending).toEqual({ [offer.id]: 'add' });
    const added = favoritesReducer(removed, changeFavorite.fulfilled({ ...offer, ...add }, 'add', add));
    expect(added.entities).toEqual({ [offer.id]: { ...offer, isFavorite: true } });
    expect(added.pending).toEqual({});
  });

  it('keeps saved offers on failure and ignores stale changes', () => {
    const pending = favoritesReducer(ready, changeFavorite.pending('remove', remove));
    expect(favoritesReducer(pending, changeFavorite.rejected(null, 'old', remove))).toBe(pending);
    expect(favoritesReducer(pending, changeFavorite.fulfilled({ ...saved, ...remove }, 'old', remove))).toBe(pending);
    expect(favoritesReducer(pending, changeFavorite.rejected(null, 'remove', remove))).toEqual(ready);
  });

  it('discards the previous session and its pending changes', () => {
    const pending = favoritesReducer(ready, changeFavorite.pending('add', add));
    const cleared = favoritesReducer(pending, setAuthorization(null));
    expect(cleared).toEqual(favoritesReducer.getInitialState());
    const next = favoritesReducer(cleared, setAuthorization(profile));
    expect(favoritesReducer(next, changeFavorite.fulfilled({ ...offer, ...add }, 'add', add))).toBe(next);
  });
});
