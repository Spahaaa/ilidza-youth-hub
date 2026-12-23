import 'leaflet/dist/leaflet.css'
import { CircleMarker, LayerGroup, LayersControl, MapContainer, Popup, TileLayer } from 'react-leaflet'
import { useI18n } from '@/i18n'
import { directionsLink } from '@/lib/contacts'
import type { Contact } from '@/lib/contacts'

const CENTER: [number, number] = [43.8293, 18.3087] // the center of Ilidža, where most places are
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services'

// Leaflet draws the map. The satellite pictures come from Esri and the streets from OpenStreetMap,
// so it needs the internet.
export function PlacesMap({ places }: { places: Contact[] }) {
  const { lang, t } = useI18n()
  return (
    // "isolate" keeps the map below the menu. Without scrollWheelZoom, the mouse wheel still scrolls the page.
    <MapContainer
      center={CENTER}
      zoom={16}
      scrollWheelZoom={false}
      className="isolate h-[60svh] min-h-80 rounded-2xl border shadow-sm"
    >
      <LayersControl position="bottomright" collapsed={false}>
        <LayersControl.BaseLayer checked name={t('map.satellite')}>
          {/* Three layers on top of each other: the photo, the streets with their names, the names of places */}
          <LayerGroup>
            <TileLayer
              url={`${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`}
              attribution="Esri, Maxar, Earthstar Geographics, and the GIS User Community"
            />
            <TileLayer url={`${ESRI}/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}`} />
            <TileLayer url={`${ESRI}/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}`} />
          </LayerGroup>
        </LayersControl.BaseLayer>
        <LayersControl.BaseLayer name={t('map.streets')}>
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />
        </LayersControl.BaseLayer>
      </LayersControl>
      {places.map(
        ({ name, about, address = name.bs, position }) =>
          position && (
            <CircleMarker key={name.en} center={position} radius={9} className="fill-accent stroke-white" weight={2} fillOpacity={1}>
              <Popup maxWidth={240}>
                <strong className="text-base">{name[lang]}</strong>
                <br />
                {about[lang]}
                <br />
                <a href={directionsLink(address)} target="_blank" rel="noopener noreferrer">
                  {t('map.directions')}
                </a>
              </Popup>
            </CircleMarker>
          ),
      )}
    </MapContainer>
  )
}
