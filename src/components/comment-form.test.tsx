import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CommentForm from './comment-form';

describe('Comment form', () => {
  afterEach(cleanup);

  it('ignores surrounding spaces for the minimum length and submits the trimmed review', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<CommentForm onSubmit={onSubmit} />);
    await user.click(screen.getByRole('radio', { name: 'perfect' }));
    const input = screen.getByRole('textbox', { name: 'Your review' });
    const submit = screen.getByRole('button', { name: 'Submit' });
    await user.click(input);
    await user.paste(`  ${'a'.repeat(49)}  `);
    await user.click(submit);
    expect(onSubmit).not.toHaveBeenCalled();
    await user.clear(input);
    await user.paste(`  ${'a'.repeat(50)}  `);
    await user.click(submit);
    expect(onSubmit).toHaveBeenCalledWith({ rating: 5, comment: 'a'.repeat(50) });
  });

  it('requires a rating and at least 50 characters before submission', async () => {
    const user = userEvent.setup();
    render(<CommentForm onSubmit={vi.fn()} />);
    const submit = screen.getByRole('button', { name: 'Submit' });
    const comment = screen.getByRole('textbox', { name: 'Your review' });

    expect(submit).toBeDisabled();
    await user.type(comment, 'a'.repeat(49));
    await user.click(screen.getByRole('radio', { name: 'perfect' }));
    expect(submit).toBeDisabled();

    await user.type(comment, 'a');
    expect(comment).toHaveValue('a'.repeat(50));
    expect(submit).toBeEnabled();

    await user.click(screen.getByRole('radio', { name: 'good' }));
    expect(screen.getByRole('radio', { name: 'good' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'perfect' })).not.toBeChecked();

    await user.clear(comment);
    expect(submit).toBeDisabled();
  });

  it('prevents entering more than 300 characters and accepts the full 300', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<CommentForm onSubmit={onSubmit} />);
    await user.click(screen.getByRole('radio', { name: 'good' }));
    const comment = screen.getByRole('textbox', { name: 'Your review' });
    await user.click(comment);
    await user.paste('x'.repeat(301));
    expect(comment).toHaveValue('x'.repeat(300));
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onSubmit).toHaveBeenCalledWith({ rating: 4, comment: 'x'.repeat(300) });
  });

  it('keeps the draft and allows retrying after a failed submission', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValueOnce(undefined);
    render(<CommentForm onSubmit={onSubmit} />);
    const text = 'The apartment was comfortable and the location was excellent.';
    const comment = screen.getByRole('textbox', { name: 'Your review' });

    await user.type(comment, text);
    expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
    await user.click(screen.getByRole('radio', { name: 'good' }));
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(comment).toHaveValue(text);
    expect(screen.getByRole('radio', { name: 'good' })).toBeChecked();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not submit your review');
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onSubmit).toHaveBeenLastCalledWith({ rating: 4, comment: text });
    expect(comment).toHaveValue('');
    expect(screen.getByRole('radio', { name: 'good' })).not.toBeChecked();
  });

  it('disables the form until the submission finishes', async () => {
    let finishSubmission: () => void;
    const pending = new Promise<void>((resolve) => {
      finishSubmission = resolve;
    });
    const user = userEvent.setup();
    render(<CommentForm onSubmit={() => pending} />);
    const input = screen.getByRole('textbox', { name: 'Your review' });
    const rating = screen.getByRole('radio', { name: 'good' });
    await user.type(input, 'The room was very comfortable and the location was excellent.');
    await user.click(rating);
    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(input).toBeDisabled();
    expect(rating).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Sending…' })).toBeDisabled();
    await act(async () => {
      finishSubmission();
      await pending;
    });
    expect(input).toBeEnabled();
    expect(input).toHaveValue('');
  });
});
