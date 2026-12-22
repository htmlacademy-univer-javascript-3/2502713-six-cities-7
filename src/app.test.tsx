import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MockAdapter from 'axios-mock-adapter';
import { StrictMode } from 'react';
import { Provider } from 'react-redux';
import App from './app';
import { createAPI } from './services/api';
import { getToken, saveToken } from './services/token';
import { createAppStore } from './store';
import { checkAuthorization, fetchOffers } from './store/api-actions';
import { selectAuthorizationStatus } from './store/selectors';
import { amsterdamOffers, favoriteOffers, getDetails, offers, parisOffers, profile, review, stubLocalStorage } from './test-data';

const api = createAPI();
const server = new MockAdapter(api);
const account = { ...profile, token: 'test-token' };

function renderApp({ isAuthorized = false } = {}) {
  const store = createAppStore(api);
  if (isAuthorized) {
    saveToken(account.token);
  }
  const request = store.dispatch(checkAuthorization());

  render(
    <StrictMode>
      <Provider store={store}>
        <App />
      </Provider>
    </StrictMode>
  );

  return { store, request };
}

async function renderLoadedApp(options: { isAuthorized?: boolean } = {}) {
  const { store, request } = renderApp(options);
  await act(async () => {
    await request;
  });
  return store;
}

describe('Application routing', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    server.reset();
    stubLocalStorage();
    server.onGet('/login').reply(({ headers }) =>
      headers?.['X-Token'] === account.token ? [200, account] : [401]
    );
    server.onGet('/offers').reply(200, offers);
    server.onGet('/favorite').reply(({ headers }) =>
      headers?.['X-Token'] === account.token ? [200, favoriteOffers] : [401]
    );
    offers.forEach((offer) => {
      server.onGet(`/offers/${offer.id}`).reply(200, getDetails(offer));
      server.onGet(`/comments/${offer.id}`).reply(200, offer.id === offers[0].id ? [review] : []);
      server.onGet(`/offers/${offer.id}/nearby`).reply(200,
        offers.filter((other) => other.id !== offer.id && other.city.name === offer.city.name)
      );
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('selects Paris on startup and lists the six cities in order', async () => {
    const { request } = renderApp();
    expect(screen.getByRole('status')).toHaveTextContent('Loading offers');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    await act(async () => {
      await request;
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(server.history.get.map(({ url }) => url)).toEqual(['/offers']);
    expect(screen.getByRole('link', { name: '6 cities logo' })).toHaveClass('header__logo-link--active');
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');

    const cityList = screen.getByRole('region', { name: 'Cities' });
    expect(within(cityList).getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Paris', 'Cologne', 'Brussels', 'Amsterdam', 'Hamburg', 'Dusseldorf',
    ]);
    expect(within(cityList).getByRole('button', { name: 'Paris', pressed: true })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '2 places to stay in Paris' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(parisOffers.length);
    const map = screen.getByRole('region', { name: 'Rental offers map' });
    expect(within(map).getAllByRole('img')).toHaveLength(parisOffers.length);
    parisOffers.forEach((offer) => {
      expect(screen.getByRole('heading', { name: offer.title })).toBeInTheDocument();
      expect(within(map).getByRole('img', { name: offer.title })).toHaveAttribute('src', '/img/pin.svg');
    });
    expect(within(map).getByRole('link', { name: 'OpenStreetMap' })).toBeInTheDocument();
  });

  it('offers a retry after a network error and handles an empty response', async () => {
    server.onGet('/offers').networkError();
    await renderLoadedApp();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load rental offers');
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    expect(screen.queryByText('No places to stay available')).not.toBeInTheDocument();
    server.onGet('/offers').reply(200, []);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No places to stay available')).toBeInTheDocument();
    expect(screen.getByText('We could not find any property available at the moment in Paris')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows the empty city layout when the server returns no response body', async () => {
    server.onGet('/offers').reply(204);
    await renderLoadedApp();
    expect(await screen.findByText('No places to stay available')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Rental offers map' })).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows a recoverable error for a catalog response that is not a list', async () => {
    server.onGet('/offers').reply(200, { message: 'Unavailable' });
    await renderLoadedApp();
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load rental offers');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeEnabled();
  });

  it('lets visitors retry when a card has invalid map coordinates', async () => {
    server.onGet('/offers').reply(200, [{ ...parisOffers[0], location: { latitude: null, longitude: 2, zoom: 13 } }]);
    await renderLoadedApp();
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load rental offers');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    server.onGet('/offers').reply(200, parisOffers);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: '2 places to stay in Paris' })).toBeInTheDocument();
  });

  it.each([
    ['/offers/a', { ...getDetails(offers[0]), host: null }],
    ['/offers/a/nearby', [null]],
    ['/comments/a', [{ ...review, date: 'not a date' }]],
  ] as const)('handles malformed data from %s without crashing the offer page', async (path, response) => {
    window.history.replaceState(null, '', '/offer/a');
    server.onGet(path).reply(200, response);
    await renderLoadedApp();
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load this offer');
    expect(screen.getByRole('link', { name: 'Back to offers' })).toHaveAttribute('href', '/');
    expect(window.location.pathname).toBe('/offer/a');
  });

  it('sorts by price and rating and restores the original order with Popular', async () => {
    const user = userEvent.setup();
    await renderLoadedApp();
    await user.click(screen.getByRole('button', { name: 'Amsterdam' }));

    const [apartment, room, canal, cozy] = amsterdamOffers;
    const cardTitles = () => screen.getAllByRole('article').map((card) => within(card).getByRole('heading').textContent);
    const sortButton = () => screen.getByRole('button', { name: /^Sort by / });
    expect(sortButton()).toHaveAccessibleName('Sort by Popular');
    expect(cardTitles()).toEqual(amsterdamOffers.map((offer) => offer.title));

    const cases = [
      { option: 'Price: low to high', order: [room, apartment, canal, cozy] },
      { option: 'Price: high to low', order: [cozy, canal, apartment, room] },
      { option: 'Top rated first', order: [cozy, apartment, canal, room] },
      { option: 'Popular', order: amsterdamOffers },
    ];

    for (const { option, order } of cases) {
      await user.click(sortButton());
      await user.click(screen.getByRole('button', { name: option }));
      expect(sortButton()).toHaveAccessibleName(`Sort by ${option}`);
      expect(sortButton()).toHaveAttribute('aria-expanded', 'false');
      expect(cardTitles()).toEqual(order.map((offer) => offer.title));
    }
  });

  it('highlights only the marker for the hovered card after sorting and clears it on leave', async () => {
    const user = userEvent.setup();
    await renderLoadedApp();
    await user.click(screen.getByRole('button', { name: 'Sort by Popular' }));
    await user.click(screen.getByRole('button', { name: 'Price: low to high' }));

    const [firstCard, secondCard] = screen.getAllByRole('article');
    const map = within(screen.getByRole('region', { name: 'Rental offers map' }));
    const firstPin = map.getByRole('img', { name: parisOffers[1].title });
    const secondPin = map.getByRole('img', { name: parisOffers[0].title });

    await user.hover(firstCard);
    expect(firstPin).toHaveAttribute('src', '/img/pin-active.svg');
    expect(secondPin).toHaveAttribute('src', '/img/pin.svg');

    await user.hover(secondCard);
    expect(firstPin).toHaveAttribute('src', '/img/pin.svg');
    expect(secondPin).toHaveAttribute('src', '/img/pin-active.svg');

    await user.unhover(secondCard);
    expect(secondPin).toHaveAttribute('src', '/img/pin.svg');
  });

  it('replaces the city results and markers when new offers are loaded', async () => {
    const store = await renderLoadedApp();
    server.onGet('/offers').reply(200, [parisOffers[1], ...amsterdamOffers]);
    await act(async () => {
      await store.dispatch(fetchOffers());
    });

    expect(screen.getByRole('heading', { name: '1 place to stay in Paris' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: parisOffers[1].title })).toBeInTheDocument();
    const map = screen.getByRole('region', { name: 'Rental offers map' });
    expect(within(map).getAllByRole('img')).toHaveLength(1);
    expect(within(map).getByRole('img', { name: parisOffers[1].title })).toBeInTheDocument();
  });

  it('updates the heading, cards and markers when switching cities, including an empty city', async () => {
    const user = userEvent.setup();
    await renderLoadedApp();
    await user.click(screen.getByRole('button', { name: 'Amsterdam' }));

    expect(screen.getByRole('button', { name: 'Amsterdam', pressed: true })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '4 places to stay in Amsterdam' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(amsterdamOffers.length);
    const map = screen.getByRole('region', { name: 'Rental offers map' });
    expect(within(map).getAllByRole('img')).toHaveLength(amsterdamOffers.length);
    amsterdamOffers.forEach((offer) => {
      expect(screen.getByRole('heading', { name: offer.title })).toBeInTheDocument();
      expect(within(map).getByRole('img', { name: offer.title })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Dusseldorf' }));
    expect(screen.getByText('No places to stay available')).toBeInTheDocument();
    expect(screen.getByText('We could not find any property available at the moment in Dusseldorf')).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Rental offers map' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Paris' }));
    expect(screen.getByRole('heading', { name: '2 places to stay in Paris' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(parisOffers.length);
  });

  it.each(['/404', '/offer', '/offer/a/extra', '/favorites/extra'])(
    'renders the fallback page for %s without requesting protected data or an offer', async (path) => {
      window.history.replaceState(null, '', path);
      await renderLoadedApp();
      expect(screen.getByRole('heading', { name: '404 Not Found' })).toBeInTheDocument();
      expect(window.location.pathname).toBe('/404');
      expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
      expect(screen.getByRole('link', { name: 'На главную' })).toHaveAttribute('href', '/');
      expect(server.history.get).toHaveLength(0);
    }
  );

  it('matches an offer by id when the address includes a query and a fragment', async () => {
    window.history.replaceState(null, '', '/offer/a?from=favorites#reviews');
    await renderLoadedApp();
    expect(await screen.findByRole('heading', { level: 1, name: offers[0].title })).toBeInTheDocument();
    expect(server.history.get.map(({ url }) => url)).toContain('/offers/a');
  });

  it('redirects guests from a private URL with a trailing slash before loading saved offers', async () => {
    window.history.replaceState(null, '', '/favorites/?city=Paris');
    await renderLoadedApp();
    expect(window.location.pathname).toBe('/login');
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(server.history.get).toHaveLength(0);
  });

  it('opens the login page by its address', async () => {
    window.history.replaceState(null, '', '/login');
    await renderLoadedApp();

    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  it.each([
    { random: 0, city: 'Paris' },
    { random: 0.21, city: 'Cologne' },
    { random: 0.4, city: 'Brussels' },
    { random: 0.6, city: 'Amsterdam' },
    { random: 0.8, city: 'Hamburg' },
    { random: 0.999, city: 'Dusseldorf' },
  ])('links to $city from the random shortcut on Login', async ({ random, city }) => {
    window.history.replaceState(null, '', '/login');
    const randomCity = vi.spyOn(Math, 'random').mockReturnValue(random);
    await renderLoadedApp();
    randomCity.mockRestore();
    await userEvent.click(screen.getByRole('link', { name: city }));
    expect(window.location.pathname).toBe('/');
    expect(await screen.findByRole('button', { name: city, pressed: true })).toBeInTheDocument();
  });

  it('opens the chosen city from favorites', async () => {
    window.history.replaceState(null, '', '/favorites');
    await renderLoadedApp({ isAuthorized: true });
    await userEvent.click(await screen.findByRole('link', { name: 'Amsterdam' }));
    expect(window.location.pathname).toBe('/');
    expect(await screen.findByRole('heading', { name: '4 places to stay in Amsterdam' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Amsterdam', pressed: true })).toBeInTheDocument();
  });

  it.each([
    ['/login', 'banner'],
    ['/favorites', 'banner'],
    ['/favorites', 'contentinfo'],
  ])('returns home from %s using the logo in the %s', async (path, landmark) => {
    window.history.replaceState(null, '', path);
    await renderLoadedApp({ isAuthorized: path === '/favorites' });
    const section = within(await screen.findByRole(landmark));
    await userEvent.click(section.getByRole('link', { name: '6 cities logo' }));
    expect(window.location.pathname).toBe('/');
    expect(await screen.findByRole('heading', { name: '2 places to stay in Paris' })).toBeInTheDocument();
  });

  it('keeps the profile after a failed sign out and lets the user retry', async () => {
    const user = userEvent.setup();
    server.onDelete('/logout').networkErrorOnce();
    server.onDelete('/logout').reply(204);
    await renderLoadedApp({ isAuthorized: true });
    await user.click(screen.getByRole('button', { name: 'Log Out' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not sign out');
    expect(screen.getByRole('link', { name: `${profile.email} 3` })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Log Out' }));
    expect(await screen.findByRole('link', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(server.history.delete).toHaveLength(2);
  });

  it('restores the count and enables bookmarks after retrying from the header', async () => {
    server.onGet('/favorite').networkError();
    await renderLoadedApp({ isAuthorized: true });
    const card = within(screen.getAllByRole('article')[0]);
    expect(card.getByRole('button', { name: 'To bookmarks' })).toBeDisabled();
    server.onGet('/favorite').reply(200, [{ ...parisOffers[0], isFavorite: true }]);
    await userEvent.click(screen.getByRole('button', { name: 'Retry loading bookmarks' }));
    expect(await screen.findByRole('link', { name: `${profile.email} 1` })).toBeInTheDocument();
    expect(card.getByRole('button', { name: 'In bookmarks', pressed: true })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Retry loading bookmarks' })).not.toBeInTheDocument();
  });

  it('retries the saved list from Favorites without loading the catalog', async () => {
    window.history.replaceState(null, '', '/favorites');
    server.onGet('/favorite').reply(500);
    await renderLoadedApp({ isAuthorized: true });
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load saved offers');
    expect(screen.getByRole('button', { name: 'Log Out' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Retry loading bookmarks' })).not.toBeInTheDocument();
    server.onGet('/favorite').reply(200, [offers[1]]);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('article')).toHaveTextContent(offers[1].title);
    expect(server.history.get.map(({ url }) => url)).toEqual(['/login', '/favorite', '/favorite']);
  });

  it('signs in, uses the token for favorites and signs out of the private page', async () => {
    const user = userEvent.setup();
    const credentials = { email: account.email, password: 'pass123' };
    server.onPost('/login', credentials).reply(200, account);
    server.onDelete('/logout').reply(204);
    server.onGet('/offers').reply(({ headers }) =>
      [200, headers?.['X-Token'] === account.token ? offers : []]
    );
    const store = await renderLoadedApp();
    await user.click(screen.getByRole('link', { name: 'Sign in' }));
    await user.type(screen.getByLabelText('E-mail'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    const profileLink = await screen.findByRole('link', { name: 'traveler@example.com 3' });
    expect(window.location.pathname).toBe('/');
    expect(getToken()).toBe(account.token);
    expect(selectAuthorizationStatus(store.getState())).toBe('authorized');
    await user.click(profileLink);
    expect(screen.getByRole('heading', { name: 'Saved listing' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Log Out' }));

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
    expect(server.history.delete[0].headers?.['X-Token']).toBe(account.token);
    expect(getToken()).toBeNull();
    expect(selectAuthorizationStatus(store.getState())).toBe('guest');
  });

  it('requires a letter and digit, keeps the suggested city and allows retry after rejection', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/login');
    server.onPost('/login').replyOnce(400, { message: 'Invalid credentials.' });
    await renderLoadedApp();
    await user.type(screen.getByLabelText('E-mail'), account.email);
    const password = screen.getByLabelText('Password');
    const submit = screen.getByRole('button', { name: 'Sign in' });
    const shortcut = within(screen.getByRole('main')).getByRole('link');
    const city = shortcut.textContent;
    for (const invalid of ['   ', 'letters', '123456', '!!!!1', 'abc!']) {
      await user.clear(password);
      await user.type(password, invalid);
      await user.click(submit);
      expect(screen.getByRole('alert')).toHaveTextContent('at least one letter and one digit');
      expect(shortcut.textContent).toBe(city);
    }
    expect(server.history.post).toHaveLength(0);
    await user.clear(password);
    await user.type(password, 'pass123');
    await user.click(submit);
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials.');
    expect(submit).toBeEnabled();
    expect(getToken()).toBeNull();
    expect(window.location.pathname).toBe('/login');
  });

  it('waits for the session check and redirects a signed-in visitor from login to home', async () => {
    window.history.replaceState(null, '', '/login');
    const { request } = renderApp({ isAuthorized: true });
    expect(screen.getByRole('status')).toHaveTextContent('Checking sign-in status');
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
    await act(async () => {
      await request;
    });
    expect(window.location.pathname).toBe('/');
    expect(screen.getByRole('button', { name: 'Log Out' })).toBeInTheDocument();
  });

  it('keeps the token on a network error and removes it when a retry returns 401', async () => {
    window.history.replaceState(null, '', '/favorites');
    saveToken('expired-token');
    server.onGet('/login').networkError();
    await renderLoadedApp();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not check your sign-in status');
    expect(getToken()).toBe('expired-token');
    server.onGet('/login').reply(401);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(getToken()).toBeNull();
  });

  it.each(offers)('opens the details for offer $id by its address', async (offer) => {
    window.history.replaceState(null, '', `/offer/${offer.id}`);
    await renderLoadedApp();

    expect(await screen.findByRole('heading', { level: 1, name: offer.title })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    expect(server.history.get.map(({ url }) => url).sort()).toEqual([
      `/offers/${offer.id}`, `/comments/${offer.id}`, `/offers/${offer.id}/nearby`,
    ].sort());
    const details = getDetails(offer);
    expect(screen.getByText(details.description)).toBeInTheDocument();
    expect(screen.getByText(`Max ${details.maxAdults} adults`)).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Your review' })).not.toBeInTheDocument();
    const hasReview = offer.id === offers[0].id;
    expect(screen.getByRole('heading', { name: `Reviews · ${hasReview ? 1 : 0}` })).toBeInTheDocument();
    if (hasReview) {
      expect(screen.getByText(review.comment)).toBeInTheDocument();
    }
    const nearbyCount = Math.min(3, offers.filter((item) => item.city.name === offer.city.name && item.id !== offer.id).length);
    expect(screen.queryAllByRole('article')).toHaveLength(nearbyCount);

    const map = screen.getByRole('region', { name: 'Rental offers map' });
    expect(map).toHaveClass('offer__map');
    expect(within(map).getAllByRole('img')).toHaveLength(nearbyCount + 1);
    expect(within(map).getByRole('img', { name: offer.title })).toHaveAttribute('src', '/img/pin-active.svg');
    screen.queryAllByRole('article').forEach((card) => {
      expect(card).toHaveClass('near-places__card');
      const title = within(card).getByRole('heading').textContent as string;
      expect(within(map).getByRole('img', { name: title })).toHaveAttribute('src', '/img/pin.svg');
    });
  });

  it('keeps only the current pin orange when hovering the first three nearby cards', async () => {
    const user = userEvent.setup();
    const [current, ...nearby] = offers;
    window.history.replaceState(null, '', `/offer/${current.id}`);
    server.onGet(`/offers/${current.id}/nearby`).reply(200, nearby);
    await renderLoadedApp();
    const map = within(await screen.findByRole('region', { name: 'Rental offers map' }));
    const cards = screen.getAllByRole('article');
    expect(cards).toHaveLength(3);
    expect(map.getAllByRole('img')).toHaveLength(4);
    for (const [index, card] of cards.entries()) {
      expect(within(card).getByRole('heading')).toHaveTextContent(nearby[index].title);
      await user.hover(card);
      expect(map.getByRole('img', { name: nearby[index].title })).toHaveAttribute('src', '/img/pin.svg');
      expect(map.getByRole('img', { name: current.title })).toHaveAttribute('src', '/img/pin-active.svg');
    }
  });

  it('still marks the current offer when the server returns no nearby offers', async () => {
    window.history.replaceState(null, '', '/offer/a');
    server.onGet('/offers/a/nearby').reply(200, []);
    await renderLoadedApp();
    const map = within(await screen.findByRole('region', { name: 'Rental offers map' }));
    expect(map.getByRole('img')).toHaveAttribute('src', '/img/pin-active.svg');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('opens an offer from its image and sends a guest to login from its bookmark', async () => {
    const user = userEvent.setup();
    await renderLoadedApp();
    const card = within(screen.getAllByRole('article')[0]);
    await user.click(card.getByRole('img', { name: parisOffers[0].title }));
    const title = await screen.findByRole('heading', { level: 1, name: parisOffers[0].title });
    expect(window.location.pathname).toBe(`/offer/${parisOffers[0].id}`);
    const bookmark = screen.getAllByRole('button', { name: 'To bookmarks' })[0];
    expect(bookmark).toHaveClass('offer__bookmark-button');
    await user.click(bookmark);
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(title).not.toBeInTheDocument();
    expect(server.history.post).toHaveLength(0);
  });

  it('opens the matching offer when its card title is clicked', async () => {
    const user = userEvent.setup();
    await renderLoadedApp();
    await user.click(screen.getByRole('button', { name: 'Amsterdam' }));

    await user.click(within(screen.getByRole('heading', { name: offers[1].title })).getByRole('link'));

    expect(window.location.pathname).toBe(`/offer/${offers[1].id}`);
    expect(await screen.findByRole('heading', { level: 1, name: offers[1].title })).toBeInTheDocument();
    expect(screen.getByText(getDetails(offers[1]).description)).toBeInTheDocument();
  });

  it('resets the comment form when a neighbouring offer is opened', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', `/offer/${offers[0].id}`);
    await renderLoadedApp({ isAuthorized: true });
    await user.type(await screen.findByRole('textbox', { name: 'Your review' }), 'A draft for the first apartment');
    await user.click(screen.getByRole('radio', { name: 'good' }));

    await user.click(within(screen.getByRole('heading', { name: offers[1].title })).getByRole('link'));

    expect(await screen.findByRole('heading', { level: 1, name: offers[1].title })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Your review' })).toHaveValue('');
    expect(screen.getByRole('radio', { name: 'good' })).not.toBeChecked();
    expect(screen.getByRole('heading', { name: 'Reviews · 0' })).toBeInTheDocument();
    expect(screen.queryByText(review.comment)).not.toBeInTheDocument();

    const map = screen.getByRole('region', { name: 'Rental offers map' });
    expect(within(map).getAllByRole('img')).toHaveLength(4);
    expect(within(map).getByRole('img', { name: offers[0].title })).toHaveAttribute('src', '/img/pin.svg');
    expect(within(map).getByRole('img', { name: offers[1].title })).toHaveAttribute('src', '/img/pin-active.svg');
  });

  it('adds the review returned by the server to the current offer after submission', async () => {
    const user = userEvent.setup();
    const offer = offers[0];
    const comment = 'The room was very comfortable and the location was excellent.';
    const draft = { comment, rating: 4 };
    server.onPost(`/comments/${offer.id}`, draft).reply(({ headers }) =>
      headers?.['X-Token'] === account.token ? [201, { ...review, ...draft, id: 'new-review' }] : [401]
    );
    window.history.replaceState(null, '', `/offer/${offer.id}`);
    await renderLoadedApp({ isAuthorized: true });

    const input = await screen.findByRole('textbox', { name: 'Your review' });
    await user.type(input, comment);
    await user.click(screen.getByRole('radio', { name: 'good' }));
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByRole('heading', { name: 'Reviews · 2' })).toBeInTheDocument();
    expect(screen.getByText(comment)).toBeInTheDocument();
    expect(input).toHaveValue('');
    expect(server.history.post).toHaveLength(1);
  });

  it('reports an expired session during review submission and leaves the public offer open', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/offer/a');
    server.onPost('/comments/a').reply(401);
    const store = await renderLoadedApp({ isAuthorized: true });
    await user.click(await screen.findByRole('radio', { name: 'good' }));
    await user.click(screen.getByRole('textbox', { name: 'Your review' }));
    await user.paste('A comfortable and quiet room close to the city centre.');
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Your session has expired');
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(getToken()).toBeNull();
    expect(store.getState().favorites.ids).toEqual([]);
    expect(window.location.pathname).toBe('/offer/a');
    expect(screen.getByRole('heading', { name: 'Reviews · 1' })).toBeInTheDocument();
    expect(server.history.get.filter(({ url }) => url === '/offers/a')).toHaveLength(1);
  });

  it('shows 404 for an offer id missing from the server', async () => {
    window.history.replaceState(null, '', '/offer/missing-offer');
    await renderLoadedApp();

    expect(await screen.findByRole('heading', { name: '404 Not Found' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/404');
  });

  it('keeps the offer address when only its comments return 404', async () => {
    const id = offers[0].id;
    server.onGet(`/comments/${id}`).reply(404);
    window.history.replaceState(null, '', `/offer/${id}`);
    await renderLoadedApp();

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load this offer');
    expect(window.location.pathname).toBe(`/offer/${id}`);
    await userEvent.click(screen.getByRole('link', { name: 'Back to offers' }));
    expect(window.location.pathname).toBe('/');
    expect(await screen.findByRole('heading', { name: '2 places to stay in Paris' })).toBeInTheDocument();
  });

  it('redirects an unauthorized visitor from favorites to login', async () => {
    window.history.replaceState(null, '', '/favorites');
    await renderLoadedApp();

    expect(window.location.pathname).toBe('/login');
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Saved listing' })).not.toBeInTheDocument();
  });

  it('refreshes favorites on entry and groups the latest server list by city', async () => {
    await renderLoadedApp({ isAuthorized: true });
    const savedInParis = { ...parisOffers[0], isFavorite: true };
    server.onGet('/favorite').reply(200, [offers[1], savedInParis]);
    await userEvent.click(screen.getByRole('link', { name: `${profile.email} 3` }));
    expect(await screen.findByRole('link', { name: `${profile.email} 2` })).toBeInTheDocument();
    const groups = screen.getAllByRole('listitem').filter((item) => within(item).queryByRole('article'));
    expect(groups).toHaveLength(2);
    expect(within(groups[0]).getByRole('link', { name: 'Amsterdam' })).toBeInTheDocument();
    expect(within(groups[0]).getByRole('article')).toHaveTextContent(offers[1].title);
    expect(within(groups[1]).getByRole('link', { name: 'Paris' })).toBeInTheDocument();
    expect(within(groups[1]).getByRole('article')).toHaveTextContent(savedInParis.title);
    expect(server.history.get.filter(({ url }) => url === '/favorite')).toHaveLength(2);
  });

  it('waits for a pending bookmark change before refreshing Favorites', async () => {
    const user = userEvent.setup();
    const saved = { ...parisOffers[0], isFavorite: true };
    let finishSaving: () => void;
    const saving = new Promise<void>((resolve) => {
      finishSaving = resolve;
    });
    server.onGet('/favorite').reply(200, []);
    server.onPost(`/favorite/${saved.id}/1`).reply(async () => {
      await saving;
      return [201, saved];
    });
    await renderLoadedApp({ isAuthorized: true });

    await user.click(within(screen.getAllByRole('article')[0]).getByRole('button'));
    await user.click(screen.getByRole('link', { name: `${profile.email} 0` }));
    expect(window.location.pathname).toBe('/favorites');
    expect(screen.getByRole('status')).toHaveTextContent('Loading saved offers');
    expect(screen.queryByText('Nothing yet saved.')).not.toBeInTheDocument();
    expect(server.history.get.filter(({ url }) => url === '/favorite')).toHaveLength(1);

    server.onGet('/favorite').reply(200, [saved]);
    await act(async () => {
      finishSaving();
      await saving;
    });
    expect(await screen.findByRole('article')).toHaveTextContent(saved.title);
    expect(screen.getByRole('link', { name: `${profile.email} 1` })).toBeInTheDocument();
    expect(server.history.get.filter(({ url }) => url === '/favorite')).toHaveLength(2);
  });

  it('opens favorites from the header and navigates to a saved offer for an authorized visitor', async () => {
    const user = userEvent.setup();
    await renderLoadedApp({ isAuthorized: true });

    await user.click(screen.getByRole('link', { name: new RegExp(account.email) }));

    expect(window.location.pathname).toBe('/favorites');
    expect(screen.getByRole('heading', { name: 'Saved listing' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.queryByRole('heading', { name: offers[0].title })).not.toBeInTheDocument();

    await user.click(within(screen.getByRole('heading', { name: offers[1].title })).getByRole('link'));

    expect(window.location.pathname).toBe(`/offer/${offers[1].id}`);
    expect(await screen.findByRole('heading', { level: 1, name: offers[1].title })).toBeInTheDocument();
    expect(screen.getByText(getDetails(offers[1]).description)).toBeInTheDocument();
  });

  it('sends a guest who clicks a bookmark to login without sending a favorite request', async () => {
    await renderLoadedApp();
    await userEvent.click(within(screen.getAllByRole('article')[0]).getByRole('button'));
    expect(window.location.pathname).toBe('/login');
    expect(server.history.post).toHaveLength(0);
    expect(server.history.get.map(({ url }) => url)).not.toContain('/favorite');
  });

  it('adds a catalog offer, shows it on its details page and removes the last saved offer', async () => {
    const user = userEvent.setup();
    const offer = parisOffers[0];
    server.onGet('/favorite').reply(200, []);
    server.onPost(`/favorite/${offer.id}/1`).reply(201, { ...getDetails(offer), isFavorite: true });
    server.onPost(`/favorite/${offer.id}/0`).reply(200, { ...getDetails(offer), isFavorite: false });
    await renderLoadedApp({ isAuthorized: true });

    await user.click(within(screen.getAllByRole('article')[0]).getByRole('button', { pressed: false }));
    expect(within(screen.getAllByRole('article')[0]).getByRole('button', { pressed: true })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: `${account.email} 1` })).toBeInTheDocument();
    await user.click(within(screen.getByRole('heading', { name: offer.title })).getByRole('link'));
    expect(await screen.findByRole('button', { pressed: true })).toHaveClass('offer__bookmark-button--active');
    server.onGet('/favorite').reply(200, [{ ...offer, isFavorite: true }]);
    await user.click(screen.getByRole('link', { name: `${account.email} 1` }));
    expect(within(screen.getByRole('article')).getByRole('heading')).toHaveTextContent(offer.title);
    await user.click(within(screen.getByRole('article')).getByRole('button', { pressed: true }));
    expect(screen.getByText('Nothing yet saved.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: `${account.email} 0` })).toBeInTheDocument();
    expect(server.history.post.map(({ url }) => url)).toEqual([`/favorite/${offer.id}/1`, `/favorite/${offer.id}/0`]);
    server.history.post.forEach(({ headers }) => expect(headers?.['X-Token']).toBe(account.token));
  });

  it('keeps the bookmark and count on a failed change and allows retry from the offer page', async () => {
    const offer = amsterdamOffers[1];
    window.history.replaceState(null, '', `/offer/${offer.id}`);
    const path = `/favorite/${offer.id}/0`;
    server.onGet('/favorite').reply(200, [offer]);
    server.onPost(path).networkErrorOnce();
    server.onPost(path).reply(200, { ...getDetails(offer), isFavorite: false });
    await renderLoadedApp({ isAuthorized: true });

    const button = await screen.findByRole('button', { name: 'In bookmarks', pressed: true });
    await userEvent.click(button);
    expect(screen.getByRole('alert')).toHaveTextContent('Could not update bookmarks');
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: `${account.email} 1` })).toBeInTheDocument();
    await userEvent.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('link', { name: `${account.email} 0` })).toBeInTheDocument();
  });

  it('shows 404 for an unknown nested address and lets the visitor return home', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/unknown/nested');
    await renderLoadedApp();

    expect(screen.getByRole('heading', { name: '404 Not Found' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'На главную' }));

    expect(window.location.pathname).toBe('/');
    expect(screen.getByText('2 places to stay in Paris')).toBeInTheDocument();
  });

  it('waits for the server when saving a nearby offer and ignores repeated clicks during the request', async () => {
    const [current, nearby] = parisOffers;
    window.history.replaceState(null, '', `/offer/${current.id}`);
    let finishRequest: () => void = () => undefined;
    const response = new Promise<void>((resolve) => {
      finishRequest = resolve;
    });
    server.onPost(`/favorite/${nearby.id}/1`).reply(async () => {
      await response;
      return [201, { ...nearby, isFavorite: true }];
    });
    await renderLoadedApp({ isAuthorized: true });

    const button = within(await screen.findByRole('article')).getByRole('button', { pressed: false });
    await userEvent.dblClick(button);
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('link', { name: `${account.email} 3` })).toBeInTheDocument();
    expect(server.history.post).toHaveLength(1);
    await act(async () => {
      finishRequest();
      await response;
    });
    expect(button).toBeEnabled();
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: `${account.email} 4` })).toBeInTheDocument();
  });

  it('opens login when the server rejects an expired session during a bookmark change', async () => {
    server.onPost(`/favorite/${parisOffers[0].id}/1`).reply(401);
    await renderLoadedApp({ isAuthorized: true });
    await userEvent.click(within(screen.getAllByRole('article')[0]).getByRole('button'));
    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(getToken()).toBeNull();
    expect(window.location.pathname).toBe('/login');
  });

  it('keeps the new page open if an earlier bookmark request returns 401 after navigation', async () => {
    const user = userEvent.setup();
    const [offer] = parisOffers;
    let finishRequest: () => void;
    const response = new Promise<void>((resolve) => {
      finishRequest = resolve;
    });
    server.onPost(`/favorite/${offer.id}/1`).reply(async () => {
      await response;
      return [401];
    });
    await renderLoadedApp({ isAuthorized: true });
    const card = within(screen.getAllByRole('article')[0]);
    await user.click(card.getByRole('button'));
    await user.click(within(card.getByRole('heading')).getByRole('link'));
    expect(await screen.findByRole('heading', { level: 1, name: offer.title })).toBeInTheDocument();

    await act(async () => {
      finishRequest();
      await response;
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Your session has expired');
    expect(window.location.pathname).toBe(`/offer/${offer.id}`);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('allows an authorized visitor to see private content', async () => {
    window.history.replaceState(null, '', '/favorites');
    await renderLoadedApp({ isAuthorized: true });

    expect(screen.getByRole('heading', { name: 'Saved listing' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(favoriteOffers.length);
    expect(server.history.get.map(({ url }) => url)).toEqual(['/login', '/favorite']);
    expect(screen.queryByRole('heading', { name: offers[0].title })).not.toBeInTheDocument();
    favoriteOffers.forEach((offer) => {
      expect(screen.getByRole('heading', { name: offer.title })).toBeInTheDocument();
      expect(screen.getAllByRole('link', { name: offer.title }).every((link) => link.getAttribute('href') === `/offer/${offer.id}`)).toBe(true);
    });
  });

  it('shows the empty favorites page when there are no saved offers', async () => {
    window.history.replaceState(null, '', '/favorites');
    server.onGet('/favorite').reply(200, []);
    await renderLoadedApp({ isAuthorized: true });

    expect(screen.getByRole('heading', { name: 'Favorites (empty)' })).toBeInTheDocument();
    expect(screen.getByText('Nothing yet saved.')).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });
});
