import { CITIES } from '../cities';
import { OFFER_TYPE_LABELS, type BaseOffer, type Offer, type OfferDetails, type Review } from '../types/offer';

function isLocation(location: BaseOffer['location']) {
  return Number.isFinite(location?.latitude) && Number.isFinite(location?.longitude) && Number.isFinite(location?.zoom);
}

function isUser(user: Review['user']) {
  return typeof user?.name === 'string' && typeof user.avatarUrl === 'string';
}

function isStringList(values: string[]) {
  return Array.isArray(values) && values.every((value) => typeof value === 'string');
}

function parseBaseOffer(data: BaseOffer): BaseOffer {
  if (!data || typeof data.id !== 'string' || !data.id || typeof data.title !== 'string'
    || !CITIES.includes(data.city?.name) || !isLocation(data.city.location) || !isLocation(data.location)
    || typeof data.type !== 'string' || !Object.hasOwn(OFFER_TYPE_LABELS, data.type)
    || !Number.isFinite(data.price) || !Number.isFinite(data.rating)
    || typeof data.isPremium !== 'boolean') {
    throw new Error('Invalid rental offer.');
  }

  // Bookmark membership comes from /favorite and can change independently of the catalog.
  const { id, title, type, price, city, location, isPremium, rating } = data;
  return { id, title, type, price, city, location, isPremium, rating };
}

export function parseOffer(data: Offer): Offer {
  const offer = parseBaseOffer(data);
  if (typeof data.previewImage !== 'string') {
    throw new Error('Missing offer preview.');
  }
  return { ...offer, previewImage: data.previewImage };
}

export function parseOfferDetails(data: OfferDetails): OfferDetails {
  const offer = parseBaseOffer(data);
  const { images, description, goods, bedrooms, maxAdults, host } = data;
  if (!isStringList(images) || !isStringList(goods) || typeof description !== 'string'
    || !Number.isInteger(bedrooms) || !Number.isInteger(maxAdults) || !isUser(host) || typeof host.isPro !== 'boolean') {
    throw new Error('Invalid offer details.');
  }
  return { ...offer, images, description, goods, bedrooms, maxAdults, host };
}

export function parseReview(review: Review): Review {
  if (typeof review?.id !== 'string' || !review.id || !isUser(review.user)
    || !Number.isFinite(review.rating) || typeof review.comment !== 'string'
    || typeof review.date !== 'string' || !Number.isFinite(Date.parse(review.date))) {
    throw new Error('Invalid review.');
  }
  return review;
}
