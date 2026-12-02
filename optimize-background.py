from pathlib import Path
import sys,subprocess
sys.path.insert(0,'C:/Users/track/.cache/codex-media-tools')
import imageio_ffmpeg
ff=imageio_ffmpeg.get_ffmpeg_exe()
subprocess.run([ff,'-y','-i','public/bg1.mp4','-an','-vf','scale=720:-2,fps=20','-c:v','libx264','-preset','fast','-crf','27','-movflags','+faststart','public/bg1-lite.mp4'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,check=True)
print('Background bytes:',Path('public/bg1.mp4').stat().st_size,'->',Path('public/bg1-lite.mp4').stat().st_size)
