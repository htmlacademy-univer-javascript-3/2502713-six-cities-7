import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { cities } from '../cities';
import { SortType } from '../sorting';
import { review } from '../test-data';
import CityList from './city-list';
import CommentForm from './comment-form';
import EmptyCityOffers from './empty-city-offers';
import ReviewItem from './review-item';
import ReviewsList from './reviews-list';
import SortingOptions from './sorting-options';
import Spinner from './spinner';

afterEach(cleanup);

describe('Catalog components', () => {
  it('passes the chosen city to the parent once per click', async () => {
    const onCityChange = vi.fn();
    render(<CityList cities={cities} selectedCity='Paris' onCityChange={onCityChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Hamburg' }));
    expect(onCityChange).toHaveBeenCalledTimes(1);
    expect(onCityChange).toHaveBeenCalledWith('Hamburg');
  });

  it('reports the selected sort order and restores focus to the toggle', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<SortingOptions value={SortType.Popular} onChange={onChange} />);
    const toggle = screen.getByRole('button', { name: 'Sort by Popular' });
    await user.click(toggle);
    expect(screen.getByRole('button', { pressed: true })).toHaveTextContent('Popular');
    await user.click(screen.getByRole('button', { name: 'Top rated first' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(SortType.TopRatedFirst);
    expect(toggle).toHaveFocus();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps sorting open while tabbing inside and dismisses it on Escape or focus loss', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        <SortingOptions value={SortType.Popular} onChange={onChange} />
        <button type='button'>Outside</button>
      </>
    );
    const toggle = screen.getByRole('button', { name: 'Sort by Popular' });
    await user.click(toggle);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Popular' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(toggle).toHaveFocus();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByRole('button', { name: 'Outside' }));
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('lists the cities in order and marks only the selected city', () => {
    render(<CityList cities={cities} selectedCity='Hamburg' onCityChange={vi.fn()} />);
    const list = within(screen.getByRole('region', { name: 'Cities' }));
    expect(list.getAllByRole('button').map((button) => button.textContent)).toEqual(cities);
    expect(list.getByRole('button', { pressed: true })).toHaveTextContent('Hamburg');
  });

  it('names the city when no offers are available', () => {
    render(<EmptyCityOffers city='Cologne' />);
    expect(screen.getByText('No places to stay available')).toBeInTheDocument();
    expect(screen.getByText(/at the moment in Cologne/)).toBeInTheDocument();
  });

  it.each(Object.values(SortType))('shows %s with the sorting menu closed', (sortType) => {
    render(<SortingOptions value={sortType} onChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: `Sort by ${sortType}`, expanded: false })).toHaveTextContent(sortType);
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('announces the default loading message', () => {
    render(<Spinner />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading offers…');
  });

  it('announces a custom loading message', () => {
    render(<Spinner label='Checking sign-in status…' />);
    expect(screen.getByRole('status')).toHaveTextContent('Checking sign-in status…');
  });
});

describe('Review components', () => {
  it('renders the author, avatar, comment and month of the review', () => {
    render(<ReviewItem review={review} />);
    expect(screen.getByText(review.user.name)).toBeInTheDocument();
    expect(screen.getByRole('img')).toHaveAttribute('src', review.user.avatarUrl);
    expect(screen.getByText(review.comment)).toBeInTheDocument();
    expect(screen.getByText('January 2025')).toHaveAttribute('datetime', review.date);
  });

  it('shows the count and preserves the supplied review order', () => {
    const second = { ...review, id: 'second', comment: 'Excellent view.' };
    render(<ReviewsList reviews={[review, second]} />);
    expect(screen.getByRole('heading', { name: 'Reviews · 2' })).toBeInTheDocument();
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent(review.comment);
    expect(items[1]).toHaveTextContent(second.comment);
  });

  it('renders a zero count for an empty list', () => {
    render(<ReviewsList reviews={[]} />);
    expect(screen.getByRole('heading', { name: 'Reviews · 0' })).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('renders a blank review form with five unselected ratings and a disabled submit button', () => {
    render(<CommentForm onSubmit={vi.fn()} />);
    expect(screen.getAllByRole('radio', { checked: false })).toHaveLength(5);
    const input = screen.getByRole('textbox', { name: 'Your review' });
    expect(input).toHaveValue('');
    expect(input).toHaveAttribute('minlength', '50');
    expect(input).toHaveAttribute('maxlength', '300');
    expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
  });
});
