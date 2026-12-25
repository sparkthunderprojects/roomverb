'use client';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export type Pin = { id: string; lat: number; lng: number; label: string; title: string };
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

/** OpenStreetMap with price pins. With `area`, shows a circle instead: the exact address is never published. */
export default function RoomMap({ pins, area, className }: { pins: Pin[]; area?: boolean; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(pins);
  useEffect(() => {
    if (!el.current) return;
    const list: Pin[] = JSON.parse(key);
    const map = L.map(el.current, { scrollWheelZoom: false }).setView([54, -2.5], 5);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
    list.forEach((p) => {
      if (area) { L.circle([p.lat, p.lng], { radius: 350, color: '#007cf0', fillOpacity: 0.15 }).addTo(map); return; }
      L.marker([p.lat, p.lng], { icon: L.divIcon({ className: 'rv-pin-wrap', html: `<span class="rv-pin">${esc(p.label)}</span>`, iconSize: [0, 0] }) })
        .bindPopup(`<a href="/rooms/${encodeURIComponent(p.id)}">${esc(p.title)}</a>`).addTo(map);
    });
    if (list.length) map.fitBounds(L.latLngBounds(list.map((p) => [p.lat, p.lng] as [number, number])).pad(0.2), { maxZoom: area ? 15 : 14 });
    return () => { map.remove(); };
  }, [key, area]);
  return <div ref={el} className={`z-0 overflow-hidden rounded-xl border border-slate-200 ${className || 'h-80'}`} />;
}
