import { Fragment, useState, type ChangeEvent, type FormEvent } from 'react';
import type { ReviewDraft } from '../types/offer';

const ReviewLength = { Min: 50, Max: 300 } as const;
const RATING_OPTIONS = [
  { value: 5, title: 'perfect' },
  { value: 4, title: 'good' },
  { value: 3, title: 'not bad' },
  { value: 2, title: 'badly' },
  { value: 1, title: 'terribly' },
];

type SubmitStatus = 'idle' | 'sending' | 'error';

type CommentFormProps = {
  onSubmit: (draft: ReviewDraft) => Promise<void>;
};

function CommentForm({ onSubmit }: CommentFormProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const isSending = status === 'sending';
  const isValid = rating > 0 && comment.trim().length >= ReviewLength.Min && comment.length <= ReviewLength.Max;

  function handleRatingChange(event: ChangeEvent<HTMLInputElement>) {
    setRating(Number(event.target.value));
  }

  function handleCommentChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setComment(event.target.value);
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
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
    <form className='reviews__form form' onSubmit={(event) => void handleFormSubmit(event)}>
      <label className='reviews__label form__label' htmlFor='review'>Your review</label>
      <div className='reviews__rating-form form__rating'>
        {RATING_OPTIONS.map((option) => (
          <Fragment key={option.value}>
            <input
              className='form__rating-input visually-hidden'
              name='rating'
              value={option.value}
              id={`${option.value}-stars`}
              type='radio'
              checked={rating === option.value}
              disabled={isSending}
              onChange={handleRatingChange}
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
        onChange={handleCommentChange}
        minLength={ReviewLength.Min}
        maxLength={ReviewLength.Max}
        disabled={isSending}
        required
      />
      <div className='reviews__button-wrapper'>
        <p className='reviews__help'>
          To submit review please make sure to set <span className='reviews__star'>rating</span> and describe your stay with at least <b className='reviews__text-amount'>{ReviewLength.Min} characters</b>.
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
