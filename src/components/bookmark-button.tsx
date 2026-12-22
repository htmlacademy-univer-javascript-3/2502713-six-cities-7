import { StatusCodes } from 'http-status-codes';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppRoute } from '../routes';
import { AuthorizationStatus } from '../types/auth';
import { RequestStatus } from '../types/request';
import { useMountedRef } from '../use-mounted-ref';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { changeFavorite } from '../store/favorites-actions';
import { selectAuthorizationStatus, selectFavoritePending, selectFavoritesStatus, selectIsFavorite } from '../store/selectors';

const BOOKMARK_SIZES = {
  offer: { width: 31, height: 33 },
  'place-card': { width: 18, height: 19 },
} as const;

type BookmarkButtonProps = { offerId: string; variant: keyof typeof BOOKMARK_SIZES };

function BookmarkButton({ offerId, variant }: BookmarkButtonProps) {
  const dispatch = useAppDispatch();
  const { width, height } = BOOKMARK_SIZES[variant];
  const navigate = useNavigate();
  const mountedRef = useMountedRef();
  const authorization = useAppSelector(selectAuthorizationStatus);
  const status = useAppSelector(selectFavoritesStatus);
  const saved = useAppSelector((state) => selectIsFavorite(state, offerId));
  const pending = useAppSelector((state) => selectFavoritePending(state, offerId));
  const [failed, setFailed] = useState(false);
  const disabled = authorization === AuthorizationStatus.Unknown
    || (authorization === AuthorizationStatus.Authorized && (status !== RequestStatus.Ready || pending));

  async function handleBookmarkClick() {
    if (authorization !== AuthorizationStatus.Authorized) {
      navigate(AppRoute.Login);
      return;
    }
    setFailed(false);
    const result = await dispatch(changeFavorite({ id: offerId, isFavorite: !saved }));
    if (mountedRef.current && changeFavorite.rejected.match(result)) {
      if (result.payload === StatusCodes.UNAUTHORIZED) {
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
        onClick={() => void handleBookmarkClick()}
      >
        <svg className={`${variant}__bookmark-icon`} width={width} height={height}>
          <use xlinkHref='#icon-bookmark' />
        </svg>
        <span className='visually-hidden'>{saved ? 'In bookmarks' : 'To bookmarks'}</span>
      </button>
      {failed && <span role='alert'>Could not update bookmarks. Please try again.</span>}
    </>
  );
}

export default BookmarkButton;
