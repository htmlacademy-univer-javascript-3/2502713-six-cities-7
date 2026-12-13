import type { Review } from '../types/offer';
import RatingStars from './rating-stars';

const REVIEW_DATE_FORMAT = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });

type ReviewItemProps = {
  review: Review;
};

function ReviewItem({ review }: ReviewItemProps) {
  return (
    <li className='reviews__item'>
      <div className='reviews__user user'>
        <div className='reviews__avatar-wrapper user__avatar-wrapper'>
          <img className='reviews__avatar user__avatar' src={review.user.avatarUrl} width='54' height='54' alt='Reviews avatar' />
        </div>
        <span className='reviews__user-name'>{review.user.name}</span>
      </div>
      <div className='reviews__info'>
        <div className='reviews__rating rating'>
          <RatingStars rating={review.rating} variant='reviews' />
        </div>
        <p className='reviews__text'>{review.comment}</p>
        <time className='reviews__time' dateTime={review.date}>
          {REVIEW_DATE_FORMAT.format(new Date(review.date))}
        </time>
      </div>
    </li>
  );
}

export default ReviewItem;
