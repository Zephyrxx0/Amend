import dynamic from "next/dynamic";

// SSR disabled — Google Maps JS + deck.gl require window/document
// UI-SPEC line 139: loading state text "Loading map..."
const MapContainer = dynamic(
  () => import("@/components/map/MapContainer").then((m) => m.MapContainer),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-screen w-screen place-items-center bg-stone-50">
        <p className="text-sm text-stone-500">Loading map...</p>
      </div>
    ),
  }
);

export default function HomePage() {
  return <MapContainer />;
}
