import { useMemo } from 'react';
import type { Review } from '../types/offer';
import ReviewItem from './review-item';

const MAX_REVIEWS = 10;

type ReviewsListProps = {
  reviews: Review[];
};

function ReviewsList({ reviews }: ReviewsListProps) {
  const latestReviews = useMemo(() => [...reviews]
    .sort((first, second) => Date.parse(second.date) - Date.parse(first.date))
    .slice(0, MAX_REVIEWS), [reviews]);

  return (
    <>
      <h2 className='reviews__title'>Reviews · <span className='reviews__amount'>{reviews.length}</span></h2>
      <ul className='reviews__list'>
        {latestReviews.map((review) => <ReviewItem key={review.id} review={review} />)}
      </ul>
    </>
  );
}

export default ReviewsList;
