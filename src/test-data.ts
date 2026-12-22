import type { City } from './cities';
import type { Offer, OfferDetails, Review } from './types/offer';

function makeOffer(id: string, city: City, price: number, rating: number): Offer {
  const location = { latitude: 50, longitude: 4, zoom: 12 };
  return {
    id, title: `Rental ${id}`, price, rating, isPremium: false, type: 'room',
    previewImage: `/img/${id}.jpg`, location, city: { name: city, location },
  };
}

export const amsterdamOffers = [
  makeOffer('a', 'Amsterdam', 100, 4.8),
  makeOffer('b', 'Amsterdam', 80, 4.1),
  makeOffer('c', 'Amsterdam', 120, 4.5),
  makeOffer('d', 'Amsterdam', 150, 5),
];
export const favoriteOffers = amsterdamOffers.slice(1).map((offer) => ({ ...offer, isFavorite: true }));
export const parisOffers = [makeOffer('e', 'Paris', 90, 4), makeOffer('f', 'Paris', 70, 5)];
export const offers = [...amsterdamOffers, ...parisOffers];
export const review: Review = {
  id: 'review', user: { name: 'Guest', avatarUrl: '/avatar.jpg' },
  rating: 5, comment: 'Very quiet room.', date: '2025-01-02',
};

export function getDetails({ previewImage, ...offer }: Offer): OfferDetails {
  return {
    ...offer, description: `Description for ${offer.title}`, images: [previewImage], bedrooms: 1,
    maxAdults: 2, goods: ['Kitchen'], host: { name: 'Host', avatarUrl: '/host.jpg', isPro: true },
  };
}

export const profile = { email: 'traveler@example.com', name: 'Traveler', avatarUrl: '/avatar.jpg', isPro: false };

export function stubLocalStorage() {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
}
