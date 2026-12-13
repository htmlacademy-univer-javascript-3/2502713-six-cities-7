import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { createAppStore } from '../store';
import { setAuthorization } from '../store/action';
import { changeFavorite, fetchFavorites } from '../store/favorites-actions';
import { getDetails, offers, profile, review } from '../test-data';
import BookmarkButton from './bookmark-button';
import Header from './header';
import OfferCard from './offer-card';
import OfferContent from './offer-content';
import OffersList from './offers-list';
import PageStatus from './page-status';

afterEach(cleanup);

function renderWithStore(component: JSX.Element, store = createAppStore()) {
  render(<Provider store={store}><MemoryRouter>{component}</MemoryRouter></Provider>);
}

function createSignedInStore() {
  const store = createAppStore();
  store.dispatch(setAuthorization(profile));
  store.dispatch(fetchFavorites.pending('list'));
  store.dispatch(fetchFavorites.fulfilled([offers[1]], 'list'));
  return store;
}

describe('Header and bookmarks', () => {
  it('keeps the profile and navigation available while displaying an error', () => {
    renderWithStore(<PageStatus><p role='alert'>Could not load this offer.</p></PageStatus>, createSignedInStore());
    const header = within(screen.getByRole('banner'));
    expect(header.getByRole('link', { name: `${profile.email} 1` })).toHaveAttribute('href', '/favorites');
    expect(header.getByRole('button', { name: 'Log Out' })).toBeEnabled();
    expect(within(screen.getByRole('main')).getByRole('alert')).toHaveTextContent('Could not load this offer.');
  });

  it('shows a login link for guests', () => {
    const store = createAppStore();
    store.dispatch(setAuthorization(null));
    renderWithStore(<Header />, store);
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    expect(screen.queryByRole('button', { name: 'Log Out' })).not.toBeInTheDocument();
  });

  it('links the profile and favorite count to the saved list', () => {
    renderWithStore(<Header />, createSignedInStore());
    expect(screen.getByRole('link', { name: `${profile.email} 1` })).toHaveAttribute('href', '/favorites');
    expect(screen.getByRole('button', { name: 'Log Out' })).toBeEnabled();
  });

  it('renders a disabled active bookmark during removal', () => {
    const store = createSignedInStore();
    const id = offers[1].id;
    store.dispatch(changeFavorite.pending('remove', { id, isFavorite: false }));
    renderWithStore(<BookmarkButton offerId={id} variant='offer' />, store);
    expect(screen.getByRole('button', { name: 'In bookmarks', pressed: true })).toBeDisabled();
  });
});

describe('Offer components', () => {
  it('limits the gallery to the first six photos and shows a single guest and bedroom', () => {
    const images = Array.from({ length: 8 }, (_, index) => `/img/photo-${index}.jpg`);
    const offer = { ...getDetails(offers[0]), images, maxAdults: 1, rating: 4.5 };
    renderWithStore(<OfferContent offer={offer} reviews={[]} canReview={false} />);
    const photos = screen.getAllByRole('img', { name: offer.title });
    expect(photos.map((photo) => photo.getAttribute('src'))).toEqual(images.slice(0, 6));
    expect(screen.getByText('Max 1 adult')).toBeInTheDocument();
    expect(screen.getByText('1 Bedroom')).toBeInTheDocument();
    expect(screen.getByText('4.5')).toBeInTheDocument();
    expect(screen.getByText('Rating 5 out of 5').parentElement).toHaveClass('offer__stars');
    expect(screen.getByText('Pro')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Host avatar' }).parentElement).toHaveClass('offer__avatar-wrapper--pro');
  });

  it('uses plural occupancy labels and omits the badge for a regular host', () => {
    const details = getDetails(offers[0]);
    const offer = { ...details, bedrooms: 2, maxAdults: 3, host: { ...details.host, isPro: false } };
    renderWithStore(<OfferContent offer={offer} reviews={[]} canReview={false} />);
    expect(screen.getByText('Max 3 adults')).toBeInTheDocument();
    expect(screen.getByText('2 Bedrooms')).toBeInTheDocument();
    expect(screen.queryByText('Pro')).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Host avatar' }).parentElement).not.toHaveClass('offer__avatar-wrapper--pro');
  });

  it('reports the hovered offer id and clears it when the pointer leaves', async () => {
    const user = userEvent.setup();
    const onActiveOfferChange = vi.fn();
    renderWithStore(<OffersList offers={offers} onActiveOfferChange={onActiveOfferChange} />);
    const card = screen.getAllByRole('article')[1];
    await user.hover(card);
    expect(onActiveOfferChange).toHaveBeenLastCalledWith(offers[1].id);
    await user.unhover(card);
    expect(onActiveOfferChange).toHaveBeenLastCalledWith(null);
    expect(onActiveOfferChange).toHaveBeenCalledTimes(2);
  });

  it('displays the premium label, price, type, photo and links on a compact saved card', () => {
    const offer = { ...offers[1], isPremium: true };
    renderWithStore(<OfferCard offer={offer} variant='favorites' />, createSignedInStore());
    const card = within(screen.getByRole('article'));
    expect(card.getByText('Premium')).toBeInTheDocument();
    expect(card.getByText(`€${offer.price}`)).toBeInTheDocument();
    expect(card.getByText('Room')).toBeInTheDocument();
    const image = card.getByRole('img', { name: offer.title });
    expect(image).toHaveAttribute('src', offer.previewImage);
    expect(image).toHaveAttribute('width', '150');
    const links = card.getAllByRole('link', { name: offer.title });
    expect(links).toHaveLength(2);
    links.forEach((link) => expect(link).toHaveAttribute('href', `/offer/${offer.id}`));
  });

  it('renders nearby cards in order with their individual bookmark states', () => {
    renderWithStore(<OffersList offers={offers.slice(0, 2)} variant='near-places' />, createSignedInStore());
    const cards = screen.getAllByRole('article');
    expect(cards).toHaveLength(2);
    expect(cards[0]).toHaveClass('near-places__card');
    expect(within(cards[0]).getByRole('heading')).toHaveTextContent(offers[0].title);
    expect(within(cards[0]).getByRole('button', { name: 'To bookmarks', pressed: false })).toBeEnabled();
    expect(within(cards[1]).getByRole('heading')).toHaveTextContent(offers[1].title);
    expect(within(cards[1]).getByRole('button', { name: 'In bookmarks', pressed: true })).toBeEnabled();
  });

  it.each([true, false])('renders the listing and reviews with canReview=%s', (canReview) => {
    const offer = getDetails(offers[0]);
    renderWithStore(<OfferContent offer={offer} reviews={[review]} canReview={canReview} />);
    expect(screen.getByRole('heading', { level: 1, name: offer.title })).toBeInTheDocument();
    expect(screen.getByText(offer.description)).toBeInTheDocument();
    expect(screen.getByText(offer.goods[0])).toBeInTheDocument();
    expect(screen.getByText(offer.host.name)).toBeInTheDocument();
    expect(screen.getByText(review.comment)).toBeInTheDocument();
    expect(screen.queryAllByRole('textbox', { name: 'Your review' })).toHaveLength(canReview ? 1 : 0);
  });
});
