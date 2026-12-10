// Pulse Dots adapted from movin.design (MIT-0).
export function MapLoading() {
  return (
    <div className="map-loading" role="status">
      <span className="map-loading-dots" aria-hidden="true"><i /><i /><i /></span>
      <span>Loading street map</span>
    </div>
  );
}
