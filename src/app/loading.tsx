import { AecsBrand } from '@/components/AecsBrand';
export default function Loading() {
  return (
    <main className="boarding" role="status">
      <AecsBrand />
      <div className="flight-track" />
      <span>Loading your page…</span>
    </main>
  );
}
