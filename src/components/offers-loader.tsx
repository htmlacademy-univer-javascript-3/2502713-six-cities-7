import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch } from '../store';
import { fetchOffers } from '../store/api-actions';
import { selectOffersStatus } from '../store/selectors';
import Spinner from './spinner';

function OffersLoader({ children }: { children: JSX.Element }) {
  const status = useSelector(selectOffersStatus);
  const dispatch = useDispatch<AppDispatch>();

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
