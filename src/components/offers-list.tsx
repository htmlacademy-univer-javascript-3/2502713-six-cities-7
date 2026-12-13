import { memo } from 'react';
import { Offer } from '../types/offer';
import OfferCard, { OfferCardVariant } from './offer-card';

type OffersListProps = {
  offers: Offer[];
  variant?: OfferCardVariant;
  onActiveOfferChange?: (offerId: Offer['id'] | null) => void;
};

const LIST_CLASS_NAMES = {
  cities: 'cities__places-list places__list tabs__content',
  favorites: 'favorites__places',
  'near-places': 'near-places__list places__list',
};

function OffersList({ offers, variant = 'cities', onActiveOfferChange }: OffersListProps) {
  return (
    <div className={LIST_CLASS_NAMES[variant]}>
      {offers.map((offer) => (
        <OfferCard
          key={offer.id}
          offer={offer}
          variant={variant}
          onActiveOfferChange={onActiveOfferChange}
        />
      ))}
    </div>
  );
}

const MemoizedOffersList = memo(OffersList);
export default MemoizedOffersList;
