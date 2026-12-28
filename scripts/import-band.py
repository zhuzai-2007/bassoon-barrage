"""Render isolated CC0 VSCO 2 CE wind samples. Run from the project root."""
import sys, json, hashlib, subprocess, pathlib, urllib.parse, concurrent.futures
revision='52ceb8232052f43e60090dbdccc6eff7d0252ac2'
banks={
'F':('Woodwinds/Flute/susNV/LDFlute_susNV_{}_v3_1.wav',{69:'A3',81:'A4',93:'A5'}),
'C':('Woodwinds/Clarinet/susLong/DCClar_susLong_{}_v2_rr1_sum.wav',{58:'A#2',70:'A#3',82:'A#4'}),
'O':('Woodwinds/Oboe/Sus/Oboe_Sus_{}_v3_Main.wav',{58:'A#2',70:'A#3',82:'A#4'}),
'P':('Brass/Trumpet/sus/Sum_SHTrumpet_sus_{}_v3_rr1.wav',{57:'A2',70:'A#3',81:'A4'}),
'H':('Brass/F Horn/sus/MOHorn_sus_{}_v2_1.wav',{46:'A#1',57:'A2',60:'C3'}),
'U':('Brass/Tuba/sus/Tuba3_sus_{}_v2_rr1_Mid.wav',{34:'A#0',46:'A#1',58:'A#2'})}
def prepare(job):
    name,path=job
    url='https://raw.githubusercontent.com/sgossner/VSCO-2-CE/'+revision+'/'+urllib.parse.quote(path)
    data=subprocess.check_output(['curl','-fsSL','--retry','2',url])
    out=pathlib.Path('public/snd/'+name+'.mp3')
    subprocess.run(['ffmpeg','-v','error','-i','pipe:0','-t','4','-af','loudnorm=I=-21:TP=-3:LRA=7','-ar','32000','-ac','1','-b:a','96k','-y',str(out)],input=data,check=True)
    return dict(path=path,file=str(out),sourceHash=hashlib.sha256(data).hexdigest(),sha256=hashlib.sha256(out.read_bytes()).hexdigest())
jobs=[(bank+str(m),pattern.format(note)) for bank,(pattern,roots) in banks.items() for m,note in roots.items()]
extra=[
 ('I84','Woodwinds/Piccolo/Sus/piccolo_C5_sustain1.wav'),
 ('D36','VSCO 1 Percussion/drums/bass/bdrum_f_1.wav'),
 ('S38','VSCO 1 Percussion/drums/snare/drum1/snare1_f_1.wav'),
 ('Y49','VSCO 1 Percussion/varMetal/Cymbals/susp/susp_hit_woodmall_mf.wav'),
 ('A81','VSCO 1 Percussion/varMetal/triangle/3/triangle3_hit_mf.wav')]
records=[]
if '--extra' in sys.argv:
    records=json.loads(pathlib.Path('docs/band-samples.json').read_text())['samples'][:len(jobs)]
    jobs=[]
with concurrent.futures.ThreadPoolExecutor(4) as pool:
    records+=list(pool.map(prepare,jobs+extra))
pathlib.Path('docs/band-samples.json').write_text(json.dumps(dict(revision=revision,license='CC0',samples=records),indent=2)+'\n')
