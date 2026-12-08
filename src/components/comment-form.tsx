import { Fragment, useState, type FormEvent } from 'react';
import type { ReviewDraft } from '../types/offer';

const ratingOptions = [
  { value: 5, title: 'perfect' },
  { value: 4, title: 'good' },
  { value: 3, title: 'not bad' },
  { value: 2, title: 'badly' },
  { value: 1, title: 'terribly' },
];

type CommentFormProps = {
  onSubmit: (draft: ReviewDraft) => Promise<void>;
};

function CommentForm({ onSubmit }: CommentFormProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle');
  const isSending = status === 'sending';
  const isValid = rating > 0 && comment.trim().length >= 50 && comment.length <= 300;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid || isSending) {
      return;
    }
    setStatus('sending');
    try {
      await onSubmit({ rating, comment: comment.trim() });
      setComment('');
      setRating(0);
      setStatus('idle');
    } catch {
      setStatus('error');
    }
  }

  return (
    <form className='reviews__form form' onSubmit={(event) => void handleSubmit(event)}>
      <label className='reviews__label form__label' htmlFor='review'>Your review</label>
      <div className='reviews__rating-form form__rating'>
        {ratingOptions.map((option) => (
          <Fragment key={option.value}>
            <input
              className='form__rating-input visually-hidden'
              name='rating'
              value={option.value}
              id={`${option.value}-stars`}
              type='radio'
              checked={rating === option.value}
              disabled={isSending}
              onChange={() => setRating(option.value)}
              aria-label={option.title}
              required
            />
            <label htmlFor={`${option.value}-stars`} className='reviews__rating-label form__rating-label' title={option.title}>
              <svg className='form__star-image' width='37' height='33'><use xlinkHref='#icon-star' /></svg>
            </label>
          </Fragment>
        ))}
      </div>
      <textarea
        className='reviews__textarea form__textarea'
        id='review'
        name='review'
        placeholder='Tell how was your stay, what you like and what can be improved'
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        minLength={50}
        maxLength={300}
        disabled={isSending}
        required
      />
      <div className='reviews__button-wrapper'>
        <p className='reviews__help'>
          To submit review please make sure to set <span className='reviews__star'>rating</span> and describe your stay with at least <b className='reviews__text-amount'>50 characters</b>.
        </p>
        <button className='reviews__submit form__submit button' type='submit' disabled={!isValid || isSending}>
          {isSending ? 'Sending…' : 'Submit'}
        </button>
      </div>
      {status === 'error' && <p role='alert'>Could not submit your review. Please try again.</p>}
    </form>
  );
}

export default CommentForm;
