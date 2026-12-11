import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet'
import L from 'leaflet'

const pin = (bg, text) => L.divIcon({
  className: '',
  html: `<div class="pin" style="background:${bg}"><span>${text ?? ''}</span></div>`,
  iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -28],
})

// points: [{ id, lat, lng, tone, label, popup }]
export default function MapView({ center, radiusKm, points, me, height }) {
  return (
    <div className="map" style={height ? { height } : undefined}>
      <MapContainer center={[center.lat, center.lng]} zoom={12} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />
        {radiusKm && <Circle center={[center.lat, center.lng]} radius={radiusKm * 1000} pathOptions={{ color: '#2B6A4E', weight: 1.5, fillColor: '#CDEBDC', fillOpacity: 0.18, dashArray: '6 6' }} />}
        {me && <Marker position={[me.lat, me.lng]} icon={pin(`var(--${me.tone})`, 'You')}><Popup>{me.label}</Popup></Marker>}
        {points.map((p) => (
          <Marker key={p.id} position={[p.lat, p.lng]} icon={pin(`var(--${p.tone})`, p.label)}>
            <Popup>{p.popup}</Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  )
}
