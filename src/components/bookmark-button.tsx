import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppRoute } from '../routes';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { changeFavorite } from '../store/favorites-actions';
import { selectAuthorizationStatus, selectFavoritePending, selectFavoritesStatus, selectIsFavorite } from '../store/selectors';

type BookmarkButtonProps = { offerId: string; variant: 'offer' | 'place-card' };

function BookmarkButton({ offerId, variant }: BookmarkButtonProps) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const authorization = useAppSelector(selectAuthorizationStatus);
  const status = useAppSelector(selectFavoritesStatus);
  const saved = useAppSelector((state) => selectIsFavorite(state, offerId));
  const pending = useAppSelector((state) => selectFavoritePending(state, offerId));
  const [failed, setFailed] = useState(false);
  const disabled = authorization === 'unknown' || (authorization === 'authorized' && (status !== 'ready' || pending));

  async function handleClick() {
    if (authorization !== 'authorized') {
      navigate(AppRoute.Login);
      return;
    }
    setFailed(false);
    const result = await dispatch(changeFavorite({ id: offerId, isFavorite: !saved }));
    if (changeFavorite.rejected.match(result)) {
      if (result.payload === 401) {
        navigate(AppRoute.Login);
      } else if (!result.meta.condition) {
        setFailed(true);
      }
    }
  }

  return (
    <>
      <button
        className={`${variant}__bookmark-button${saved ? ` ${variant}__bookmark-button--active` : ''} button`}
        type='button'
        aria-pressed={saved}
        disabled={disabled}
        onClick={() => void handleClick()}
      >
        <svg className={`${variant}__bookmark-icon`} width={variant === 'offer' ? 31 : 18} height={variant === 'offer' ? 33 : 19}>
          <use xlinkHref='#icon-bookmark' />
        </svg>
        <span className='visually-hidden'>{saved ? 'In bookmarks' : 'To bookmarks'}</span>
      </button>
      {failed && <span role='alert'>Could not update bookmarks. Please try again.</span>}
    </>
  );
}

export default BookmarkButton;
