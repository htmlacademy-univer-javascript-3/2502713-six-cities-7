import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { AppRoute } from '../routes';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import Header from '../components/header';
import Map from '../components/map';
import OffersList from '../components/offers-list';
import OfferContent from '../components/offer-content';
import Spinner from '../components/spinner';
import { fetchOfferPage } from '../store/api-actions';
import { selectAuthorizationStatus, selectOfferPage } from '../store/selectors';
import type { Offer } from '../types/offer';

function OfferPage() {
  const { id } = useParams();
  const dispatch = useAppDispatch();
  const page = useAppSelector(selectOfferPage);
  const authorizationStatus = useAppSelector(selectAuthorizationStatus);
  const [activeOfferId, setActiveOfferId] = useState<Offer['id'] | null>(null);

  useEffect(() => {
    if (id && authorizationStatus !== 'unknown') {
      const request = dispatch(fetchOfferPage(id));
      return () => request.abort();
    }
  }, [dispatch, id, authorizationStatus]);

  if (!id) {
    return <Navigate to={AppRoute.NotFound} replace />;
  }
  if (!page || page.id !== id || page.status === 'loading') {
    return <Spinner />;
  }
  if (page.status === 'not-found') {
    return <Navigate to={AppRoute.NotFound} replace />;
  }
  if (page.status !== 'ready') {
    return (
      <main className='container'>
        <p role='alert'>Could not load this offer.</p>
        <Link to={AppRoute.Main}>Back to offers</Link>
      </main>
    );
  }

  const { offer, reviews, nearbyOffers } = page.data;

  return (
    <div className='page'>
      <Header />
      <main className='page__main page__main--offer'>
        <section className='offer'>
          <OfferContent offer={offer} reviews={reviews} canReview={authorizationStatus === 'authorized'} />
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
