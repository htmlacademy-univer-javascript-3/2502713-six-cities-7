import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { amsterdamOffers, parisOffers } from '../test-data';
import OffersMap from './map';

describe('OffersMap', () => {
  afterEach(cleanup);

  it('replaces the markers and reapplies the active icon when the offers change', () => {
    const [first, second] = parisOffers;
    const center = first.city.location;
    const { rerender } = render(<OffersMap center={center} offers={parisOffers} activeOfferId={first.id} />);
    expect(screen.getByRole('img', { name: first.title })).toHaveAttribute('src', '/img/pin-active.svg');

    const renamed = { ...first, title: 'Updated rental' };
    rerender(<OffersMap center={center} offers={[renamed]} activeOfferId={first.id} />);
    expect(screen.queryByRole('img', { name: second.title })).not.toBeInTheDocument();
    expect(screen.getByRole('img')).toHaveAccessibleName(renamed.title);
    expect(screen.getByRole('img')).toHaveAttribute('src', '/img/pin-active.svg');

    rerender(<OffersMap center={center} offers={amsterdamOffers} activeOfferId={first.id} />);
    expect(screen.getAllByRole('img')).toHaveLength(amsterdamOffers.length);
    screen.getAllByRole('img').forEach((pin) => expect(pin).toHaveAttribute('src', '/img/pin.svg'));
  });

  it('zooms in and out using the Leaflet controls', async () => {
    const user = userEvent.setup();
    const center = { ...parisOffers[0].city.location, zoom: 18 };
    render(<OffersMap center={center} offers={parisOffers} activeOfferId={null} />);
    const zoomIn = screen.getByRole('button', { name: 'Zoom in' });
    expect(zoomIn).not.toHaveClass('leaflet-disabled');
    await user.click(zoomIn);
    expect(zoomIn).toHaveClass('leaflet-disabled');
    await user.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(zoomIn).not.toHaveClass('leaflet-disabled');
  });
});
