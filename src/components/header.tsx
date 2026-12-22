import { memo, useState } from 'react';
import { Link, NavLink, useMatch } from 'react-router-dom';
import { AppRoute } from '../routes';
import { AuthorizationStatus } from '../types/auth';
import { RequestStatus } from '../types/request';
import { useMountedRef } from '../use-mounted-ref';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout } from '../store/api-actions';
import { fetchFavorites } from '../store/favorites-actions';
import { selectAuthorizationStatus, selectAuthRequestPending, selectFavoritesCount, selectFavoritesStatus, selectSessionExpired, selectUser } from '../store/selectors';

function Header() {
  const dispatch = useAppDispatch();
  const mountedRef = useMountedRef();
  const user = useAppSelector(selectUser);
  const isSessionExpired = useAppSelector(selectSessionExpired);
  const status = useAppSelector(selectAuthorizationStatus);
  const pending = useAppSelector(selectAuthRequestPending);
  const favoritesCount = useAppSelector(selectFavoritesCount);
  const favoritesStatus = useAppSelector(selectFavoritesStatus);
  const isFavoritesPage = useMatch(AppRoute.Favorites);
  const [logoutFailed, setLogoutFailed] = useState(false);

  function handleRetryClick() {
    void dispatch(fetchFavorites());
  }

  async function handleLogoutClick() {
    setLogoutFailed(false);
    const result = await dispatch(logout());
    if (mountedRef.current) {
      setLogoutFailed(logout.rejected.match(result));
    }
  }

  return (
    <header className='header'>
      <div className='container'>
        <div className='header__wrapper'>
          <div className='header__left'>
            <NavLink
              to={AppRoute.Main}
              end
              className={({ isActive }) => `header__logo-link${isActive ? ' header__logo-link--active' : ''}`}
            >
              <img className='header__logo' src='/img/logo.svg' alt='6 cities logo' width='81' height='41' />
            </NavLink>
          </div>
          <nav className='header__nav'>
            <ul className='header__nav-list'>
              {status === AuthorizationStatus.Authorized && user && (
                <>
                  <li className='header__nav-item user'>
                    <Link className='header__nav-link header__nav-link--profile' to={AppRoute.Favorites}>
                      <div className='header__avatar-wrapper user__avatar-wrapper'>
                        <img className='user__avatar' src={user.avatarUrl} width='20' height='20' alt='' />
                      </div>
                      <span className='header__user-name user__name'>{user.email}</span>
                      {favoritesCount !== undefined && <span className='header__favorite-count'>{favoritesCount}</span>}
                    </Link>
                    {favoritesStatus === RequestStatus.Error && !isFavoritesPage && (
                      <button type='button' onClick={handleRetryClick}>Retry loading bookmarks</button>
                    )}
                  </li>
                  <li className='header__nav-item'>
                    <button className='header__nav-link button' type='button' onClick={() => void handleLogoutClick()} disabled={pending}>
                      <span className='header__signout'>Log Out</span>
                    </button>
                    {logoutFailed && <span role='alert'>Could not sign out. Try again.</span>}
                  </li>
                </>
              )}
              {(status === AuthorizationStatus.Guest || status === AuthorizationStatus.Error) && (
                <li className='header__nav-item user'>
                  {isSessionExpired && <span role='alert'>Your session has expired. Please sign in again.</span>}
                  <Link className='header__nav-link header__nav-link--profile' to={AppRoute.Login}>
                    <div className='header__avatar-wrapper user__avatar-wrapper' />
                    <span className='header__login'>Sign in</span>
                  </Link>
                </li>
              )}
            </ul>
          </nav>
        </div>
      </div>
    </header>
  );
}

const MemoizedHeader = memo(Header);
export default MemoizedHeader;
