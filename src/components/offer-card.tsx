import { memo } from 'react';
import { generatePath, Link } from 'react-router-dom';
import { AppRoute } from '../routes';
import { offerTypeLabels, type Offer } from '../types/offer';
import BookmarkButton from './bookmark-button';

export type OfferCardVariant = 'cities' | 'favorites' | 'near-places';

type OfferCardProps = {
  offer: Offer;
  variant?: OfferCardVariant;
  onActiveOfferChange?: (offerId: Offer['id'] | null) => void;
};

function OfferCard({ offer, variant = 'cities', onActiveOfferChange }: OfferCardProps) {
  const isFavoriteCard = variant === 'favorites';
  const offerPath = generatePath(AppRoute.Offer, { id: offer.id });

  return (
    <article
      className={`${variant}__card place-card`}
      onMouseEnter={onActiveOfferChange && (() => onActiveOfferChange(offer.id))}
      onMouseLeave={onActiveOfferChange && (() => onActiveOfferChange(null))}
    >
      {offer.isPremium && <div className='place-card__mark'><span>Premium</span></div>}
      <div className={`${variant}__image-wrapper place-card__image-wrapper`}>
        <Link to={offerPath}>
          <img className='place-card__image' src={offer.previewImage} width={isFavoriteCard ? 150 : 260} height={isFavoriteCard ? 110 : 200} alt={offer.title} />
        </Link>
      </div>
      <div className={`${isFavoriteCard ? 'favorites__card-info ' : ''}place-card__info`}>
        <div className='place-card__price-wrapper'>
          <div className='place-card__price'>
            <b className='place-card__price-value'>€{offer.price}</b>
            <span className='place-card__price-text'>/&nbsp;night</span>
          </div>
          <BookmarkButton offerId={offer.id} variant='place-card' />
        </div>
        <div className='place-card__rating rating'>
          <div className='place-card__stars rating__stars'>
            <span style={{ width: `${Math.round(offer.rating) * 20}%` }} />
            <span className='visually-hidden'>Rating</span>
          </div>
        </div>
        <h2 className='place-card__name'><Link to={offerPath}>{offer.title}</Link></h2>
        <p className='place-card__type'>{offerTypeLabels[offer.type]}</p>
      </div>
    </article>
  );
}

const MemoizedOfferCard = memo(OfferCard);
export default MemoizedOfferCard;
