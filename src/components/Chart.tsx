import { useMemo } from 'react';
import { feature } from 'topojson-client';
import worldLand from 'world-atlas/land-110m.json';

const SVG_W = 1000;
const SVG_H = 500;
const CENTER_LON = 0;

function wrapLon(lon: number): number {
  return ((((lon - CENTER_LON + 180) % 360) + 360) % 360) - 180;
}

function projectPoint(lon: number, lat: number): [number, number] {
  const x = ((wrapLon(lon) + 180) / 360) * SVG_W;
  const clampedLat = Math.max(-72, Math.min(72, lat));
  const y = ((72 - clampedLat) / 144) * SVG_H;
  return [x, y];
}

function ringToSvgPaths(coords: number[][]): string[] {
  const paths: string[] = [];
  let seg: [number, number][] = [];
  let prevX: number | null = null;

  for (const [lon, lat] of coords) {
    const pt = projectPoint(lon, lat);
    if (prevX !== null && Math.abs(pt[0] - prevX) > SVG_W * 0.45) {
      if (seg.length >= 3) {
        const xs = seg.map((p) => p[0]);
        const ys = seg.map((p) => p[1]);
        const minY = Math.min(...ys);
        const isAnt = minY > projectPoint(0, -61)[1];
        if (Math.max(...xs) - Math.min(...xs) <= SVG_W * 0.65 || isAnt) {
          paths.push('M' + seg.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z');
        }
      }
      seg = [];
    }
    seg.push(pt);
    prevX = pt[0];
  }
  if (seg.length >= 3) {
    const xs = seg.map((p) => p[0]);
    const ys = seg.map((p) => p[1]);
    const minY = Math.min(...ys);
    const isAnt = minY > projectPoint(0, -61)[1];
    if (Math.max(...xs) - Math.min(...xs) <= SVG_W * 0.65 || isAnt) {
      paths.push('M' + seg.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z');
    }
  }
  return paths;
}

// Smooth maritime waypoints matching the video course
export const SVG_ROUTE_COORDS: [number, number][] = [
  [-1.8, 46.5],
  [-8.5, 43.2],
  [-16.5, 28.5],
  [-25.0, 15.0],
  [-28.0, 3.0],
  [-32.5, -14.0],
  [-26.0, -30.0],
  [-4.0, -36.5],
  [18.4, -34.2],
  [36.0, -42.5],
  [68.0, -45.2],
  [105.0, -44.8],
  [138.0, -43.8],
  [147.3, -42.9],
  [167.0, -47.5],
  [195.0, -49.2],
  [236.6, -48.9],
  [268.0, -53.2],
  [292.7, -55.9],
  [304.0, -51.5],
  [317.0, -34.0],
  [326.0, -14.0],
  [328.0, 2.0],
  [324.0, 22.0],
  [332.0, 38.5],
  [348.0, 45.0],
  [358.2, 46.5],
];

function buildRouteSvgSegments(): string[] {
  const segs: string[] = [];
  let current: [number, number][] = [];
  let prevX: number | null = null;

  for (const [lonRaw, lat] of SVG_ROUTE_COORDS) {
    const lonStd = ((((lonRaw + 180) % 360) + 360) % 360) - 180;
    const [x, y] = projectPoint(lonStd, lat);
    if (prevX !== null && Math.abs(x - prevX) > SVG_W * 0.45) {
      const east = x < prevX;
      const edgeX = east ? SVG_W : 0;
      const y0 = current[current.length - 1][1];
      const edgeY = y0 + ((y - y0) * (edgeX - prevX)) / (x + (east ? SVG_W : -SVG_W) - prevX);
      current.push([edgeX, edgeY]);
      if (current.length >= 2) {
        segs.push('M' + current.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join('L'));
      }
      current = [
        [east ? 0 : SVG_W, edgeY],
        [x, y],
      ];
    } else {
      current.push([x, y]);
    }
    prevX = x;
  }
  if (current.length >= 2) {
    segs.push('M' + current.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join('L'));
  }
  return segs;
}

export function Chart({ index = 0, choose }: { index?: number; choose?: (index: number) => void }) {
  const landPaths = useMemo(() => {
    const topo = worldLand as unknown as Parameters<typeof feature>[0];
    const landObj = (worldLand as unknown as { objects: { land: Parameters<typeof feature>[1] } }).objects
      .land;
    const geo = feature(topo, landObj);
    const paths: string[] = [];

    const walk = (geom: { type: string; coordinates?: unknown; geometries?: unknown[] }) => {
      if (geom.type === 'Polygon' && Array.isArray(geom.coordinates)) {
        const outer = geom.coordinates[0] as number[][];
        paths.push(...ringToSvgPaths(outer));
      } else if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
        for (const poly of geom.coordinates as number[][][][]) {
          paths.push(...ringToSvgPaths(poly[0]));
        }
      } else if (geom.type === 'GeometryCollection' && Array.isArray(geom.geometries)) {
        for (const g of geom.geometries as { type: string; coordinates?: unknown }[]) {
          walk(g);
        }
      }
    };

    if ('geometry' in geo && geo.geometry) {
      walk(geo.geometry);
    } else if ('features' in geo && Array.isArray(geo.features)) {
      for (const f of geo.features) {
        if (f.geometry) walk(f.geometry);
      }
    }
    return paths;
  }, []);

  const route = useMemo(buildRouteSvgSegments, []);
  return (
    <svg viewBox="0 0 1000 500" className="chart" aria-hidden="true">
      <g fill="none" stroke="currentColor" opacity=".14" strokeWidth="1">
        {Array.from({ length: 17 }, (_, i) => (
          <path key={i} d={'M' + i * 62.5 + ' 0v500 M0 ' + i * 62.5 + 'h1000'} />
        ))}
      </g>
      <g fill="currentColor" opacity=".57">
        {landPaths.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g stroke="#ff754d" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {route.map((d, i) => (
          <path key={i} d={d} strokeWidth="3.1" />
        ))}
      </g>
      {[0, 5, 8, 11, 13, 18, 24].map((point, i) => {
        const [x, y] = projectPoint(...SVG_ROUTE_COORDS[point]);
        return (
          <g
            key={i}
            transform={'translate(' + x + ' ' + y + ')'}
            onClick={() => choose?.(i)}
            style={{ cursor: choose ? 'pointer' : 'default' }}
          >
            <circle r="18" fill="transparent" />
            {i === index && <circle r="16" stroke="#fd7141" fill="#fd714144" />}
            <circle r={i === index ? 7 : 5} fill="#fc6c3e" stroke="white" strokeWidth="2" />
          </g>
        );
      })}
    </svg>
  );
}
