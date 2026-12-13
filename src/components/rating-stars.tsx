const MAX_RATING = 5;

type RatingStarsProps = {
  rating: number;
  variant: 'offer' | 'place-card' | 'reviews';
};

function RatingStars({ rating, variant }: RatingStarsProps) {
  const stars = Math.round(rating);
  const width = `${stars / MAX_RATING * 100}%`;

  return (
    <div className={`${variant}__stars rating__stars`}>
      <span style={{ width }} />
      <span className='visually-hidden'>Rating {stars} out of {MAX_RATING}</span>
    </div>
  );
}

export default RatingStars;
