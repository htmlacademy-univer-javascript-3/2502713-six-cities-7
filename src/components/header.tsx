import { memo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import type { AppDispatch } from '../store';
import { logout } from '../store/api-actions';
import { fetchFavorites } from '../store/favorites-actions';
import { selectAuthorizationStatus, selectAuthRequestPending, selectFavoritesCount, selectFavoritesStatus, selectUser } from '../store/selectors';

function Header() {
  const dispatch = useDispatch<AppDispatch>();
  const user = useSelector(selectUser);
  const status = useSelector(selectAuthorizationStatus);
  const pending = useSelector(selectAuthRequestPending);
  const favoritesCount = useSelector(selectFavoritesCount);
  const favoritesStatus = useSelector(selectFavoritesStatus);
  const [logoutFailed, setLogoutFailed] = useState(false);

  async function handleSignOut() {
    setLogoutFailed(false);
    const result = await dispatch(logout());
    setLogoutFailed(logout.rejected.match(result));
  }

  return (
    <header className='header'>
      <div className='container'>
        <div className='header__wrapper'>
          <div className='header__left'>
            <Link className='header__logo-link' to='/'>
              <img className='header__logo' src='/img/logo.svg' alt='6 cities logo' width='81' height='41' />
            </Link>
          </div>
          <nav className='header__nav'>
            <ul className='header__nav-list'>
              {status === 'authorized' && user && (
                <>
                  <li className='header__nav-item user'>
                    <Link className='header__nav-link header__nav-link--profile' to='/favorites'>
                      <div className='header__avatar-wrapper user__avatar-wrapper'>
                        <img className='user__avatar' src={user.avatarUrl} width='20' height='20' alt='' />
                      </div>
                      <span className='header__user-name user__name'>{user.email}</span>
                      {favoritesCount !== undefined && <span className='header__favorite-count'>{favoritesCount}</span>}
                    </Link>
                    {favoritesStatus === 'error' && (
                      <button type='button' onClick={() => void dispatch(fetchFavorites())}>Retry loading bookmarks</button>
                    )}
                  </li>
                  <li className='header__nav-item'>
                    <button className='header__nav-link button' type='button' onClick={() => void handleSignOut()} disabled={pending}>
                      <span className='header__signout'>Sign out</span>
                    </button>
                    {logoutFailed && <span role='alert'>Could not sign out. Try again.</span>}
                  </li>
                </>
              )}
              {(status === 'guest' || status === 'error') && (
                <li className='header__nav-item user'>
                  <Link className='header__nav-link header__nav-link--profile' to='/login'>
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
