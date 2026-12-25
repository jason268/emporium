"""Draws the home screen icon (a tile and two cards) with no extra libraries."""
import pathlib, struct, zlib

def inside(x, y, x0, y0, x1, y1, r):
    cx, cy = min(max(x, x0 + r), x1 - r), min(max(y, y0 + r), y1 - r)
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r

def color(u, v):
    # Front tile with a red diamond.
    if inside(u, v, .30, .30, .70, .84, .06):
        d = abs(u - .50) / .12 + abs(v - .57) / .17
        if d < .42: return (201, 138, 0)
        if d < 1: return (209, 47, 63)
        return (255, 253, 246)
    # A card on each side behind it.
    if inside(u, v, .12, .18, .50, .70, .05): return (255, 255, 255) if not inside(u, v, .18, .25, .27, .34, .045) else (22, 27, 38)
    if inside(u, v, .50, .18, .88, .70, .05): return (255, 255, 255) if not inside(u, v, .73, .25, .82, .34, .045) else (200, 36, 58)
    return (int(40 + 60 * (1 - v)), int(20 + 30 * (1 - v)), int(80 + 70 * (1 - u)))

def png(size):
    rows = b''.join(b'\0' + b''.join(bytes(color((x + .5) / size, (y + .5) / size)) for x in range(size)) for y in range(size))
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(rows, 9)) + chunk(b'IEND', b'')

for s in (180, 512):
    pathlib.Path(__file__).with_name(f'icon-{s}.png').write_bytes(png(s))
