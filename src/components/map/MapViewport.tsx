import React from 'react';
import { useResort } from '../../state/ResortContext.js';
import { GeographicMap } from './GeographicMap.js';
import { PisteMapView } from './PisteMapView.js';

class MapErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-slate-100 p-6 text-center text-sm text-slate-600">
          Map view encountered an error. Try switching between Geographic Map and Piste Map above.
        </div>
      );
    }
    return this.props.children;
  }
}

export function MapViewport() {
  const { mapMode } = useResort();

  return (
    <section
      data-testid="map-viewport"
      data-map-mode={mapMode}
      className="relative h-[52vh] min-h-[340px] w-full flex-1 lg:h-full lg:min-h-0"
    >
      <MapErrorBoundary>
        {mapMode === 'geo' ? <GeographicMap /> : <PisteMapView />}
      </MapErrorBoundary>
    </section>
  );
}
