import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom';
import OffersLoader from './components/offers-loader';
import PrivateRoute from './components/private-route';
import Spinner from './components/spinner';
import FavoritesPage from './pages/favorites-page';
import LoginPage from './pages/login-page';
import MainPage from './pages/main-page';
import NotFoundPage from './pages/not-found-page';
import OfferPage from './pages/offer-page';
import type { AppDispatch } from './store';
import { checkAuthorization } from './store/api-actions';
import { fetchFavorites } from './store/favorites-actions';
import { selectAuthorizationStatus, selectUser } from './store/selectors';

function SessionRoutes() {
  const status = useSelector(selectAuthorizationStatus);
  const dispatch = useDispatch<AppDispatch>();
  if (status === 'unknown') {
    return <Spinner label='Checking sign-in status…' />;
  }
  if (status === 'error') {
    return (
      <main className='container'>
        <p role='alert'>Could not check your sign-in status.</p>
        <button type='button' onClick={() => void dispatch(checkAuthorization())}>Try again</button>
      </main>
    );
  }
  return <Outlet />;
}

function App() {
  const dispatch = useDispatch<AppDispatch>();
  const user = useSelector(selectUser);
  useEffect(() => {
    if (user) {
      void dispatch(fetchFavorites());
    }
  }, [dispatch, user]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path='/' element={<OffersLoader><MainPage /></OffersLoader>} />
        <Route element={<SessionRoutes />}>
          <Route path='/login' element={<LoginPage />} />
          <Route path='/favorites' element={<PrivateRoute><FavoritesPage /></PrivateRoute>} />
        </Route>
        <Route path='/offer/:id' element={<OfferPage />} />
        <Route path='*' element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
