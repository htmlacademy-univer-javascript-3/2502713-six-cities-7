import type { Offer } from './types/offer';

export enum SortType {
  Popular = 'Popular',
  PriceLowToHigh = 'Price: low to high',
  PriceHighToLow = 'Price: high to low',
  TopRatedFirst = 'Top rated first',
}

export function sortOffers(offers: Offer[], sortType: SortType): Offer[] {
  switch (sortType) {
    case SortType.Popular:
      return offers;
    case SortType.PriceLowToHigh:
      return [...offers].sort((first, second) => first.price - second.price);
    case SortType.PriceHighToLow:
      return [...offers].sort((first, second) => second.price - first.price);
    case SortType.TopRatedFirst:
      return [...offers].sort((first, second) => second.rating - first.rating);
  }
}
