'use client';
import dynamic from 'next/dynamic';
export const MapLazy = dynamic(() => import('@/components/map'), { ssr: false, loading: () => <div className="h-80 animate-pulse rounded-xl bg-slate-100" /> });
