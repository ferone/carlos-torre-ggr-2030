#!/usr/bin/env python3
"""
Render the Golden Globe Race 2030 30,000 NM solo route animation using accurate
Natural Earth TopoJSON coastlines (world-atlas/land-50m.json + countries-110m.json)
and smooth Catmull-Rom maritime waypoints piped directly into FFmpeg H.264.
"""

import json
import math
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

WIDTH, HEIGHT = 1920, 1080
FPS = 30
DURATION_SEC = 28
TOTAL_FRAMES = FPS * DURATION_SEC

# Map canvas region inside 1920x1080 frame (leaving clean breathing room for HUD)
MAP_TOP = 92
MAP_BOTTOM = 948
MAP_LEFT = 48
MAP_RIGHT = 1872
MAP_W = MAP_RIGHT - MAP_LEFT
MAP_H = MAP_BOTTOM - MAP_TOP

# Standard centered at 0 deg (Greenwich): Natural Earth polygons are already split cleanly at ±180°,
# preventing any polygon wrap streaks across Alaska/Russia while Atlantic/Indian/Cape Horn shine.
CENTER_LON = 0.0
LAT_MIN, LAT_MAX = -74.0, 74.0

OUT_MP4 = Path("public/video/ggr-route.mp4")
OUT_POSTER = Path("public/video/ggr-route-poster.webp")
CHECK_DIR = Path("/tmp/route_check")

FONT_BOLD = "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"
FONT_MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
FONT_SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"


def wrap_lon(lon: float) -> float:
    """Shift longitude relative to CENTER_LON into [-180, 180]."""
    d = ((lon - CENTER_LON + 180.0) % 360.0) - 180.0
    return d


def project(lon: float, lat: float) -> tuple[float, float]:
    """Equirectangular-clamped projection tuned for global sailing track clarity."""
    x_norm = (wrap_lon(lon) + 180.0) / 360.0
    lat_c = max(LAT_MIN, min(LAT_MAX, lat))
    y_norm = (LAT_MAX - lat_c) / (LAT_MAX - LAT_MIN)
    return MAP_LEFT + x_norm * MAP_W, MAP_TOP + y_norm * MAP_H


def decode_topojson_rings(topo_path: str, obj_name: str):
    """Decode TopoJSON MultiPolygon / Polygon arcs into unwrapped lon/lat rings."""
    with open(topo_path, "r", encoding="utf-8") as f:
        topo = json.load(f)

    sx, sy = topo["transform"]["scale"]
    tx, ty = topo["transform"]["translate"]

    decoded_arcs = []
    for arc in topo["arcs"]:
        pts = []
        x = y = 0
        for dx, dy in arc:
            x += dx
            y += dy
            pts.append((x * sx + tx, y * sy + ty))
        decoded_arcs.append(pts)

    def ring_from_arc_ids(arc_ids):
        ring = []
        for aid in arc_ids:
            pts = decoded_arcs[~aid][::-1] if aid < 0 else decoded_arcs[aid]
            if ring and pts:
                ring.extend(pts[1:])
            else:
                ring.extend(pts)
        return ring

    rings = []

    def walk_geom(geom):
        gtype = geom["type"]
        if gtype == "GeometryCollection":
            for g in geom["geometries"]:
                walk_geom(g)
        elif gtype == "Polygon":
            rings.append(ring_from_arc_ids(geom["arcs"][0]))
        elif gtype == "MultiPolygon":
            for poly in geom["arcs"]:
                rings.append(ring_from_arc_ids(poly[0]))

    walk_geom(topo["objects"][obj_name])
    return rings


def split_ring_antimeridian(ring):
    """Split geographic ring at ±180° jumps and avoid any wrapped closing chord across the map."""
    proj_runs = []
    current = []
    prev_x = None
    for lon, lat in ring:
        pt = project(lon, lat)
        if prev_x is not None and abs(pt[0] - prev_x) > MAP_W * 0.45:
            if len(current) >= 3:
                proj_runs.append(current)
            current = []
        current.append(pt)
        prev_x = pt[0]
    if len(current) >= 3:
        proj_runs.append(current)

    # Filter out any residual ring whose bounding box still spans >70% of map width
    # (except Antarctica, which genuinely spans -180..+180 at bottom latitude < -62).
    clean = []
    for run in proj_runs:
        xs = [p[0] for p in run]
        ys = [p[1] for p in run]
        is_antarctica = min(ys) > project(0.0, -61.0)[1]
        if (max(xs) - min(xs) > MAP_W * 0.65) and not is_antarctica:
            continue
        clean.append((run, is_antarctica))
    return clean


# Pure ocean waypoints (unwrapped continuous longitude relative to standard eastbound track!)
# Start at -1.8W, sail west into S. Atlantic (-32W), round Africa (+18.4E),
# cross Indian (+147.3E -> +180 -> +237E = -123W Point Nemo -> +292.7E = -67.3W Cape Horn),
# climb Atlantic (+328E -> +358.2E = -1.8W Les Sables-d'Olonne).
RAW_WAYPOINTS = [
    (-1.8, 46.5, "Les Sables-d'Olonne", 0, 1),
    (-8.5, 43.2, "Cape Finisterre", 420, 4),
    (-16.5, 28.5, "Canary Islands", 1400, 14),
    (-25.0, 15.0, "Cape Verde Trades", 2350, 22),
    (-28.0, 3.0, "Equatorial Doldrums", 3200, 31),
    (-32.5, -14.0, "South Atlantic Gyre", 4350, 41),
    (-26.0, -30.0, "Roaring Approach", 5600, 52),
    (-4.0, -36.5, "South Atlantic Westerlies", 6800, 61),
    (18.4, -34.2, "Cape Town / Good Hope Gate", 7600, 68),
    (36.0, -42.5, "Agulhas / Prince Edward", 9100, 80),
    (68.0, -45.2, "Kerguelen Ridge", 11200, 95),
    (105.0, -44.8, "Indian Roaring Forties", 13400, 109),
    (138.0, -43.8, "Great Australian Bight", 15300, 120),
    (147.3, -42.9, "Hobart / Storm Bay Gate", 16100, 125),
    (167.0, -47.5, "South of New Zealand", 17400, 136),
    (195.0, -49.2, "Central South Pacific", 19100, 150),
    (236.6, -48.9, "Point Nemo", 21500, 168),
    (268.0, -53.2, "Furious Fifties Approach", 22300, 178),
    (292.7, -55.9, "Cape Horn", 22900, 186),
    (304.0, -51.5, "Falklands Current", 23600, 194),
    (317.0, -34.0, "South Atlantic Return", 25000, 206),
    (326.0, -14.0, "Brazilian Offshore Climb", 26400, 218),
    (328.0, 2.0, "Doldrums Northbound", 27400, 226),
    (324.0, 22.0, "North Atlantic Horse Latitudes", 28500, 236),
    (332.0, 38.5, "Azores Turning Mark", 29300, 243),
    (348.0, 45.0, "Biscay Final Approach", 29750, 248),
    (358.2, 46.5, "Finish: Les Sables-d'Olonne", 30000, 250),
]


def catmull_rom_spline(pts, samples_per_seg=18):
    """Interpolate continuous waypoints smoothly."""
    out = []
    n = len(pts)
    ext = [pts[0]] + pts + [pts[-1]]
    for i in range(1, n):
        p0, p1, p2, p3 = ext[i - 1], ext[i], ext[i + 1], ext[i + 2]
        for s in range(samples_per_seg):
            t = s / samples_per_seg
            t2 = t * t
            t3 = t2 * t
            lon = 0.5 * (
                2 * p1[0]
                + (-p0[0] + p2[0]) * t
                + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2
                + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
            )
            lat = 0.5 * (
                2 * p1[1]
                + (-p0[1] + p2[1]) * t
                + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2
                + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
            )
            nm = p1[3] + (p2[3] - p1[3]) * t
            day = p1[4] + (p2[4] - p1[4]) * t
            label = p1[2] if t < 0.5 else p2[2]
            out.append((lon, lat, nm, day, label))
    last = pts[-1]
    out.append((last[0], last[1], float(last[3]), float(last[4]), last[2]))
    return out


def build_base_map():
    """Pre-render static nautical chart background + world landmasses."""
    base = Image.new("RGBA", (WIDTH, HEIGHT), (4, 11, 20, 255))
    draw = ImageDraw.Draw(base, "RGBA")

    # Deep vertical ocean vignette gradient
    for y in range(HEIGHT):
        t = y / HEIGHT
        r = int(4 + 6 * math.sin(t * math.pi))
        g = int(11 + 14 * math.sin(t * math.pi))
        b = int(20 + 24 * math.sin(t * math.pi))
        draw.line([(0, y), (WIDTH, y)], fill=(r, g, b, 255))

    # Alpha-composited translucent overlay for bands, grid, and landmasses
    layer = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer, "RGBA")

    # Map frame border
    ld.rectangle(
        [MAP_LEFT, MAP_TOP, MAP_RIGHT, MAP_BOTTOM],
        outline=(212, 162, 83, 85),
        width=2,
    )

    # Highlight Roaring Forties & Furious Fifties band (40S - 58S) with subtle warm tint
    _, y40s = project(0.0, -40.0)
    _, y58s = project(0.0, -58.0)
    ld.rectangle([MAP_LEFT + 2, y40s, MAP_RIGHT - 2, y58s], fill=(232, 93, 42, 24))

    # Graticule lines (every 30 deg lon, 20 deg lat)
    for lon in range(-150, 180, 30):
        x, _ = project(lon, 0.0)
        ld.line([(x, MAP_TOP), (x, MAP_BOTTOM)], fill=(156, 176, 201, 26), width=1)
    for lat in (-60, -40, -20, 0, 20, 40, 60):
        _, y = project(0.0, lat)
        col = (212, 162, 83, 55) if lat == 0 else (156, 176, 201, 28)
        ld.line([(MAP_LEFT, y), (MAP_RIGHT, y)], fill=col, width=1)

    # Ice exclusion boundary dashed line around 52S in Southern Ocean
    _, y_ice = project(0.0, -52.0)
    for x in range(MAP_LEFT + 12, MAP_RIGHT - 12, 24):
        ld.line([(x, y_ice), (x + 12, y_ice)], fill=(232, 93, 42, 110), width=2)

    # Landmasses from world-atlas/land-50m.json
    land_rings = decode_topojson_rings("node_modules/world-atlas/land-50m.json", "land")
    for ring in land_rings:
        for poly, is_ant in split_ring_antimeridian(ring):
            if len(poly) >= 3:
                ld.polygon(poly, fill=(14, 30, 51, 255))
                if not is_ant:
                    # Stroke coastlines safely without drawing cross-map wrap chords
                    for k in range(len(poly)):
                        p1 = poly[k]
                        p2 = poly[(k + 1) % len(poly)]
                        if abs(p1[0] - p2[0]) < MAP_W * 0.45:
                            ld.line([p1, p2], fill=(212, 162, 83, 155), width=1)

    # Subtle internal borders from countries-110m.json
    country_rings = decode_topojson_rings("node_modules/world-atlas/countries-110m.json", "countries")
    for ring in country_rings:
        for poly, is_ant in split_ring_antimeridian(ring):
            if len(poly) >= 3 and not is_ant:
                for k in range(len(poly)):
                    p1 = poly[k]
                    p2 = poly[(k + 1) % len(poly)]
                    if abs(p1[0] - p2[0]) < MAP_W * 0.45:
                        ld.line([p1, p2], fill=(212, 162, 83, 38), width=1)

    # Subtle labels for ocean wind zones placed cleanly in open Indian Ocean area
    font_sm = ImageFont.truetype(FONT_MONO, 14)
    ld.text((1120, y40s + 8), "ROARING FORTIES (40°S)", font=font_sm, fill=(240, 201, 126, 150))
    ld.text((1120, y_ice - 22), "GGR ICE EXCLUSION LIMIT", font=font_sm, fill=(232, 93, 42, 180))

    return Image.alpha_composite(base, layer)


MILESTONES = [
    (-1.8, 46.5, "LES SABLES START / FINISH", "start", 0.0),
    (18.4, -34.2, "CAPE TOWN GATE", "gate", 0.25),
    (147.3, -42.9, "HOBART FILM GATE", "gate", 0.52),
    (-123.4, -48.9, "POINT NEMO (2,688 KM FROM LAND)", "point", 0.68),
    (-67.3, -55.9, "CAPE HORN", "cape", 0.74),
]


def draw_segmented_track(draw, spline_pts, max_idx, color, width):
    """Draw projected polyline splitting cleanly whenever wrapped longitude crosses the map edge."""
    seg = []
    prev_x = None
    for i in range(max_idx + 1):
        lon_unwrapped, lat, _, _, _ = spline_pts[i]
        lon_std = ((lon_unwrapped + 180.0) % 360.0) - 180.0
        x, y = project(lon_std, lat)
        if prev_x is not None and abs(x - prev_x) > MAP_W * 0.45:
            if len(seg) >= 2:
                draw.line(seg, fill=color, width=width, joint="curve")
            seg = [(x, y)]
        else:
            seg.append((x, y))
        prev_x = x
    if len(seg) >= 2:
        draw.line(seg, fill=color, width=width, joint="curve")


def render_video():
    OUT_MP4.parent.mkdir(parents=True, exist_ok=True)
    CHECK_DIR.mkdir(parents=True, exist_ok=True)

    base_map = build_base_map()
    spline_pts = catmull_rom_spline(RAW_WAYPOINTS, samples_per_seg=24)
    total_pts = len(spline_pts) - 1

    f_title = ImageFont.truetype(FONT_BOLD, 28)
    f_sub = ImageFont.truetype(FONT_MONO, 17)
    f_hud_big = ImageFont.truetype(FONT_MONO, 26)
    f_hud_sm = ImageFont.truetype(FONT_MONO, 15)
    f_pin = ImageFont.truetype(FONT_MONO, 14)

    cmd = [
        "/usr/bin/ffmpeg",
        "-y",
        "-f",
        "rawvideo",
        "-vcodec",
        "rawvideo",
        "-s",
        f"{WIDTH}x{HEIGHT}",
        "-pix_fmt",
        "rgb24",
        "-r",
        str(FPS),
        "-i",
        "-",
        "-c:v",
        "libx264",
        "-profile:v",
        "high",
        "-level",
        "4.1",
        "-preset",
        "medium",
        "-crf",
        "21",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        str(OUT_MP4),
    ]

    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    check_frames = {int(4 * FPS), int(14 * FPS), int(23 * FPS)}

    try:
        for frame_idx in range(TOTAL_FRAMES):
            # Leave slight hold at start & end
            raw_t = frame_idx / (TOTAL_FRAMES - 1)
            progress = min(1.0, max(0.0, (raw_t - 0.02) / 0.94))
            cur_idx = min(total_pts, int(progress * total_pts))

            frame = base_map.copy()
            overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
            d = ImageDraw.Draw(overlay, "RGBA")

            # Faint full ghost route ahead
            draw_segmented_track(d, spline_pts, total_pts, (212, 162, 83, 42), 2)

            # Active illuminated track glow + core line
            if cur_idx > 1:
                draw_segmented_track(d, spline_pts, cur_idx, (240, 201, 126, 85), 8)
                draw_segmented_track(d, spline_pts, cur_idx, (232, 93, 42, 245), 4)

            # Milestone rings & labels
            for mlon, mlat, mlabel, mkind, m_prog in MILESTONES:
                mx, my = project(mlon, mlat)
                reached = progress >= m_prog
                pulse = 0.5 + 0.5 * math.sin(frame_idx * 0.16 + m_prog * 12)
                ring_col = (240, 201, 126, 220) if mkind != "cape" else (232, 93, 42, 235)
                if reached:
                    r_outer = 14 + 7 * pulse
                    d.ellipse(
                        [mx - r_outer, my - r_outer, mx + r_outer, my + r_outer],
                        outline=ring_col,
                        width=2,
                    )
                d.ellipse([mx - 5, my - 5, mx + 5, my + 5], fill=ring_col)
                # Offset labels cleanly so they never clash
                lx, ly = mx + 12, my - 18
                if "POINT NEMO" in mlabel:
                    lx, ly = mx - 135, my - 28
                elif "CAPE HORN" in mlabel:
                    lx, ly = mx + 14, my - 8
                elif "LES SABLES" in mlabel:
                    lx, ly = mx + 14, my - 20
                d.rectangle([lx - 6, ly - 3, lx + len(mlabel) * 8.7 + 6, ly + 19], fill=(4, 11, 20, 195))
                d.text((lx, ly), mlabel, font=f_pin, fill=(244, 241, 234, 240 if reached else 155))

            # Current Yacht Head Marker
            lon_u, lat_u, cur_nm, cur_day, cur_leg = spline_pts[cur_idx]
            lon_s = ((lon_u + 180.0) % 360.0) - 180.0
            yx, yy = project(lon_s, lat_u)
            beacon = 14 + 9 * (0.5 + 0.5 * math.sin(frame_idx * 0.25))
            d.ellipse([yx - beacon, yy - beacon, yx + beacon, yy + beacon], outline=(240, 201, 126, 175), width=2)
            d.ellipse([yx - 7, yy - 7, yx + 7, yy + 7], fill=(244, 241, 234, 255), outline=(232, 93, 42, 255), width=3)

            # Top Telemetry Header
            d.text((48, 22), "GOLDEN GLOBE RACE 2030 · 30,000 NM SOLO CIRCUMNAVIGATION", font=f_title, fill=(244, 241, 234, 255))
            d.text((48, 56), f"ACTIVE SECTOR: {cur_leg.upper()}", font=f_sub, fill=(212, 162, 83, 240))

            # Top-Right Live Odometer
            nm_str = f"{int(round(cur_nm)):05d} NM"
            day_str = f"DAY {int(round(cur_day)):03d}"
            d.rectangle([1470, 18, 1872, 78], fill=(8, 20, 36, 225), outline=(212, 162, 83, 120), width=1)
            d.text((1492, 32), nm_str, font=f_hud_big, fill=(240, 201, 126, 255))
            d.text((1690, 32), day_str, font=f_hud_big, fill=(244, 241, 234, 255))

            # Bottom Timeline Progress Bar
            bar_x0, bar_x1, bar_y = 48, 1872, 1004
            d.rectangle([bar_x0, bar_y, bar_x1, bar_y + 10], fill=(14, 30, 51, 230))
            fill_w = bar_x0 + (bar_x1 - bar_x0) * progress
            d.rectangle([bar_x0, bar_y, fill_w, bar_y + 10], fill=(212, 162, 83, 255))
            d.text((48, 972), "PRE-1988 TECHNOLOGY ONLY · SEXTANT · PAPER CHARTS · MECHANICAL WINDVANE", font=f_hud_sm, fill=(156, 176, 201, 225))
            d.text((1515, 972), f"PROGRESS: {int(round(progress * 100)):3d}% COMPLETE", font=f_hud_sm, fill=(240, 201, 126, 235))

            composed = Image.alpha_composite(frame, overlay).convert("RGB")

            if frame_idx in check_frames:
                composed.save(CHECK_DIR / f"route_frame_{frame_idx}.png")
            if frame_idx == int(TOTAL_FRAMES * 0.75):
                composed.save(OUT_POSTER, "WEBP", quality=88)

            proc.stdin.write(composed.tobytes())

        proc.stdin.close()
        ret = proc.wait()
        if ret != 0:
            err = proc.stderr.read().decode("utf-8", errors="ignore")
            raise RuntimeError(f"FFmpeg failed ({ret}): {err}")
        print(f"Rendered {OUT_MP4} ({OUT_MP4.stat().st_size // 1024} KB) and {OUT_POSTER}")
    finally:
        if proc.stdin and not proc.stdin.closed:
            proc.stdin.close()


if __name__ == "__main__":
    render_video()
