import { MapPin, Navigation, ExternalLink } from 'lucide-react';

const LocationMapPreview = ({
  latitude,
  longitude,
  sharedAt,
  showDirections = false,
  compact = false,
}) => {
  if (latitude == null || longitude == null) return null;

  const lat = Number(latitude);
  const lng = Number(longitude);
  const delta = 0.008;
  const bbox = `${lng - delta}%2C${lat - delta}%2C${lng + delta}%2C${lat + delta}`;
  const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
  const osmDirectionsUrl = `https://www.openstreetmap.org/directions?to=${lat}%2C${lng}`;
  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-1.5 font-semibold text-slate-700">
          <MapPin className="h-3.5 w-3.5 text-orange-600" />
          <span>
            {lat.toFixed(5)}, {lng.toFixed(5)}
          </span>
        </div>
        {sharedAt && (
          <span className="text-[11px] text-slate-400">
            Updated {new Date(sharedAt).toLocaleTimeString()}
          </span>
        )}
      </div>

      <iframe
        title={`Customer location ${lat}, ${lng}`}
        src={embedUrl}
        className={`w-full border-0 ${compact ? 'h-40' : 'h-48'}`}
        loading="lazy"
      />

      {showDirections && (
        <div className="grid grid-cols-1 gap-2 border-t border-slate-200 bg-white p-2.5 sm:grid-cols-2">
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-orange-700"
          >
            <Navigation className="h-3.5 w-3.5" />
            Go to Location (Google Maps)
          </a>
          <a
            href={osmDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Directions (OpenStreetMap)
          </a>
        </div>
      )}
    </div>
  );
};

export default LocationMapPreview;
