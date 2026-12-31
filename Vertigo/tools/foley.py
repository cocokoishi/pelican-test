"""Prepare the original field recordings as one small gapless sound bank."""
from pathlib import Path
import wave,sys,subprocess,json
import numpy as np
base=Path(__file__).resolve().parent.parent
rate=48000
def read(path):
    with wave.open(str(path)) as f:
        assert f.getframerate()==rate and f.getnchannels()==2 and f.getsampwidth()==2
        return np.frombuffer(f.readframes(f.getnframes()),dtype=np.int16).reshape(-1,2)/32768

effects=read(sys.argv[1])
wind=read(sys.argv[2])
pieces=[]
marks={}
def add(name,source,a,b,gain,blend=0):
    x=source[round(a*rate):round(b*rate)]*10**(gain/20)
    if blend:
        length=round(rate*blend)
        u=np.linspace(0,np.pi/2,length)[:,None]
        x[:length]=np.sin(u)*x[:length]+np.cos(u)*x[-length:]
        x=x[:-length]
    else:
        u=np.linspace(0,1,1280)[:,None]
        x[:1280]*=u
        x[-1280:]*=1-u
    if np.max(np.abs(x))>.97:raise ValueError(name)
    start=sum(map(len,pieces))
    marks[name]=[start/rate,len(x)/rate]
    pieces.extend([x,np.zeros((9600,2))])
add('bell',effects,.375,2.20,17)
add('spokes',effects,8.0,18.5,20,.5)
add('pass',effects,23.30,24.76,29)
add('pass2',effects,26.43,28.02,30)
add('gull',effects,31.61,33.86,34)
add('whale',effects,36.09,43.31,6)
add('wind',wind,0,26,-.2,2)
with wave.open(str(base/'.work/ambience.wav'),'wb') as f:
    f.setparams((2,2,rate,0,'NONE','NONE'))
    f.writeframes((np.concatenate(pieces)*32767).round().astype('<i2').tobytes())
subprocess.run(['ffmpeg','-v','error','-y','-i',str(base/'.work/ambience.wav'),'-codec:a','libmp3lame','-q:a','4',
    str(base/'assets/sound/ambience.mp3')],check=True)
(base/'assets/sound/cues.json').write_text(json.dumps(marks,indent=2)+'\n')
