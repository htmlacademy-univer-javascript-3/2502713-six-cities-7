import { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { AppRoute } from '../routes';
import { AuthorizationStatus } from '../types/auth';
import { RequestStatus } from '../types/request';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import Header from '../components/header';
import Map from '../components/map';
import OffersList from '../components/offers-list';
import OfferContent from '../components/offer-content';
import PageStatus from '../components/page-status';
import Spinner from '../components/spinner';
import { fetchOfferPage } from '../store/api-actions';
import { selectAuthorizationStatus, selectOfferPage } from '../store/selectors';

function OfferPage() {
  const { id } = useParams();
  const dispatch = useAppDispatch();
  const page = useAppSelector((state) => selectOfferPage(state, id));
  const authorizationStatus = useAppSelector(selectAuthorizationStatus);
  const isCheckingSession = authorizationStatus === AuthorizationStatus.Unknown;

  useEffect(() => {
    if (id && !isCheckingSession) {
      const request = dispatch(fetchOfferPage(id));
      return () => request.abort();
    }
  }, [dispatch, id, isCheckingSession]);

  if (!id) {
    return <Navigate to={AppRoute.NotFound} replace />;
  }
  if (!page || page.status === RequestStatus.Loading) {
    return <PageStatus><Spinner /></PageStatus>;
  }
  if (page.status === RequestStatus.NotFound) {
    return <Navigate to={AppRoute.NotFound} replace />;
  }
  if (page.status !== RequestStatus.Ready) {
    return (
      <PageStatus>
        <p role='alert'>Could not load this offer.</p>
        <Link to={AppRoute.Main}>Back to offers</Link>
      </PageStatus>
    );
  }

  const { offer, reviews, nearbyOffers } = page.data;

  return (
    <div className='page'>
      <Header />
      <main className='page__main page__main--offer'>
        <section className='offer'>
          <OfferContent offer={offer} reviews={reviews} canReview={authorizationStatus === AuthorizationStatus.Authorized} />
          <Map center={offer.location} offers={nearbyOffers} currentOffer={offer} />
        </section>
        {nearbyOffers.length > 0 && (
          <div className='container'>
            <section className='near-places places'>
              <h2 className='near-places__title'>Other places in the neighbourhood</h2>
              <OffersList offers={nearbyOffers} variant='near-places' />
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default OfferPage;
