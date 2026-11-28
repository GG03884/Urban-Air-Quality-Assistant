import { CircleMarker, MapContainer, Popup, TileLayer, useMapEvents } from 'react-leaflet';
import { HAZARD_TYPES, timeAgo } from '../lib/community.js';

const HAZARD_COLORS = {
  burning: '#6E353B',
  construction: '#7A5218',
  traffic: '#55606a',
};

function ClickToPick({ onPick }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lon: e.latlng.lng }) });
  return null;
}

export default function HazardMap({ center, hazards, picked, onPick }) {
  return (
    <MapContainer
      center={[center.lat, center.lon]}
      zoom={14}
      scrollWheelZoom={false}
      className="h-72 w-full sm:h-96"
      aria-label="Neighbourhood map of reported smoke and dust"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ClickToPick onPick={onPick} />

      <CircleMarker
        center={[center.lat, center.lon]}
        radius={9}
        pathOptions={{ color: '#2D5A4C', fillColor: '#D8EAE2', fillOpacity: 1, weight: 3 }}
      >
        <Popup>Your home area</Popup>
      </CircleMarker>

      {hazards.map((h) => (
        <CircleMarker
          key={h.id}
          center={[h.lat, h.lon]}
          radius={14}
          pathOptions={{ color: HAZARD_COLORS[h.type], fillColor: HAZARD_COLORS[h.type], fillOpacity: 0.35, weight: 2 }}
        >
          <Popup>
            <strong>{HAZARD_TYPES[h.type].label}</strong>
            <br />
            {h.note && (
              <>
                {h.note}
                <br />
              </>
            )}
            Reported {timeAgo(h.at)}
            {h.sample ? ' (sample)' : ''}
          </Popup>
        </CircleMarker>
      ))}

      {picked && (
        <CircleMarker
          center={[picked.lat, picked.lon]}
          radius={12}
          pathOptions={{ color: '#2C3539', fillColor: '#FFFFFF', fillOpacity: 0.9, weight: 3, dashArray: '4 4' }}
        >
          <Popup>New report goes here</Popup>
        </CircleMarker>
      )}
    </MapContainer>
  );
}
