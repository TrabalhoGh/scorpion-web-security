"""Render a silent walkthrough from screenshots of the public, read-only demo.

Requires Pillow and imageio-ffmpeg. The screenshots in frames/ are captures
of the live GitHub Pages application and contain fictional sample data.
"""

from pathlib import Path
import subprocess

from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg


ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'scorpion-demo.mp4'
SIZE = (1280, 720)
FPS = 20
GREEN = '#49ddb1'
FONT = Path('C:/Windows/Fonts/segoeui.ttf')
BOLD = Path('C:/Windows/Fonts/segoeuib.ttf')


def font(size, bold=False):
    return ImageFont.truetype(str(BOLD if bold else FONT), size)


def base():
    return Image.new('RGB', SIZE, '#0c2426')


def title(text, subtitle):
    image = base()
    draw = ImageDraw.Draw(image)
    mark = Image.open(ROOT.parent / 'assets' / 'brand-mark.png').convert('RGBA')
    mark = mark.crop(mark.getbbox())
    mark.thumbnail((70, 70), Image.Resampling.LANCZOS)
    image.paste(mark, (58, 46), mark)
    draw.text((143, 66), 'SCORPION WEB SECURITY', font=font(23, True), fill='white')
    draw.rounded_rectangle((70, 244, 196, 279), radius=18, fill='#174a42')
    draw.text((89, 252), 'DEMO', font=font(16, True), fill=GREEN)
    draw.text((70, 307), text, font=font(57, True), fill='white')
    draw.text((73, 398), subtitle, font=font(27), fill='#c1d8d2')
    draw.line((70, 619, 1210, 619), fill='#2a5450', width=2)
    draw.text((71, 639), 'Dados fictícios · Demonstração pública somente leitura', font=font(18), fill='#a9c5bd')
    return image


slides = [
    ('01-overview.png', 'Visibilidade em um só lugar', 'Indicadores, severidade e prioridades em uma visão.'),
    ('02-findings.png', 'Triagem de achados', 'Filtre riscos e acompanhe o estado de cada item.'),
    ('03-projects.png', 'Contexto por projeto', 'Separe aplicações e ambientes da operação.'),
    ('04-controls.png', 'Cobertura de segurança', 'Organize as frentes técnicas do seu programa.'),
]


def screenshot_slide(filename, headline, description, index):
    shot = Image.open(ROOT / 'frames' / filename).convert('RGB')
    # Preserve the entire capture inside the video frame.
    shot.thumbnail((1192, 650), Image.Resampling.LANCZOS)
    image = base()
    x = (SIZE[0] - shot.width) // 2
    y = (SIZE[1] - shot.height) // 2
    image.paste(shot, (x, y))
    overlay = Image.new('RGBA', SIZE, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    draw.rectangle((0, 532, 1280, 720), fill=(7, 30, 32, 238))
    draw.text((75, 558), f'0{index} / 04', font=font(17, True), fill=GREEN)
    draw.text((75, 586), headline, font=font(35, True), fill='white')
    draw.text((76, 637), description, font=font(20), fill='#c9ded9')
    draw.text((1031, 657), 'DADOS FICTÍCIOS', font=font(15, True), fill='#a8d8c8')
    return Image.alpha_composite(image.convert('RGBA'), overlay).convert('RGB')


frames = [title('Riscos dispersos.', 'Decisões claras para sua equipe de segurança.')]
frames += [screenshot_slide(*slide, i) for i, slide in enumerate(slides, 1)]
frames += [title('Explore a demonstração.', 'trabalhogh.github.io/scorpion-web-security/')]
durations = [2.2, 3.4, 3.4, 3.4, 3.4, 2.6]
transition = 0.25

writer = imageio_ffmpeg.write_frames(str(OUT), SIZE, fps=FPS, codec='libx264', pix_fmt_in='rgb24', pix_fmt_out='yuv420p', output_params=['-crf', '22', '-movflags', '+faststart'])
writer.send(None)
for i, (frame, duration) in enumerate(zip(frames, durations)):
    still = round((duration - (transition if i < len(frames) - 1 else 0)) * FPS)
    for _ in range(still):
        writer.send(frame.tobytes())
    if i < len(frames) - 1:
        for j in range(round(transition * FPS)):
            mixed = Image.blend(frame, frames[i + 1], (j + 1) / (round(transition * FPS) + 1))
            writer.send(mixed.tobytes())
writer.close()

probe = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-i', str(OUT)], capture_output=True, text=True)
if 'Video: h264' not in probe.stderr:
    raise RuntimeError('The video could not be verified as H.264.')
print(f'Created {OUT} ({OUT.stat().st_size:,} bytes)')
