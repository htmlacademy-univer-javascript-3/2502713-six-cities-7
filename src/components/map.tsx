import { memo, useEffect, useRef } from 'react';
import { Icon, Map as LeafletMap, latLngBounds, layerGroup, marker, tileLayer } from 'leaflet';
import type { Marker } from 'leaflet';
import type { Offer } from '../types/offer';
import 'leaflet/dist/leaflet.css';

type MapProps = {
  center: Offer['location'];
  offers: Offer[];
} & (
  | { activeOfferId: Offer['id'] | null; currentOffer?: never }
  | { currentOffer: Pick<Offer, 'id' | 'title' | 'location'>; activeOfferId?: never }
);

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_OPTIONS = {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  maxZoom: 19,
};
const MAP_PADDING = 40;
const ACTIVE_MARKER_OFFSET = 1000;

const OFFER_ICON = new Icon({
  iconUrl: '/img/pin.svg',
  iconSize: [27, 39],
  iconAnchor: [13.5, 39],
});

const ACTIVE_OFFER_ICON = new Icon({
  ...OFFER_ICON.options,
  iconUrl: '/img/pin-active.svg',
});

function OffersMap({ center: { latitude, longitude, zoom }, offers, activeOfferId, currentOffer }: MapProps) {
  const variant = currentOffer ? 'offer' : 'cities';
  const highlightedId = currentOffer ? currentOffer.id : activeOfferId;
  const containerRef = useRef<HTMLElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersByIdRef = useRef(new Map<Offer['id'], Marker>());

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    const map = new LeafletMap(containerRef.current);
    mapRef.current = map;

    tileLayer(TILE_URL, TILE_OPTIONS).addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    const points = currentOffer ? [currentOffer, ...offers] : offers;
    if (points.length > 0 && map.getSize().x > 0 && map.getSize().y > 0) {
      const bounds = latLngBounds(points.map(({ location }) => [location.latitude, location.longitude]));
      map.fitBounds(bounds, { padding: [MAP_PADDING, MAP_PADDING], maxZoom: zoom, animate: false });
    } else {
      map.setView([latitude, longitude], zoom, { animate: false });
    }

    const markers = layerGroup().addTo(map);
    const markersById = markersByIdRef.current;

    points.forEach((offer) => {
      const offerMarker = marker([offer.location.latitude, offer.location.longitude], {
        icon: OFFER_ICON,
        title: offer.title,
        alt: offer.title,
      }).addTo(markers);
      markersById.set(offer.id, offerMarker);
    });

    return () => {
      markers.remove();
      markersById.clear();
    };
  }, [offers, currentOffer, latitude, longitude, zoom]);

  useEffect(() => {
    const activeMarker = highlightedId === null ? undefined : markersByIdRef.current.get(highlightedId);
    if (!activeMarker) {
      return;
    }

    activeMarker.setIcon(ACTIVE_OFFER_ICON).setZIndexOffset(ACTIVE_MARKER_OFFSET);
    return () => {
      activeMarker.setIcon(OFFER_ICON).setZIndexOffset(0);
    };
  }, [highlightedId, offers, currentOffer, latitude, longitude, zoom]);

  return <section className={`${variant}__map map`} ref={containerRef} aria-label='Rental offers map' />;
}

const MemoizedOffersMap = memo(OffersMap);
export default MemoizedOffersMap;
