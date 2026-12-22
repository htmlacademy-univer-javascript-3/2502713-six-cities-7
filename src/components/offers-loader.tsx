import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchOffers } from '../store/api-actions';
import { selectOffersStatus } from '../store/selectors';
import { RequestStatus } from '../types/request';
import PageStatus from './page-status';
import Spinner from './spinner';

type OffersLoaderProps = { children: JSX.Element };

function OffersLoader({ children }: OffersLoaderProps) {
  const status = useAppSelector(selectOffersStatus);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (status === RequestStatus.Idle) {
      void dispatch(fetchOffers());
    }
  }, [dispatch, status]);

  function handleRetryClick() {
    dispatch(fetchOffers());
  }

  if (status === RequestStatus.Error) {
    return (
      <PageStatus>
        <p role='alert'>Could not load rental offers.</p>
        <button type='button' onClick={handleRetryClick}>Try again</button>
      </PageStatus>
    );
  }

  return status === RequestStatus.Ready ? children : <PageStatus><Spinner /></PageStatus>;
}

export default OffersLoader;
