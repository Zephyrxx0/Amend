// UI-SPEC line 139: loading state shown by Next.js while route segment loads
export default function Loading() {
  return (
    <div className="grid h-screen w-screen place-items-center bg-stone-50">
      <p className="text-sm text-stone-500">Loading map...</p>
    </div>
  );
}
