import { useMemo } from 'react';
import { ComposableMap, Geographies, Geography, ZoomableGroup } from 'react-simple-maps';
import { scaleLinear } from 'd3-scale';
import countries from 'i18n-iso-countries';
import enLocale from 'i18n-iso-countries/langs/en.json';

countries.registerLocale(enLocale);

const featuresUrl = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

interface CountryData {
  countryId: string; // ISO alpha-3
  visits: number;
}

interface WorldMapProps {
  data: CountryData[];
}

export function WorldMap({ data }: WorldMapProps) {
  const colorScale = useMemo(() => {
    const maxVisits = Math.max(...data.map((d) => d.visits), 1);
    return scaleLinear<string>()
      .domain([0, maxVisits])
      .range(['#e2e8f0', '#2563eb']);
  }, [data]);

  const dataMap = useMemo(() => {
    // Map Alpha-3 to Numeric ID to match TopoJSON geo.id
    const map = new Map<string, number>();
    data.forEach((d) => {
      const numericId = countries.alpha3ToNumeric(d.countryId);
      if (numericId) {
        map.set(numericId, d.visits);
      }
    });
    return map;
  }, [data]);

  return (
    <div className="w-full h-full min-h-[400px] flex items-center justify-center bg-slate-50 rounded-xl overflow-hidden border border-slate-200">
      <ComposableMap projectionConfig={{ scale: 140 }} width={800} height={400} style={{ width: "100%", height: "100%" }}>
        <ZoomableGroup center={[0, 20]}>
          <Geographies geography={featuresUrl}>
            {({ geographies }) =>
              geographies.map((geo) => {
                // The world-atlas topojson uses 'id' for the numeric code.
                const countryCode = geo.id;
                const visits = countryCode ? dataMap.get(countryCode) || 0 : 0;
                
                return (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      fill={visits > 0 ? colorScale(visits) : '#f1f5f9'}
                      stroke="#cbd5e1"
                      strokeWidth={0.5}
                      style={{
                        default: { outline: 'none' },
                        hover: { fill: visits > 0 ? colorScale(visits) : '#e2e8f0', outline: 'none', cursor: 'pointer' },
                        pressed: { outline: 'none' },
                      }}
                    >
                      <title>{geo.properties ? geo.properties.name : 'Unknown'}: {visits} visits</title>
                    </Geography>
                );
              })
            }
          </Geographies>
        </ZoomableGroup>
      </ComposableMap>
      
      {/* Legend */}
      <div className="absolute bottom-4 right-4 bg-white p-3 rounded-lg shadow-sm border border-slate-200 flex items-center gap-2 text-xs text-slate-600">
        <span>0</span>
        <div className="w-24 h-2 bg-gradient-to-r from-slate-200 to-blue-600 rounded"></div>
        <span>Max</span>
      </div>
    </div>
  );
}
