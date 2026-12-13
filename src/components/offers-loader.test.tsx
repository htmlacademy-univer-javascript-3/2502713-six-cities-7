import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { StrictMode } from 'react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { createAppStore } from '../store';
import { fetchOffers } from '../store/api-actions';
import { offers } from '../test-data';
import OffersLoader from './offers-loader';

function setup() {
  const api = axios.create();
  const server = new MockAdapter(api);
  const store = createAppStore(api);
  const loader = (
    <StrictMode>
      <Provider store={store}>
        <MemoryRouter>
          <OffersLoader><h1>Catalog</h1></OffersLoader>
        </MemoryRouter>
      </Provider>
    </StrictMode>
  );
  return { server, store, loader };
}

describe('OffersLoader', () => {
  afterEach(cleanup);

  it('loads once in StrictMode and displays the children after retrying a failed request', async () => {
    const { server, loader } = setup();
    server.onGet('/offers').networkErrorOnce();
    server.onGet('/offers').reply(200, offers);
    render(loader);
    expect(screen.getByRole('status')).toHaveTextContent('Loading offers');
    expect(screen.getByRole('link', { name: '6 cities logo' })).toHaveAttribute('href', '/');
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load rental offers');
    expect(screen.queryByText('Catalog')).not.toBeInTheDocument();
    expect(server.history.get).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Catalog' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(server.history.get).toHaveLength(2);
  });

  it('shows a cached catalog immediately without another request', () => {
    const { server, store, loader } = setup();
    store.dispatch(fetchOffers.pending('cached'));
    store.dispatch(fetchOffers.fulfilled(offers, 'cached'));
    render(loader);
    expect(screen.getByRole('heading', { name: 'Catalog' })).toBeInTheDocument();
    expect(server.history.get).toHaveLength(0);
  });
});
