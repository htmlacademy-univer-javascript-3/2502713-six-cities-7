import type { City } from '../cities';

export type Review = {
  id: string;
  user: {
    name: string;
    avatarUrl: string;
  };
  rating: number;
  comment: string;
  date: string;
};

export type ReviewDraft = Pick<Review, 'rating' | 'comment'>;

type Location = {
  latitude: number;
  longitude: number;
  zoom: number;
};

export const OFFER_TYPE_LABELS = {
  apartment: 'Apartment',
  room: 'Room',
  house: 'House',
  hotel: 'Hotel',
};

export type Offer = {
  id: string;
  title: string;
  type: keyof typeof OFFER_TYPE_LABELS;
  price: number;
  previewImage: string;
  isPremium: boolean;
  isFavorite: boolean;
  rating: number;
  city: {
    name: City;
    location: Location;
  };
  location: Location;
};

export type OfferDetails = Omit<Offer, 'previewImage'> & {
  description: string;
  images: string[];
  bedrooms: number;
  maxAdults: number;
  goods: string[];
  host: {
    name: string;
    avatarUrl: string;
    isPro: boolean;
  };
};

export type OfferPageData = {
  offer: OfferDetails;
  reviews: Review[];
  nearbyOffers: Offer[];
};
