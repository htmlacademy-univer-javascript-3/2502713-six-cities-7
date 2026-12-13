import { act, cleanup, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { createAppStore } from '../store';
import { setAuthorization } from '../store/action';
import { profile } from '../test-data';
import PrivateRoute from './private-route';

function LoginScreen() {
  const navigate = useNavigate();
  return <button onClick={() => navigate(-1)}>Back from login</button>;
}

function renderPrivateRoute(authorized: boolean) {
  const store = createAppStore();
  store.dispatch(setAuthorization(authorized ? profile : null));
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/', '/favorites']}>
        <Routes>
          <Route path='/' element={<h1>Home</h1>} />
          <Route path='/login' element={<LoginScreen />} />
          <Route path='/favorites' element={<PrivateRoute><h1>Saved offers</h1></PrivateRoute>} />
        </Routes>
      </MemoryRouter>
    </Provider>
  );
  return store;
}

describe('PrivateRoute', () => {
  afterEach(cleanup);

  it('renders the protected content for an authorized user', () => {
    renderPrivateRoute(true);
    expect(screen.getByRole('heading', { name: 'Saved offers' })).toBeInTheDocument();
  });

  it('replaces the private history entry so Back takes a guest home', async () => {
    renderPrivateRoute(false);
    expect(screen.queryByText('Saved offers')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Back from login' }));
    expect(screen.getByRole('heading', { name: 'Home' })).toBeInTheDocument();
  });

  it('removes protected content when authorization is lost', () => {
    const store = renderPrivateRoute(true);
    act(() => {
      store.dispatch(setAuthorization(null));
    });
    expect(screen.getByRole('button', { name: 'Back from login' })).toBeInTheDocument();
    expect(screen.queryByText('Saved offers')).not.toBeInTheDocument();
  });
});
