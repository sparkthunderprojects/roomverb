'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { SaveButton } from '@/components/save-button';
import { ROOM_TYPE, availability } from '@/lib/rooms';
import type { PublicRoom } from '@/lib/data';
import { Layers, PenLine, Ruler, X, Check } from 'lucide-react';
export type MapRoom = PublicRoom;
import { placesInBounds, supermarketsInBounds, type Place, type PlaceKind } from '@/lib/places';

type Tool = 'none' | 'draw' | 'measure';
type BaseLayer = 'street' | 'light' | 'satellite';

const OSM = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
};
const TILES: Record<BaseLayer, { url: string; attribution: string; className?: string }> = {
  street: { ...OSM, className: 'rv-tiles-soft' },
  // "light" = OSM tiles desaturated via CSS for a calmer, Stayfect-style backdrop
  light: { ...OSM, className: 'rv-tiles-light' },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
  },
};

type Detail = 'crime' | 'noise' | 'air' | 'cycling' | 'stations' | 'schools' | 'gps' | 'hospitals' | 'supermarkets' | 'flood' | 'listed' | 'conservation';
const DETAIL_GROUPS: { title: string; items: { id: Detail; label: string; blurb: string; colour: string }[] }[] = [
  {
    title: 'Map details',
    items: [
      { id: 'crime', label: 'Crime', blurb: 'Reported crimes by street (zoom in)', colour: '#dc2626' },
      { id: 'noise', label: 'Road noise', blurb: 'Modelled road noise, England', colour: '#ea580c' },
      { id: 'air', label: 'Air quality', blurb: 'Nitrogen dioxide, yearly average', colour: '#4f46e5' },
      { id: 'cycling', label: 'Cycling', blurb: 'Cycle routes and lanes', colour: '#0d9488' },
    ],
  },
  {
    title: 'Nearby places',
    items: [
      { id: 'stations', label: 'Train and tube stations', blurb: 'Rail, underground, tram and metro', colour: '#2563eb' },
      { id: 'schools', label: 'Schools', blurb: 'Primary, secondary and more', colour: '#d97706' },
      { id: 'gps', label: 'GP surgeries', blurb: 'NHS GP practices', colour: '#059669' },
      { id: 'hospitals', label: 'Hospitals', blurb: 'NHS and private hospital sites', colour: '#e11d48' },
      { id: 'supermarkets', label: 'Supermarkets', blurb: 'From OpenStreetMap, zoom in', colour: '#0891b2' },
    ],
  },
  {
    title: 'Planning and risk',
    items: [
      { id: 'flood', label: 'Flood zones', blurb: 'Rivers and sea, zones 2 and 3', colour: '#2563eb' },
      { id: 'listed', label: 'Listed buildings', blurb: 'Grades I, II* and II', colour: '#92400e' },
      { id: 'conservation', label: 'Conservation areas', blurb: 'Only where councils publish them', colour: '#a16207' },
    ],
  },
];
const ALL_OFF: Record<Detail, boolean> = { crime: false, noise: false, air: false, cycling: false, stations: false, schools: false, gps: false, hospitals: false, supermarkets: false, flood: false, listed: false, conservation: false };
type PlaceKey = PlaceKind | 'supermarkets';
const PLACE_STYLE: Record<PlaceKey, { colour: string; minZoom: number; label: string; glyph: string }> = {
  stations: { colour: '#2563eb', minZoom: 11, label: 'Stations', glyph: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M8 21l2-4M16 21l-2-4"/>' },
  schools: { colour: '#d97706', minZoom: 13, label: 'Schools', glyph: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>' },
  gps: { colour: '#059669', minZoom: 13, label: 'GP surgeries', glyph: '<path d="M12 5v14M5 12h14"/>' },
  hospitals: { colour: '#e11d48', minZoom: 11, label: 'Hospitals', glyph: '<path d="M7 5v14M17 5v14M7 12h10"/>' },
  supermarkets: { colour: '#0891b2', minZoom: 14, label: 'Supermarkets', glyph: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 4h3l2.5 11h10l2-8H7"/>' },
};
const PLACE_MAX = 250;
type LayerInfo = { status: 'zoom' | 'loading' | 'ok' | 'error'; count?: number; capped?: boolean };
const PLANNING: Record<'flood' | 'listed' | 'conservation', { dataset: string; minZoom: number; limit: number }> = {
  flood: { dataset: 'flood-risk-zone', minZoom: 14, limit: 500 },
  listed: { dataset: 'listed-building', minZoom: 15, limit: 500 },
  conservation: { dataset: 'conservation-area', minZoom: 13, limit: 200 },
};
const escHtml = (t: string) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const NOISE_WMS = 'https://environment.data.gov.uk/spatialdata/road-noise-all-metrics-england-round-4/wms';
const AIR_WMS = 'https://ukair.maps.rcdo.co.uk/ukairserver/services/aq_amb_2024/NO2_viridis/MapServer/WMSServer';
const CYCLE_TILES = 'https://{s}.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png';
const CRIME_MIN_ZOOM = 14;
let crimeMonthCache: string | null = null;
async function latestCrimeMonth(): Promise<string> {
  if (crimeMonthCache) return crimeMonthCache;
  const r = await fetch('https://data.police.uk/api/crime-last-updated');
  const j: any = await r.json();
  crimeMonthCache = String(j.date).slice(0, 7);
  return crimeMonthCache;
}
const prettyMonth = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const prettyCat = (c: string) => c.replace(/-/g, ' ').replace(/^./, (x) => x.toUpperCase());

const formatPrice = (p: MapRoom) => `£${p.rent_pcm.toLocaleString('en-GB')}`;

function inPolygon(pt: [number, number], poly: L.LatLng[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].lat, yi = poly[i].lng, xj = poly[j].lat, yj = poly[j].lng;
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export default function LeafletMap({
  properties,
  highlightedId,
  onHover,
  onAreaChange,
  areaPolygon,
  onPolygon,
  overlayLeft,
  minimal,
}: {
  properties: MapRoom[];
  highlightedId?: string | null;
  onHover?: (id: string | null) => void;
  onAreaChange?: (ids: string[] | null) => void;
  /** The drawn search area currently in the URL; drawn on the map and used for a real search on the server */
  areaPolygon?: [number, number][] | null;
  onPolygon?: (pts: [number, number][] | null) => void;
  overlayLeft?: React.ReactNode;
  minimal?: boolean;
}) {
  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const pinsRef = useRef<L.LayerGroup | null>(null);
  const toolLayerRef = useRef<L.LayerGroup | null>(null);
  const areaLayerRef = useRef<L.Polygon | null>(null);
  const fittedKey = useRef<string>('');
  const drawnKey = useRef<string>('');

  const [coords, setCoords] = useState<Record<string, [number, number]>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [base, setBase] = useState<BaseLayer>('street');
  const [layersOpen, setLayersOpen] = useState(false);
  const [details, setDetails] = useState<Record<Detail, boolean>>(ALL_OFF);
  const [crimeInfo, setCrimeInfo] = useState<{ status: 'idle' | 'zoom' | 'loading' | 'ok' | 'toolarge' | 'error'; count?: number; month?: string }>({ status: 'idle' });
  const overlayRefs = useRef<Partial<Record<Detail, L.Layer>>>({});
  const crimeLayerRef = useRef<L.LayerGroup | null>(null);
  const placeLayerRef = useRef<L.LayerGroup | null>(null);
  const planLayerRefs = useRef<Partial<Record<'flood' | 'listed' | 'conservation', L.LayerGroup>>>({});
  const [layerInfo, setLayerInfo] = useState<Partial<Record<Detail, LayerInfo>>>({});
  const [tool, setTool] = useState<Tool>('none');
  const [points, setPoints] = useState<L.LatLng[]>([]);
  const [areaIds, setAreaIds] = useState<Set<string> | null>(null);

  const toolRef = useRef<Tool>('none');
  toolRef.current = tool;

  // Every room is published with an approximate (rounded) position
  useEffect(() => {
    const next: Record<string, [number, number]> = {};
    for (const p of properties) {
      if (p.latitude == null || p.longitude == null) continue;
      let h = 0;
      for (const ch of p.id) h = (h * 31 + ch.charCodeAt(0)) | 0;
      const j = (n: number) => ((((h >> n) & 255) / 255) - 0.5) * 0.004;
      next[p.id] = [p.latitude + j(0), p.longitude + j(8)];
    }
    setCoords(next);
  }, [properties]);

  // Init map once
  useEffect(() => {
    if (!elRef.current || mapRef.current) return;
    const map = L.map(elRef.current, { zoomControl: false, attributionControl: false, center: [53.48, -2.24], zoom: 11, scrollWheelZoom: !minimal });
    if (minimal) {
      // on a listing page the wheel scrolls the page; it only zooms the map after you click into it
      map.on('click', () => map.scrollWheelZoom.enable());
      map.on('mouseout', () => map.scrollWheelZoom.disable());
    }
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.attribution({ position: 'bottomright', prefix: false }).addTo(map);
    pinsRef.current = L.layerGroup().addTo(map);
    toolLayerRef.current = L.layerGroup().addTo(map);
    map.on('click', (e: L.LeafletMouseEvent) => {
      if (toolRef.current === 'none') {
        setSelectedId(null);
        return;
      }
      setPoints((pts) => [...pts, e.latlng]);
    });
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 50);
    return () => {
      map.remove();
      mapRef.current = null;
      tileRef.current = null;
    };
  }, []);

  // Base layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    tileRef.current?.remove();
    const t = TILES[base];
    tileRef.current = L.tileLayer(t.url, {
      attribution: t.attribution,
      className: t.className,
      maxZoom: 19,
    }).addTo(map);
    tileRef.current.bringToBack();
  }, [base]);

  const visible = useMemo(
    () => properties.filter((p) => coords[p.id] && (!areaIds || areaIds.has(p.id))),
    [properties, coords, areaIds],
  );

  // Pins
  useEffect(() => {
    const map = mapRef.current;
    const group = pinsRef.current;
    if (!map || !group) return;
    group.clearLayers();
    visible.forEach((p) => {
      const cls =
        'rv-pin' + (p.id === selectedId ? ' rv-selected' : p.id === highlightedId ? ' rv-active' : '');
      const marker = L.marker(coords[p.id], {
        icon: L.divIcon({
          className: 'rv-pin-wrap',
          html: `<span class="${cls}">${formatPrice(p)}</span>`,
          iconSize: [0, 0],
        }),
        zIndexOffset: p.id === selectedId || p.id === highlightedId ? 1000 : 0,
      });
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        // while drawing or measuring, a click on a pin counts as a click on the map
        if (toolRef.current !== 'none') return setPoints((pts) => [...pts, marker.getLatLng()]);
        setSelectedId(p.id);
      });
      marker.on('mouseover', () => onHover?.(p.id));
      marker.on('mouseout', () => onHover?.(null));
      marker.addTo(group);
    });
    // fit to results when the set of results changes (not on hover)
    const key = visible.map((p) => p.id).sort().join(',');
    if (visible.length && key !== fittedKey.current) {
      fittedKey.current = key;
      const b = L.latLngBounds(visible.map((p) => coords[p.id]));
      map.fitBounds(b, { padding: [60, 60], maxZoom: 15 });
    }
  }, [visible, coords, highlightedId, selectedId, onHover]);

  // Map details: government map tiles (noise, air quality) and cycling tiles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const make = (id: Detail): L.Layer | null => {
      if (id === 'noise')
        return L.tileLayer.wms(NOISE_WMS, { layers: 'Road_Noise_Lden_England_Round_4_All', format: 'image/png', transparent: true, version: '1.3.0', opacity: 0.7, attribution: 'Road noise &copy; Defra (OGL)' });
      if (id === 'air')
        return L.tileLayer.wms(AIR_WMS, { layers: '24', format: 'image/png', transparent: true, version: '1.3.0', opacity: 0.5, attribution: 'Air quality &copy; Defra UK-AIR (OGL)' });
      if (id === 'cycling')
        return L.tileLayer(CYCLE_TILES, { maxZoom: 20, subdomains: 'abc', opacity: 0.85, attribution: '<a href="https://www.cyclosm.org">CyclOSM</a> | Map data &copy; OpenStreetMap contributors' });
      return null;
    };
    (['noise', 'air', 'cycling'] as Detail[]).forEach((id) => {
      const have = overlayRefs.current[id];
      if (details[id] && !have) {
        const layer = make(id);
        if (layer) {
          layer.addTo(map);
          overlayRefs.current[id] = layer;
        }
      } else if (!details[id] && have) {
        have.remove();
        delete overlayRefs.current[id];
      }
    });
    tileRef.current?.bringToBack();
  }, [details]);

  // Crime: police.uk street-level crimes inside the visible map, redrawn as the map moves
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!crimeLayerRef.current) crimeLayerRef.current = L.layerGroup().addTo(map);
    const layer = crimeLayerRef.current;
    if (!details.crime) {
      layer.clearLayers();
      setCrimeInfo({ status: 'idle' });
      return;
    }
    let ctl: AbortController | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const load = async () => {
      if (map.getZoom() < CRIME_MIN_ZOOM) {
        layer.clearLayers();
        setCrimeInfo({ status: 'zoom' });
        return;
      }
      ctl?.abort();
      ctl = new AbortController();
      setCrimeInfo((c) => ({ ...c, status: 'loading' }));
      try {
        const month = await latestCrimeMonth();
        const b = map.getBounds();
        const poly = [`${b.getNorth()},${b.getWest()}`, `${b.getNorth()},${b.getEast()}`, `${b.getSouth()},${b.getEast()}`, `${b.getSouth()},${b.getWest()}`].join(':');
        const r = await fetch(`https://data.police.uk/api/crimes-street/all-crime?poly=${poly}&date=${month}`, { signal: ctl.signal });
        if (r.status === 503) {
          layer.clearLayers();
          setCrimeInfo({ status: 'toolarge', month });
          return;
        }
        if (!r.ok) throw new Error(String(r.status));
        const rows: any[] = await r.json();
        const spots = new Map<string, { lat: number; lng: number; street: string; n: number; cats: Map<string, number> }>();
        for (const c of rows) {
          const key = `${c.location.latitude},${c.location.longitude}`;
          let sp = spots.get(key);
          if (!sp) spots.set(key, (sp = { lat: Number(c.location.latitude), lng: Number(c.location.longitude), street: c.location.street?.name || '', n: 0, cats: new Map() }));
          sp.n++;
          sp.cats.set(c.category, (sp.cats.get(c.category) || 0) + 1);
        }
        layer.clearLayers();
        spots.forEach((sp) => {
          const colour = sp.n >= 15 ? '#991b1b' : sp.n >= 8 ? '#dc2626' : sp.n >= 4 ? '#f97316' : '#fbbf24';
          const top = Array.from(sp.cats.entries()).sort((a, c) => c[1] - a[1]).slice(0, 3).map(([k, v]) => `${prettyCat(k)} (${v})`).join('<br>');
          L.circleMarker([sp.lat, sp.lng], { radius: 6 + Math.min(16, Math.sqrt(sp.n) * 3), color: '#fff', weight: 1, fillColor: colour, fillOpacity: 0.7 })
            .bindTooltip(`<b>${sp.n} ${sp.n === 1 ? 'crime' : 'crimes'}</b> ${sp.street ? sp.street.replace(/[<>&]/g, '') : ''}<br>${top}`, { direction: 'top' })
            .addTo(layer);
        });
        setCrimeInfo({ status: 'ok', count: rows.length, month });
      } catch (e: any) {
        if (e?.name !== 'AbortError') setCrimeInfo({ status: 'error' });
      }
    };
    const soon = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(load, 450);
    };
    map.on('moveend', soon);
    load();
    return () => {
      map.off('moveend', soon);
      if (timer) clearTimeout(timer);
      ctl?.abort();
    };
  }, [details.crime]);

  // Nearby places: static open data (stations, schools, GPs, hospitals) and live supermarkets
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!placeLayerRef.current) placeLayerRef.current = L.layerGroup().addTo(map);
    const group = placeLayerRef.current;
    const kinds = (Object.keys(PLACE_STYLE) as PlaceKey[]).filter((k) => details[k]);
    if (!kinds.length) {
      group.clearLayers();
      setLayerInfo((cur) => {
        const next = { ...cur };
        (Object.keys(PLACE_STYLE) as PlaceKey[]).forEach((k) => delete next[k]);
        return next;
      });
      return;
    }
    let ctl: AbortController | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const load = async () => {
      ctl?.abort();
      const mine = (ctl = new AbortController());
      const z = map.getZoom();
      const b = map.getBounds();
      const bounds = { south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() };
      const c = map.getCenter();
      const info: Partial<Record<Detail, LayerInfo>> = {};
      const shown: Place[] = [];
      await Promise.all(
        kinds.map(async (k) => {
          if (z < PLACE_STYLE[k].minZoom) {
            info[k] = { status: 'zoom' };
            return;
          }
          try {
            const list = k === 'supermarkets' ? await supermarketsInBounds(bounds, mine.signal) : await placesInBounds(k, bounds);
            const near = list.map((p) => ({ p, d: (p.lat - c.lat) ** 2 + (p.lng - c.lng) ** 2 })).sort((a, d) => a.d - d.d).slice(0, PLACE_MAX);
            near.forEach((x) => shown.push(x.p));
            info[k] = { status: 'ok', count: list.length, capped: list.length > PLACE_MAX };
          } catch (e: any) {
            if (e?.name === 'AbortError') return;
            info[k] = { status: 'error' };
          }
        }),
      );
      if (mine.signal.aborted) return;
      group.clearLayers();
      shown.forEach((p) => {
        const st = PLACE_STYLE[p.kind as PlaceKey];
        const links = (p.link || []).map((l) => `<a href="${escHtml(l.href)}" target="_blank" rel="noopener noreferrer" style="color:#001f52;font-weight:600;margin-right:10px">${escHtml(l.label)}</a>`).join('');
        const html = `<div style="font-family:system-ui,sans-serif;min-width:170px;max-width:230px"><div style="font-weight:700;font-size:13px;color:#0f172a">${escHtml(p.name)}</div>${p.detail ? `<div style="font-size:12px;color:#64748b;margin-top:2px">${escHtml(p.detail)}</div>` : ''}${links ? `<div style="font-size:12px;margin-top:6px">${links}</div>` : ''}</div>`;
        L.marker([p.lat, p.lng], {
          icon: L.divIcon({
            className: 'rv-pin-wrap',
            html: `<span class="rv-place-pin" style="background:${st.colour}" aria-hidden="true"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${st.glyph}</svg></span>`,
            iconSize: [0, 0],
          }),
          zIndexOffset: -300,
          title: p.name,
        })
          .bindPopup(html, { closeButton: false, offset: [0, -8] })
          .addTo(group);
      });
      setLayerInfo((cur) => ({ ...cur, ...info }));
    };
    const soon = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(load, 350);
    };
    map.on('moveend', soon);
    load();
    return () => {
      map.off('moveend', soon);
      if (timer) clearTimeout(timer);
      ctl?.abort();
    };
  }, [details.stations, details.schools, details.gps, details.hospitals, details.supermarkets]);

  // Planning and risk: flood zones, listed buildings, conservation areas (planning.data.gov.uk)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const ids = (['flood', 'conservation', 'listed'] as const).filter((id) => details[id]);
    (['flood', 'conservation', 'listed'] as const).forEach((id) => {
      if (!details[id] && planLayerRefs.current[id]) {
        planLayerRefs.current[id]!.remove();
        delete planLayerRefs.current[id];
        setLayerInfo((cur) => {
          const n = { ...cur };
          delete n[id];
          return n;
        });
      }
    });
    if (!ids.length) return;
    const ctls: Partial<Record<string, AbortController>> = {};
    let timer: ReturnType<typeof setTimeout> | null = null;
    const loadOne = async (id: 'flood' | 'listed' | 'conservation') => {
      const cfg = PLANNING[id];
      let group = planLayerRefs.current[id];
      if (!group) group = planLayerRefs.current[id] = L.layerGroup().addTo(map);
      if (map.getZoom() < cfg.minZoom) {
        group.clearLayers();
        setLayerInfo((cur) => ({ ...cur, [id]: { status: 'zoom' } }));
        return;
      }
      ctls[id]?.abort();
      const ctl = (ctls[id] = new AbortController());
      setLayerInfo((cur) => ({ ...cur, [id]: { ...(cur[id] || {}), status: 'loading' } as LayerInfo }));
      const b = map.getBounds();
      const w = b.getWest(), e = b.getEast(), so = b.getSouth(), n = b.getNorth();
      const geom = `POLYGON((${w} ${so},${e} ${so},${e} ${n},${w} ${n},${w} ${so}))`;
      try {
        const r = await fetch(`https://www.planning.data.gov.uk/entity.geojson?dataset=${cfg.dataset}&geometry=${encodeURIComponent(geom)}&geometry_relation=intersects&limit=${cfg.limit}`, { signal: ctl.signal });
        if (!r.ok) throw new Error(String(r.status));
        const j: any = await r.json();
        const feats: any[] = j.features || [];
        group.clearLayers();
        if (id === 'flood') {
          feats.sort((a, c) => Number(a.properties['flood-risk-level']) - Number(c.properties['flood-risk-level']));
          L.geoJSON(feats as any, {
            style: (f: any) => (Number(f?.properties?.['flood-risk-level']) >= 3 ? { color: '#1d4ed8', weight: 0.6, fillColor: '#2563eb', fillOpacity: 0.5 } : { color: '#60a5fa', weight: 0.6, fillColor: '#93c5fd', fillOpacity: 0.4 }),
            onEachFeature: (f: any, layer: L.Layer) => layer.bindTooltip(`Flood zone ${f.properties['flood-risk-level']}${Number(f.properties['flood-risk-level']) >= 3 ? ' (higher chance)' : ''}`, { sticky: true }),
          }).addTo(group);
        } else if (id === 'conservation') {
          L.geoJSON(feats as any, {
            style: { color: '#a16207', weight: 1.5, fillColor: '#ca8a04', fillOpacity: 0.25 },
            onEachFeature: (f: any, layer: L.Layer) => layer.bindTooltip(`Conservation area${f.properties.name ? `: ${escHtml(f.properties.name)}` : ''}`, { sticky: true }),
          }).addTo(group);
        } else {
          feats.forEach((f) => {
            const [lng, lat] = f.geometry?.coordinates || [];
            if (lat == null) return;
            const grade = String(f.properties['listed-building-grade'] || '');
            const colour = grade === 'I' ? '#991b1b' : grade === 'II*' ? '#d97706' : '#78716c';
            const doc = String(f.properties['documentation-url'] || '');
            const link = doc.startsWith('https://historicengland.org.uk/') ? `<a href="${escHtml(doc)}" target="_blank" rel="noopener noreferrer" style="color:#001f52;font-weight:600;font-size:12px">Historic England entry</a>` : '';
            L.circleMarker([lat, lng], { radius: 5, color: '#fff', weight: 1, fillColor: colour, fillOpacity: 0.9 })
              .bindPopup(`<div style="font-family:system-ui,sans-serif"><div style="font-weight:700;font-size:13px">${escHtml(f.properties.name || 'Listed building')}</div><div style="font-size:12px;color:#64748b;margin:2px 0 4px">Grade ${escHtml(grade || 'unknown')} listed</div>${link}</div>`, { closeButton: false })
              .addTo(group!);
          });
        }
        setLayerInfo((cur) => ({ ...cur, [id]: { status: 'ok', count: feats.length, capped: feats.length >= cfg.limit } }));
      } catch (err: any) {
        if (err?.name !== 'AbortError') setLayerInfo((cur) => ({ ...cur, [id]: { status: 'error' } }));
      }
    };
    const loadAll = () => ids.forEach((id) => loadOne(id));
    const soon = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(loadAll, 500);
    };
    map.on('moveend', soon);
    loadAll();
    return () => {
      map.off('moveend', soon);
      if (timer) clearTimeout(timer);
      Object.values(ctls).forEach((c) => c?.abort());
    };
  }, [details.flood, details.listed, details.conservation]);

  // Draw / measure overlays
  useEffect(() => {
    const layer = toolLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (tool === 'none' || points.length === 0) return;
    points.forEach((pt) =>
      L.marker(pt, { icon: L.divIcon({ className: 'rv-pin-wrap', html: '<div class="rv-measure-dot"></div>', iconSize: [10, 10], iconAnchor: [5, 5] }), interactive: false }).addTo(layer),
    );
    if (tool === 'draw') {
      (points.length > 2 ? L.polygon(points, { color: '#7c3aed', weight: 2, fillOpacity: 0.12 }) : L.polyline(points, { color: '#7c3aed', weight: 2, dashArray: '6 6' })).addTo(layer);
    } else {
      L.polyline(points, { color: '#001f52', weight: 3 }).addTo(layer);
    }
  }, [points, tool]);

  const measureMeters = useMemo(() => {
    let d = 0;
    for (let i = 1; i < points.length; i++) d += points[i - 1].distanceTo(points[i]);
    return d;
  }, [points]);

  // Keep the drawn shape in step with the URL (shared links, back button, clear)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || areaPolygon === undefined) return;
    const key = areaPolygon ? areaPolygon.map((q) => `${q[0].toFixed(4)},${q[1].toFixed(4)}`).join(';') : '';
    if (key === drawnKey.current && (key === '' || areaLayerRef.current)) return;
    areaLayerRef.current?.remove();
    areaLayerRef.current = null;
    drawnKey.current = key;
    if (areaPolygon) {
      const poly = L.polygon(areaPolygon, { color: '#7c3aed', weight: 2, fillOpacity: 0.1 }).addTo(map);
      areaLayerRef.current = poly;
      map.fitBounds(poly.getBounds(), { padding: [40, 40] });
    }
  }, [areaPolygon]);

  const finishDraw = () => {
    const map = mapRef.current;
    if (!map || points.length < 3) return;
    areaLayerRef.current?.remove();
    areaLayerRef.current = L.polygon(points, { color: '#7c3aed', weight: 2, fillOpacity: 0.1 }).addTo(map);
    if (onPolygon) {
      // real search: the shape goes into the URL and the server returns every home inside it
      const pts = points.map((pt) => [pt.lat, pt.lng] as [number, number]);
      drawnKey.current = pts.map((q) => `${q[0].toFixed(4)},${q[1].toFixed(4)}`).join(';');
      onPolygon(pts);
    } else {
      const ids = properties.filter((p) => coords[p.id] && inPolygon(coords[p.id], points)).map((p) => p.id);
      setAreaIds(new Set(ids));
      onAreaChange?.(ids);
    }
    setTool('none');
    setPoints([]);
  };

  const clearArea = () => {
    areaLayerRef.current?.remove();
    areaLayerRef.current = null;
    setAreaIds(null);
    onAreaChange?.(null);
    drawnKey.current = '';
    onPolygon?.(null);
    setSelectedId(null);
  };

  const startTool = (t: Tool) => {
    setSelectedId(null);
    setPoints([]);
    setTool((cur) => (cur === t ? 'none' : t));
    setLayersOpen(false);
  };

  const selected = properties.find((p) => p.id === selectedId) || null;
  const selImg = selected?.cover_url || null;
  const missingCount = properties.length - properties.filter((p) => coords[p.id]).length;

  const btn =
    'flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-slate-800 shadow-md ring-1 ring-black/5 transition hover:bg-slate-50';

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-200">
      <div ref={elRef} className="absolute inset-0 z-0" style={{ cursor: tool !== 'none' ? 'crosshair' : undefined }} />

      {/* top-left slot (e.g. back to list / filters) */}
      {overlayLeft && <div className="absolute left-3 top-3 z-[500] flex items-center gap-2">{overlayLeft}</div>}

      {/* top-centre tools */}
      <div className={`absolute left-3 top-3 z-[500] max-w-[calc(100%-8rem)] flex-wrap items-center gap-2 ${minimal ? 'hidden' : 'flex'}`}>
        <button type="button" className={`${btn} ${tool === 'draw' ? 'ring-2 ring-violet-500' : ''}`} onClick={() => startTool('draw')}>
          <PenLine className="h-3.5 w-3.5" /> Draw your area
        </button>
        <button type="button" className={`${btn} ${tool === 'measure' ? 'ring-2 ring-[#007cf0]' : ''}`} onClick={() => startTool('measure')}>
          <Ruler className="h-3.5 w-3.5" /> Measure
        </button>
        {(areaIds || (areaPolygon && areaPolygon.length > 2)) && (
          <button type="button" className={btn} onClick={clearArea}>
            <X className="h-3.5 w-3.5" /> Clear area
          </button>
        )}
      </div>

      {/* layers */}
      <div className="absolute right-3 top-3 z-[700]">
        <button type="button" className={btn} onClick={() => setLayersOpen((o) => !o)}>
          <Layers className="h-3.5 w-3.5" /> Layers
        </button>
        {layersOpen && (
          <div className="mt-2 flex max-h-[calc(100dvh-9rem)] w-[290px] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl bg-white text-sm shadow-xl ring-1 ring-black/5"><div className="min-h-0 flex-1 overflow-y-auto">
            <div className="flex items-center justify-between px-4 pb-1 pt-3">
              <span className="text-base font-bold text-slate-900">Layers</span>
              <button type="button" aria-label="Close layers" onClick={() => setLayersOpen(false)} className="rounded-full p-1 text-slate-500 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="px-4 pb-3 pt-2">
              <div className="mb-2 text-xs font-semibold text-slate-500">Map style</div>
              <div className="grid grid-cols-3 gap-2">
                {(['street', 'light', 'satellite'] as BaseLayer[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setBase(l)}
                    aria-pressed={base === l}
                    className={`rounded-lg border px-2 py-2 text-xs font-semibold capitalize ${base === l ? 'border-[#001f52] bg-[#001f52] text-white' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
            {DETAIL_GROUPS.map((g) => (
              <div key={g.title} className="border-t border-slate-100 px-4 pb-3 pt-3">
                <div className="mb-2 text-xs font-semibold text-slate-500">{g.title}</div>
                <div className="space-y-1.5">
                  {g.items.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      role="switch"
                      aria-checked={details[d.id]}
                      onClick={() => setDetails((cur) => ({ ...cur, [d.id]: !cur[d.id] }))}
                      className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left ${details[d.id] ? 'border-slate-800 bg-slate-50' : 'border-slate-200 hover:bg-slate-50'}`}
                    >
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: d.colour }} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-900">{d.label}</span>
                        <span className="block truncate text-[11px] text-slate-500">{d.blurb}</span>
                      </span>
                      <span className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${details[d.id] ? 'bg-slate-800' : 'bg-slate-300'}`}>
                        <span className={`h-4 w-4 rounded-full bg-white transition ${details[d.id] ? 'translate-x-4' : ''}`} />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
              <button type="button" onClick={() => setDetails(ALL_OFF)} className="text-sm font-semibold text-slate-700 underline decoration-red-500 underline-offset-4">
                Clear all
              </button>
              <button type="button" onClick={() => setLayersOpen(false)} className="rounded-full bg-[#001f52] px-6 py-2 text-sm font-bold text-white">
                Done
              </button>
            </div>
          </div>
        )}
      </div>

      {/* tool hint bar */}
      {tool !== 'none' && (
        <div className="absolute left-1/2 top-16 z-[500] flex -translate-x-1/2 items-center gap-3 rounded-full bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-lg ring-1 ring-black/5">
          {tool === 'draw' ? (
            <>
              <span>{points.length < 3 ? 'Click the map to outline where you want to live' : `${points.length} points`}</span>
              <button type="button" disabled={points.length < 3} onClick={finishDraw} className="flex items-center gap-1 rounded-full bg-violet-600 px-3 py-1 text-white disabled:opacity-40">
                <Check className="h-3 w-3" /> Finish
              </button>
            </>
          ) : (
            <span>
              {points.length < 2
                ? 'Click points to measure a distance'
                : `${(measureMeters / 1000).toFixed(2)} km · ${(measureMeters / 1609.344).toFixed(2)} mi`}
            </span>
          )}
          {points.length > 0 && (
            <button type="button" onClick={() => setPoints((p) => p.slice(0, -1))} className="text-slate-500 underline">
              Undo
            </button>
          )}
          <button type="button" onClick={() => { setTool('none'); setPoints([]); }} className="text-slate-500 underline">
            Cancel
          </button>
        </div>
      )}

      {missingCount > 0 && (
        <div className="absolute bottom-3 left-3 z-[500] rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-slate-600 shadow ring-1 ring-black/5">
          {missingCount} room{missingCount === 1 ? '' : 's'} without a location
        </div>
      )}

      {/* selected property card */}
      {Object.values(details).some(Boolean) && (
        <div className="absolute bottom-10 left-3 z-[500] max-h-[45%] max-w-[250px] space-y-1.5 overflow-y-auto rounded-xl bg-white/95 p-3 text-[11px] leading-snug text-slate-700 shadow ring-1 ring-black/5">
          {details.crime && (
            <div>
              <div className="font-semibold text-slate-900">Crime{crimeInfo.month ? `, ${prettyMonth(crimeInfo.month)}` : ''}</div>
              {crimeInfo.status === 'zoom' && <div>Zoom in to see crimes on each street.</div>}
              {crimeInfo.status === 'loading' && <div>Loading crimes…</div>}
              {crimeInfo.status === 'toolarge' && <div>Too many crimes in view. Zoom in a little.</div>}
              {crimeInfo.status === 'error' && <div>Crime data is unavailable right now.</div>}
              {crimeInfo.status === 'ok' && (
                <div>
                  {crimeInfo.count?.toLocaleString()} reported in view. Bigger, redder circles mean more. Police data, locations are approximate.
                </div>
              )}
            </div>
          )}
          {details.noise && (
            <div>
              <div className="font-semibold text-slate-900">Road noise</div>
              <div>Green is quieter, red is louder. Modelled yearly average from major roads in England, not a measurement.</div>
            </div>
          )}
          {details.air && (
            <div>
              <div className="font-semibold text-slate-900">Air quality, 2024</div>
              <div>Nitrogen dioxide, 1 km squares. Purple is lower, yellow is higher. Modelled background level, not street level.</div>
            </div>
          )}
          {(Object.keys(PLACE_STYLE) as PlaceKey[]).filter((k) => details[k]).map((k) => {
            const st = PLACE_STYLE[k];
            const li = layerInfo[k];
            return (
              <div key={k}>
                <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                  <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: st.colour }} />
                  {st.label}
                </div>
                {(!li || li.status === 'loading') && <div>Loading…</div>}
                {li?.status === 'zoom' && <div>Zoom in to see {st.label.toLowerCase()}.</div>}
                {li?.status === 'error' && <div>{k === 'supermarkets' ? 'Shop data is busy right now. Try again shortly.' : 'This data could not be loaded.'}</div>}
                {li?.status === 'ok' && <div>{li.count?.toLocaleString()} in view{li.capped ? `, showing the ${PLACE_MAX} nearest the centre. Zoom in for the rest.` : '.'}{k === 'schools' ? ' Ratings are on each school\'s Ofsted page.' : ''}</div>}
              </div>
            );
          })}
          {details.flood && (
            <div>
              <div className="font-semibold text-slate-900">Flood zones (rivers and sea)</div>
              {layerInfo.flood?.status === 'zoom' ? <div>Zoom in to see flood zones.</div> : layerInfo.flood?.status === 'error' ? <div>Flood data could not be loaded.</div> : <div>Dark blue is zone 3 (higher chance), light blue is zone 2. Environment Agency data. This does not cover surface water or groundwater, so check gov.uk before renting.{layerInfo.flood?.capped ? ' Zoom in for the rest.' : ''}</div>}
            </div>
          )}
          {details.listed && (
            <div>
              <div className="font-semibold text-slate-900">Listed buildings</div>
              {layerInfo.listed?.status === 'zoom' ? <div>Zoom in closer to see listed buildings.</div> : layerInfo.listed?.status === 'error' ? <div>Listing data could not be loaded.</div> : <div>Dark red is grade I, orange is II*, grey is II. Historic England data.{layerInfo.listed?.capped ? ' More in view, zoom in.' : ''}</div>}
            </div>
          )}
          {details.conservation && (
            <div>
              <div className="font-semibold text-slate-900">Conservation areas</div>
              {layerInfo.conservation?.status === 'zoom' ? <div>Zoom in to see conservation areas.</div> : layerInfo.conservation?.status === 'error' ? <div>Data could not be loaded.</div> : <div>Shown only where the council has published its boundary. Not seeing one does not mean a home is outside one, so ask the council.</div>}
            </div>
          )}
          {details.cycling && (
            <div>
              <div className="font-semibold text-slate-900">Cycling</div>
              <div>Cycle lanes, tracks and routes from OpenStreetMap.</div>
            </div>
          )}
        </div>
      )}

      {selected && (
        <div className="absolute inset-x-3 bottom-8 z-[600] mx-auto flex max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5">
          <div className="h-auto w-36 shrink-0 bg-slate-200 sm:w-44">
            {selImg ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={selImg} alt={selected.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center p-2 text-center text-[11px] font-medium text-slate-500">No photos yet</div>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">{selected.title}</p>
                <p className="truncate text-xs text-slate-500">{selected.town}, {selected.outcode}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <SaveButton roomId={selected.id} />
                <button type="button" aria-label="Close" onClick={() => setSelectedId(null)} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4" /></button>
              </div>
            </div>
            <p className="mt-1 text-xs text-slate-600">{ROOM_TYPE[selected.room_type]}{selected.bills_included ? ' · bills included' : ''} · {availability(selected.available_from)}</p>
            <div className="mt-auto flex items-end justify-between gap-2 pt-3">
              <p className="text-lg font-extrabold text-slate-900">{formatPrice(selected)} <span className="text-xs font-semibold text-slate-500">pcm</span></p>
              <Link href={`/rooms/${selected.id}`} className="rounded-lg bg-[#007cf0] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0069cc]">View room</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
