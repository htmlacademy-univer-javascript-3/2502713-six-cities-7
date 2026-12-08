import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Navigate, useParams } from 'react-router-dom';
import CommentForm from '../components/comment-form';
import Header from '../components/header';
import Map from '../components/map';
import OffersList from '../components/offers-list';
import ReviewsList from '../components/reviews-list';
import Spinner from '../components/spinner';
import type { AppDispatch } from '../store';
import { fetchOfferPage, postReview } from '../store/api-actions';
import { selectAuthorizationStatus, selectFavoriteOffers, selectOfferPage, selectOffersStatus } from '../store/selectors';
import { offerTypeLabels, type Offer, type ReviewDraft } from '../types/offer';

function OfferPage() {
  const { id } = useParams();
  const dispatch = useDispatch<AppDispatch>();
  const page = useSelector(selectOfferPage);
  const favorites = useSelector(selectFavoriteOffers);
  const offersStatus = useSelector(selectOffersStatus);
  const authorizationStatus = useSelector(selectAuthorizationStatus);
  const [activeOfferId, setActiveOfferId] = useState<Offer['id'] | null>(null);

  useEffect(() => {
    if (id && authorizationStatus !== 'unknown') {
      const request = dispatch(fetchOfferPage(id));
      return () => request.abort();
    }
  }, [dispatch, id, authorizationStatus]);

  if (!id) {
    return <Navigate to='/404' replace />;
  }
  if (!page || page.id !== id || page.status === 'loading') {
    return <Spinner />;
  }
  if (page.status === 'not-found') {
    return <Navigate to='/404' replace />;
  }
  if (page.status !== 'ready') {
    return (
      <main className='container'>
        <p role='alert'>Could not load this offer.</p>
        <Link to='/'>Back to offers</Link>
      </main>
    );
  }

  const { offer, reviews, nearbyOffers } = page.data;

  async function handleReviewSubmit(draft: ReviewDraft) {
    await dispatch(postReview({ offerId: offer.id, draft })).unwrap();
  }

  return (
    <div className='page'>
      <Header favoritesCount={offersStatus === 'ready' ? favorites.length : undefined} />
      <main className='page__main page__main--offer'>
        <section className='offer'>
          <div className='offer__gallery-container container'>
            <div className='offer__gallery'>
              {offer.images.map((image) => (
                <div className='offer__image-wrapper' key={image}>
                  <img className='offer__image' src={image} alt={offer.title} />
                </div>
              ))}
            </div>
          </div>
          <div className='offer__container container'>
            <div className='offer__wrapper'>
              {offer.isPremium && <div className='offer__mark'><span>Premium</span></div>}
              <div className='offer__name-wrapper'>
                <h1 className='offer__name'>{offer.title}</h1>
                <button className={`offer__bookmark-button${offer.isFavorite ? ' offer__bookmark-button--active' : ''} button`} type='button'>
                  <svg className='offer__bookmark-icon' width='31' height='33'><use xlinkHref='#icon-bookmark' /></svg>
                  <span className='visually-hidden'>{offer.isFavorite ? 'In bookmarks' : 'To bookmarks'}</span>
                </button>
              </div>
              <div className='offer__rating rating'>
                <div className='offer__stars rating__stars'>
                  <span style={{ width: `${Math.round(offer.rating) * 20}%` }} />
                  <span className='visually-hidden'>Rating</span>
                </div>
                <span className='offer__rating-value rating__value'>{offer.rating}</span>
              </div>
              <ul className='offer__features'>
                <li className='offer__feature offer__feature--entire'>{offerTypeLabels[offer.type]}</li>
                <li className='offer__feature offer__feature--bedrooms'>{offer.bedrooms} {offer.bedrooms === 1 ? 'Bedroom' : 'Bedrooms'}</li>
                <li className='offer__feature offer__feature--adults'>Max {offer.maxAdults} adults</li>
              </ul>
              <div className='offer__price'>
                <b className='offer__price-value'>€{offer.price}</b>
                <span className='offer__price-text'> night</span>
              </div>
              <div className='offer__inside'>
                <h2 className='offer__inside-title'>What&#39;s inside</h2>
                <ul className='offer__inside-list'>
                  {offer.goods.map((good) => <li className='offer__inside-item' key={good}>{good}</li>)}
                </ul>
              </div>
              <div className='offer__host'>
                <h2 className='offer__host-title'>Meet the host</h2>
                <div className='offer__host-user user'>
                  <div className={`offer__avatar-wrapper${offer.host.isPro ? ' offer__avatar-wrapper--pro' : ''} user__avatar-wrapper`}>
                    <img className='offer__avatar user__avatar' src={offer.host.avatarUrl} width='74' height='74' alt='Host avatar' />
                  </div>
                  <span className='offer__user-name'>{offer.host.name}</span>
                  {offer.host.isPro && <span className='offer__user-status'>Pro</span>}
                </div>
                <div className='offer__description'><p className='offer__text'>{offer.description}</p></div>
              </div>
              <section className='offer__reviews reviews'>
                <ReviewsList reviews={reviews} />
                {authorizationStatus === 'authorized' && <CommentForm key={offer.id} onSubmit={handleReviewSubmit} />}
              </section>
            </div>
          </div>
          <Map center={offer.city.location} offers={nearbyOffers} activeOfferId={activeOfferId} variant='offer' />
        </section>
        {nearbyOffers.length > 0 && (
          <div className='container'>
            <section className='near-places places'>
              <h2 className='near-places__title'>Other places in the neighbourhood</h2>
              <OffersList offers={nearbyOffers} variant='near-places' onActiveOfferChange={setActiveOfferId} />
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default OfferPage;
