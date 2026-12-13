import { Link } from 'react-router-dom';
import { AppRoute } from '../routes';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import Header from '../components/header';
import OffersList from '../components/offers-list';
import Spinner from '../components/spinner';
import { changeCity } from '../store/action';
import { fetchFavorites } from '../store/favorites-actions';
import { selectFavoritesByCity, selectFavoritesStatus } from '../store/selectors';

function FavoritesPage() {
  const dispatch = useAppDispatch();
  const status = useAppSelector(selectFavoritesStatus);
  const groups = useAppSelector(selectFavoritesByCity);
  const isEmpty = groups.length === 0;

  if (status === 'error') {
    return (
      <main className='container'>
        <p role='alert'>Could not load saved offers.</p>
        <button type='button' onClick={() => void dispatch(fetchFavorites())}>Try again</button>
      </main>
    );
  }
  if (status !== 'ready') {
    return <Spinner label='Loading saved offers…' />;
  }

  return (
    <div className={`page${isEmpty ? ' page--favorites-empty' : ''}`}>
      <Header />
      <main className={`page__main page__main--favorites${isEmpty ? ' page__main--favorites-empty' : ''}`}>
        <div className='page__favorites-container container'>
          <section className={`favorites${isEmpty ? ' favorites--empty' : ''}`}>
            {isEmpty ? (
              <>
                <h1 className='visually-hidden'>Favorites (empty)</h1>
                <div className='favorites__status-wrapper'>
                  <b className='favorites__status'>Nothing yet saved.</b>
                  <p className='favorites__status-description'>Save properties to narrow down search or plan your future trips.</p>
                </div>
              </>
            ) : (
              <>
                <h1 className='favorites__title'>Saved listing</h1>
                <ul className='favorites__list'>
                  {groups.map(([city, offers]) => (
                    <li className='favorites__locations-items' key={city}>
                      <div className='favorites__locations locations locations--current'>
                        <div className='locations__item'>
                          <Link className='locations__item-link' to={AppRoute.Main} onClick={() => dispatch(changeCity(city))}><span>{city}</span></Link>
                        </div>
                      </div>
                      <OffersList offers={offers} variant='favorites' />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>
      </main>
      <footer className='footer'>
        <Link className='footer__logo-link' to={AppRoute.Main}>
          <img className='footer__logo' src='/img/logo.svg' alt='6 cities logo' width='64' height='33' />
        </Link>
      </footer>
    </div>
  );
}

export default FavoritesPage;
