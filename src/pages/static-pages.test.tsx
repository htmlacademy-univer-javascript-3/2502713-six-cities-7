import { cleanup, render, screen } from '@testing-library/react';
import FavoritesEmptyPage from './favorites-empty-page';
import OfferNotLoggedPage from './offer-not-logged-page';

afterEach(cleanup);

it('shows the empty favorites message without offer cards', () => {
  render(<FavoritesEmptyPage />);
  expect(screen.getByRole('heading', { name: 'Favorites (empty)' })).toBeInTheDocument();
  expect(screen.getByText('Nothing yet saved.')).toBeInTheDocument();
  expect(screen.queryByRole('article')).not.toBeInTheDocument();
});

it('shows the guest offer layout with a sign-in link and no review form', () => {
  render(<OfferNotLoggedPage />);
  expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Beautiful & luxurious studio at great location');
  expect(screen.getAllByRole('article')).toHaveLength(3);
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
});
