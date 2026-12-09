# Пережимает mp3 (музыку) в лёгкий mp3 через Blender: blender -b --python tools/noir-mp3.py -- <папка_вход> <папка_выход> [кбит=96]
import bpy, sys, os
a = sys.argv[sys.argv.index('--') + 1:]
src, out = a[0], a[1]; kb = int(a[2]) if len(a) > 2 else 96
os.makedirs(out, exist_ok=True)
for f in sorted(os.listdir(src)):
    if not f.lower().endswith('.mp3'): continue
    sc = bpy.data.scenes.new(f); bpy.context.window.scene = sc if bpy.context.window else sc
    sc.render.fps = 25
    se = sc.sequence_editor_create()
    strips = se.strips if hasattr(se, 'strips') else se.sequences
    st = strips.new_sound(f, os.path.join(src, f), 1, 1)
    sc.frame_start = 1; sc.frame_end = int(st.frame_final_end) - 1
    with bpy.context.temp_override(scene=sc):
        bpy.ops.sound.mixdown(filepath=os.path.join(out, f), container='MP3', codec='MP3', format='S16', bitrate=kb, mixrate=44100, accuracy=1024, split_channels=False)
    print('MP3', f, os.path.getsize(os.path.join(out, f)))
