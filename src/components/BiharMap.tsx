import { useState } from 'react';
import { MapPin, ExternalLink } from 'lucide-react';
import type { Lang } from '../types';

export interface MapPoint {
  id: string | number;
  label: string;
  district: string;
  lat: number;
  lng: number;
  primaryMetric: string;
  secondaryMetric?: string;
  mapUrl?: string;
}

function buildMapUrl(pt: MapPoint): string {
  if (pt.mapUrl) return pt.mapUrl;
  const query = encodeURIComponent(`${pt.label}, ${pt.district}, Bihar, India`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

export function BiharMap({
  points,
  lang,
  title,
  onSelect,
}: {
  points: MapPoint[];
  lang: Lang;
  title: string;
  onSelect?: (point: MapPoint) => void;
}) {
  const [activeId, setActiveId] = useState<string | number | null>(points[0]?.id ?? null);

  // Bihar bounding box approx: lat 24.3..27.4, lng 83.3..88.3
  const project = (lat: number, lng: number) => {
    const x = ((lng - 83.2) / (88.4 - 83.2)) * 540 + 30;
    const y = ((27.3 - lat) / (27.3 - 24.3)) * 270 + 25;
    return {
      x: Math.max(24, Math.min(576, x)),
      y: Math.max(24, Math.min(296, y)),
    };
  };

  const activePoint = points.find((p) => p.id === activeId) || points[0];

  return (
    <div className="bg-white border border-[#DCE3D8] rounded-xl p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-4">
        <h3 className="font-display text-base font-semibold text-[#18221B]">{title}</h3>
        <span className="text-xs text-[#4B594F] tabular-nums">
          {points.length} {lang === 'hi' ? 'मंडियां' : 'mandis'}
        </span>
      </div>

      <div className="relative bg-[#F2F5F0] border border-[#DCE3D8] rounded-lg overflow-hidden">
        <svg viewBox="0 0 600 320" className="w-full h-56 sm:h-64 block" role="img" aria-label={title}>
          {/* Subtle Bihar Ganga river & regional grid */}
          <path
            d="M 20 155 Q 170 140, 300 160 T 580 145"
            fill="none"
            stroke="#CBD8C6"
            strokeWidth="12"
            strokeLinecap="round"
            opacity="0.65"
          />
          <text x="275" y="148" fill="#5D7062" fontSize="10" fontWeight="500">
            Ganga Basin Corridor
          </text>
          {/* Regional boundary silhouette */}
          <path
            d="M 45 95 L 145 55 L 310 65 L 520 72 L 560 140 L 520 240 L 340 265 L 160 280 L 65 245 Z"
            fill="#FFFFFF"
            fillOpacity="0.65"
            stroke="#C7D2C3"
            strokeWidth="1.5"
          />

          {points.map((pt) => {
            const { x, y } = project(pt.lat, pt.lng);
            const isSelected = activePoint?.id === pt.id;
            return (
              <g
                key={pt.id}
                transform={`translate(${x}, ${y})`}
                className="cursor-pointer"
                onClick={() => {
                  setActiveId(pt.id);
                  onSelect?.(pt);
                }}
              >
                <circle
                  r={isSelected ? 11 : 7}
                  fill={isSelected ? '#14532D' : '#16A34A'}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  y={-13}
                  textAnchor="middle"
                  fill="#18221B"
                  fontSize="10"
                  fontWeight={isSelected ? '700' : '500'}
                >
                  {pt.district}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {activePoint && (
        <div className="pt-3 border-t border-[#E6ECE2] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <MapPin className="w-4 h-4 text-[#14532D] mt-0.5 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#18221B] truncate">{activePoint.label}</div>
              <div className="text-xs text-[#4B594F]">
                {activePoint.district}, Bihar
                {activePoint.secondaryMetric ? ` · ${activePoint.secondaryMetric}` : ''}
              </div>
              <div className="text-[11px] font-mono-num text-[#14532D] font-semibold mt-0.5">
                {activePoint.primaryMetric}
              </div>
            </div>
          </div>
          <a
            href={buildMapUrl(activePoint)}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#14532D] text-white text-xs font-semibold hover:bg-[#0F3F22] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {lang === 'hi' ? 'मैप खोलें' : 'Open Map'}
          </a>
        </div>
      )}

      {/* All mandis quick clickable list — clicking any mandi opens its Google Maps location */}
      {points.length > 0 && (
        <div className="pt-2 border-t border-[#EEF2EB] space-y-1.5">
          <div className="text-[11px] font-semibold text-[#4B594F]">
            {lang === 'hi'
              ? 'किसी भी मंडी पर क्लिक करके मैप में लोकेशन देखें:'
              : 'Click any mandi below to open its exact location on Google Maps:'}
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1">
            {points.map((pt) => {
              const isSelected = activePoint?.id === pt.id;
              return (
                <a
                  key={pt.id}
                  href={buildMapUrl(pt)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    setActiveId(pt.id);
                    onSelect?.(pt);
                  }}
                  className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg border transition-colors ${
                    isSelected
                      ? 'bg-[#F0FDF4] border-[#14532D] text-[#14532D] font-semibold'
                      : 'bg-[#FAFBF8] border-[#DCE3D8] text-[#18221B] hover:border-[#14532D] hover:text-[#14532D]'
                  }`}
                >
                  <MapPin className="w-3 h-3 shrink-0 text-[#14532D]" />
                  <span className="truncate max-w-[170px]">{pt.label}</span>
                  <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-70" />
                </a>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
