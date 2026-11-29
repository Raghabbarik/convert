import os
import numpy as np
from PIL import Image, ImageDraw

def cubic_bezier(p0, p1, p2, p3, n=40):
    t = np.linspace(0, 1, n)[:, None]
    return ((1-t)**3 * p0 + 3*(1-t)**2 * t * p1 + 3*(1-t) * t**2 * p2 + t**3 * p3).tolist()

def get_curve_points(scale, offset_x=0, offset_y=0):
    raw_pts = []
    # M68 30 C68 26.6863 65.3137 24 62 24
    raw_pts.extend(cubic_bezier(np.array([68, 30]), np.array([68, 26.6863]), np.array([65.3137, 24]), np.array([62, 24])))
    # H42
    raw_pts.append([42, 24])
    # C35.3726 24 30 29.3726 30 36
    raw_pts.extend(cubic_bezier(np.array([42, 24]), np.array([35.3726, 24]), np.array([30, 29.3726]), np.array([30, 36])))
    # V44
    raw_pts.append([30, 44])
    # C30 47.3137 32.6863 50 36 50
    raw_pts.extend(cubic_bezier(np.array([30, 44]), np.array([30, 47.3137]), np.array([32.6863, 50]), np.array([36, 50])))
    # H56
    raw_pts.append([56, 50])
    # C62.6274 50 68 55.3726 68 62
    raw_pts.extend(cubic_bezier(np.array([56, 50]), np.array([62.6274, 50]), np.array([68, 55.3726]), np.array([68, 62])))
    # V70
    raw_pts.append([68, 70])
    # C68 73.3137 65.3137 76 62 76
    raw_pts.extend(cubic_bezier(np.array([68, 70]), np.array([68, 73.3137]), np.array([65.3137, 76]), np.array([62, 76])))
    # H42
    raw_pts.append([42, 76])
    # C38.6863 76 36 73.3137 36 70
    raw_pts.extend(cubic_bezier(np.array([42, 76]), np.array([38.6863, 76]), np.array([36, 73.3137]), np.array([36, 70])))

    transformed = []
    for x, y in raw_pts:
        tx = x * scale + offset_x
        ty = y * scale + offset_y
        transformed.append((tx, ty))
    return transformed

def draw_thick_smooth_line(draw, points, width, color):
    r = width / 2.0
    for i in range(len(points) - 1):
        x1, y1 = points[i]
        x2, y2 = points[i+1]
        draw.line([(x1, y1), (x2, y2)], fill=color, width=int(width))
        draw.ellipse([x1 - r, y1 - r, x1 + r, y1 + r], fill=color)
    x_last, y_last = points[-1]
    draw.ellipse([x_last - r, y_last - r, x_last + r, y_last + r], fill=color)

def generate_icon(size, mode='square'):
    # Supersample at 4x for ultimate anti-aliasing
    canvas_size = size * 4
    scale = canvas_size / 100.0
    
    img = Image.new('RGBA', (canvas_size, canvas_size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    bg_color = (98, 70, 234, 255) # #6246EA
    fg_color = (255, 255, 255, 255)

    if mode == 'square':
        rx = int(canvas_size * 0.20)
        draw.rounded_rectangle([0, 0, canvas_size, canvas_size], radius=rx, fill=bg_color)
        stroke_w = 8.0 * scale
        pts = get_curve_points(scale)
        draw_thick_smooth_line(draw, points=pts, width=stroke_w, color=fg_color)
    elif mode == 'round':
        draw.ellipse([0, 0, canvas_size, canvas_size], fill=bg_color)
        stroke_w = 7.5 * scale
        # Scale slightly to fit nicely within circular mask
        inner_scale = scale * 0.88
        offset = canvas_size * 0.06
        pts = get_curve_points(inner_scale, offset_x=offset, offset_y=offset)
        draw_thick_smooth_line(draw, points=pts, width=stroke_w, color=fg_color)
    elif mode == 'foreground':
        # Foreground for adaptive icon (108dp viewport, 72dp safe zone)
        # Transparent background, logo centered in 108 viewport
        fg_scale = (canvas_size / 108.0)
        offset = 4.0 * fg_scale
        stroke_w = 8.0 * fg_scale
        pts = get_curve_points(fg_scale, offset_x=offset, offset_y=offset)
        draw_thick_smooth_line(draw, points=pts, width=stroke_w, color=fg_color)

    return img.resize((size, size), Image.Resampling.LANCZOS)

def main():
    base_res = os.path.join('android', 'app', 'src', 'main', 'res')
    
    densities = {
        'mipmap-mdpi': (48, 108),
        'mipmap-hdpi': (72, 162),
        'mipmap-xhdpi': (96, 216),
        'mipmap-xxhdpi': (144, 324),
        'mipmap-xxxhdpi': (192, 432),
    }

    for folder, (icon_size, fg_size) in densities.items():
        folder_path = os.path.join(base_res, folder)
        os.makedirs(folder_path, exist_ok=True)
        
        # 1. Square icon
        sq = generate_icon(icon_size, mode='square')
        sq.save(os.path.join(folder_path, 'ic_launcher.png'), 'PNG')
        
        # 2. Round icon
        rd = generate_icon(icon_size, mode='round')
        rd.save(os.path.join(folder_path, 'ic_launcher_round.png'), 'PNG')
        
        # 3. Foreground icon
        fg = generate_icon(fg_size, mode='foreground')
        fg.save(os.path.join(folder_path, 'ic_launcher_foreground.png'), 'PNG')

        print(f"Generated icons for {folder}: launcher={icon_size}x{icon_size}, fg={fg_size}x{fg_size}")

    # Generate Splash screen
    splash = generate_icon(512, mode='square')
    drawable_dir = os.path.join(base_res, 'drawable')
    splash.save(os.path.join(drawable_dir, 'splash.png'), 'PNG')
    print("Saved 512x512 splash.png")

if __name__ == '__main__':
    main()
