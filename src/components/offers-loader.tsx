import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchOffers } from '../store/api-actions';
import { selectOffersStatus } from '../store/selectors';
import Spinner from './spinner';

function OffersLoader({ children }: { children: JSX.Element }) {
  const status = useAppSelector(selectOffersStatus);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (status === 'idle') {
      void dispatch(fetchOffers());
    }
  }, [dispatch, status]);

  function handleRetryClick() {
    dispatch(fetchOffers());
  }

  if (status === 'error') {
    return (
      <main className='container'>
        <p role='alert'>Could not load rental offers.</p>
        <button type='button' onClick={handleRetryClick}>Try again</button>
      </main>
    );
  }

  return status === 'ready' ? children : <Spinner />;
}

export default OffersLoader;
