import { memo } from 'react';
import { generatePath, Link } from 'react-router-dom';
import { AppRoute } from '../routes';
import { OFFER_TYPE_LABELS, type Offer } from '../types/offer';
import BookmarkButton from './bookmark-button';
import RatingStars from './rating-stars';

const CardImageSize = {
  Standard: { width: 260, height: 200 },
  Compact: { width: 150, height: 110 },
} as const;

export type OfferCardVariant = 'cities' | 'favorites' | 'near-places';

type OfferCardProps = {
  offer: Offer;
  variant?: OfferCardVariant;
  onActiveOfferChange?: (offerId: Offer['id'] | null) => void;
};

function OfferCard({ offer, variant = 'cities', onActiveOfferChange }: OfferCardProps) {
  const isFavoriteCard = variant === 'favorites';
  const offerPath = generatePath(AppRoute.Offer, { id: offer.id });
  const imageSize = isFavoriteCard ? CardImageSize.Compact : CardImageSize.Standard;

  function handleCardMouseEnter() {
    onActiveOfferChange?.(offer.id);
  }

  function handleCardMouseLeave() {
    onActiveOfferChange?.(null);
  }

  return (
    <article
      className={`${variant}__card place-card`}
      onMouseEnter={onActiveOfferChange && handleCardMouseEnter}
      onMouseLeave={onActiveOfferChange && handleCardMouseLeave}
    >
      {offer.isPremium && <div className='place-card__mark'><span>Premium</span></div>}
      <div className={`${variant}__image-wrapper place-card__image-wrapper`}>
        <Link to={offerPath}>
          <img className='place-card__image' src={offer.previewImage} width={imageSize.width} height={imageSize.height} alt={offer.title} />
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
          <RatingStars rating={offer.rating} variant='place-card' />
        </div>
        <h2 className='place-card__name'><Link to={offerPath}>{offer.title}</Link></h2>
        <p className='place-card__type'>{OFFER_TYPE_LABELS[offer.type]}</p>
      </div>
    </article>
  );
}

const MemoizedOfferCard = memo(OfferCard);
export default MemoizedOfferCard;
