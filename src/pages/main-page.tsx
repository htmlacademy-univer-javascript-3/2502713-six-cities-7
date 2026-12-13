import { useCallback, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { CITIES, type City } from '../cities';
import CityList from '../components/city-list';
import EmptyCityOffers from '../components/empty-city-offers';
import Header from '../components/header';
import Map from '../components/map';
import OffersList from '../components/offers-list';
import SortingOptions from '../components/sorting-options';
import { SortType, sortOffers } from '../sorting';
import { changeCity } from '../store/action';
import { selectCity, selectCityOffers } from '../store/selectors';
import type { Offer } from '../types/offer';

function MainPage() {
  const city = useAppSelector(selectCity);
  const cityOffers = useAppSelector(selectCityOffers);
  const dispatch = useAppDispatch();
  const [sortType, setSortType] = useState(SortType.Popular);
  const [activeOfferId, setActiveOfferId] = useState<Offer['id'] | null>(null);
  const sortedOffers = useMemo(() => sortOffers(cityOffers, sortType), [cityOffers, sortType]);
  const isEmpty = cityOffers.length === 0;
  const handleCityChange = useCallback((nextCity: City) => {
    setActiveOfferId(null);
    dispatch(changeCity(nextCity));
  }, [dispatch]);

  return (
    <div className='page page--gray page--main'>
      <Header />
      <main className={`page__main page__main--index${isEmpty ? ' page__main--index-empty' : ''}`}>
        <h1 className='visually-hidden'>Cities</h1>
        <CityList cities={CITIES} selectedCity={city} onCityChange={handleCityChange} />
        <div className='cities'>
          {isEmpty ? <EmptyCityOffers city={city} /> : (
            <div className='cities__places-container container'>
              <section className='cities__places places'>
                <h2 className='places__found'>{cityOffers.length} {cityOffers.length === 1 ? 'place' : 'places'} to stay in {city}</h2>
                <SortingOptions value={sortType} onChange={setSortType} />
                <OffersList offers={sortedOffers} onActiveOfferChange={setActiveOfferId} />
              </section>
              <div className='cities__right-section'>
                <Map center={cityOffers[0].city.location} offers={cityOffers} activeOfferId={activeOfferId} />
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default MainPage;
