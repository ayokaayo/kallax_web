# Produces ten seamless 32-bar vinyl-genre loops. Drums: CC0 one-shots from the Sonic Pi sample set. Everything else is synthesised here.
import sys, subprocess, numpy as np
from numba import njit
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
SR=44100; SP='/home/user/sonic-pi-net/sonic-pi/etc/samples/'; OUT='/home/user/music/out/'
rng=np.random.default_rng(5); cache={}
def smp(n,rate=1.0,dur=None):
    if n not in cache:
        r=subprocess.run(['ffmpeg','-v','error','-i',SP+n+'.flac','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
        x=np.frombuffer(r,np.float32).astype(np.float64); cache[n]=x/np.abs(x).max()
    x=cache[n]
    if rate!=1: x=np.interp(np.arange(0,len(x)-1,rate),np.arange(len(x)),x)
    if dur: 
        x=x[:int(dur*SR)].copy(); f=min(len(x),int(.012*SR)); x[-f:]*=np.linspace(1,0,f)
    return x
hz=lambda m:440*2**((m-69)/12)
def filt(x,kind,f,o=2): return sosfilt(butter(o,f,kind,fs=SR,output='sos'),x,axis=0)
@njit(cache=True)
def ladder(x,cut,res):  # four-pole low-pass, time-varying cutoff
    y=np.zeros_like(x); a=b=c=d=0.0
    for i in range(len(x)):
        g=1-np.exp(-6.28318*min(cut[i],16000)/44100); u=np.tanh(x[i]-res[i]*d); a+=g*(u-a); b+=g*(a-b); c+=g*(b-c); d+=g*(c-d); y[i]=d
    return y
@njit(cache=True)
def saw(f,n,ph):
    y=np.zeros(n); dt=f/44100; p=ph
    for i in range(n):
        v=2*p-1
        if p<dt: t=p/dt; v-=t+t-t*t-1
        elif p>1-dt: t=(p-1)/dt; v-=t*t+t+t+1
        y[i]=v; p+=dt
        if p>=1: p-=1
    return y
class Song:
    def __init__(s,bpm,swing=0,bars=32):
        s.bpm=bpm; s.st=60/bpm/4*SR; s.N=int(round(bars*16*s.st)); s.bars=bars; s.sw=swing; s.bus={}
    def b(s,n): return s.bus.setdefault(n,np.zeros((s.N,2)))
    def at(s,step): i=int(step//1); return int(round((step+(s.sw if i%2 else 0))*s.st))
    def put(s,bus,step,x,g=1,pan=0):
        b=s.b(bus); p=(s.at(step))%s.N; x=np.asarray(x)
        if x.ndim==1: x=np.stack([x*min(1,1-pan),x*min(1,1+pan)],1)
        k=0
        while k<len(x): m=min(len(x)-k,s.N-p); b[p:p+m]+=g*x[k:k+m]; k+=m; p=0
    def seq(s,bus,pat,name,g=1,pan=0,bars=None,rate=1,dur=None,hum=.12):
        L=len(pat)
        for bar in (bars if bars is not None else range(s.bars)):
            for i in range(16):
                c=pat[(bar*16+i)%L]
                if c in '.- ': continue
                v={'x':1,'o':.62,',':.3}[c]; s.put(bus,bar*16+i,smp(name,rate,dur),g*v*(1-hum*rng.random()),pan)
    def wrap(s,bus,fn): # run an effect so that its tail wraps round the loop
        x=s.b(bus); s.bus[bus]=fn(np.concatenate([x,x]))[s.N:2*s.N]
    def delay(s,src,dst,steps,fb,g,lo=300,hi=3500,n=9):
        x=filt(filt(np.concatenate([s.b(src)]*2),'low',hi,1),'high',lo,1)[s.N:]; o=s.b(dst); a=g
        for k in range(1,n):
            y=np.roll(x,int(k*steps*s.st),0); o+=a*(y[:,::-1] if k%2 else y); a*=fb
    def reverb(s,src,dst,t,g,lo=250,hi=6000):
        n=int(t*SR); e=np.exp(-np.arange(n)/n*6.5)*np.minimum(1,np.arange(n)/300)
        x=s.b(src); X=np.fft.rfft(x,axis=0); ir=np.zeros((s.N,2)); r=rng.standard_normal((n,2))*e[:,None]; r=filt(filt(r,'low',hi,1),'high',lo,1); m=min(n,s.N); ir[:m]=r[:m]; ir/=np.sqrt((ir**2).sum(0))
        s.b(dst); s.bus[dst]+=g*np.fft.irfft(X*np.fft.rfft(ir,axis=0),s.N,axis=0)
    def duck(s,buses,steps,depth=.7,len_=3.2):
        e=np.ones(s.N); n=int(len_*s.st); c=1-depth*(1-np.linspace(0,1,n)**1.4)
        for st in steps:
            p=s.at(st)%s.N; m=min(n,s.N-p); e[p:p+m]=np.minimum(e[p:p+m],c[:m])
        for b in buses: s.b(b)[:]*=e[:,None]
    def out(s,name,gains,rms=.2,mus=.62):
        LOW={'kick','bass','rum','rm'}; G={'low':0,'dr':0,'mus':0}; r=lambda x:np.sqrt((x**2).mean())+1e-9
        if 'kick' in s.bus: # sit the bass just under the kick
            s.bus['bass']*=.8*r(s.bus['kick'])/r(s.bus['bass'])
        for b,g in gains.items(): 
            if b in s.bus: k='low' if b in LOW else 'dr' if b in('dr','pc') else 'mus'; G[k]=G[k]+g*s.bus[b]
        nodr='kick' not in s.bus; G['mus']=filt(np.concatenate([G['mus']]*2),'high',130)[s.N:]
        if not nodr: G['dr']=filt(np.concatenate([G['dr']]*2),'high',160)[s.N:]
        m=G['low']/r(G['low'])*(.85 if nodr else 1)+G['dr']/r(G['dr'])*(1 if nodr else .5)+G['mus']/r(G['mus'])*mus
        m=filt(np.concatenate([m,m]),'high',28)[s.N:]
        lo=filt(np.concatenate([m,m]),'low',120)[s.N:]; m=m-lo+lo.mean(1,keepdims=True)
        m=np.tanh(m*rms/np.sqrt((m**2).mean())*1.25)
        m*=.92/np.abs(m).max(); k=int(.2*SR); x=np.concatenate([m,m[:k]]).astype(np.float32)
        subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-codec:a','libmp3lame','-b:a','112k',OUT+name+'.mp3'],input=x.tobytes(),check=True)
        f=np.abs(np.fft.rfft(m.mean(1)))**2; q=np.fft.rfftfreq(len(m),1/SR); T=f.sum(); bands=[(28,120),(120,500),(500,2500),(2500,16000)]
        sec=[f"{np.sqrt((m[i*s.N//8:(i+1)*s.N//8]**2).mean()):.2f}" for i in range(8)]
        print(f"{name:9s} bpm {s.bpm} N {s.N} rms {np.sqrt((m**2).mean()):.3f} bands "+' '.join(f"{100*f[(q>=a)&(q<b)].sum()/T:.0f}%" for a,b in bands),'sections',' '.join(sec),'seam %.3f'%np.abs(m[0]-m[-1]).max(),flush=True)
def env(n,a,d,s=0,r=.01,curve=5):
    t=np.arange(n)/SR; e=np.minimum(1,t/max(a,1e-4))*(s+(1-s)*np.exp(-t/d)); k=min(n,int(r*SR)); e[-k:]*=np.linspace(1,0,k); return e
def bass(m,dur,cut=600,amt=900,dec=.12,res=1.2,sub=.6,shape='saw',a=.003):
    n=int(dur*SR); t=np.arange(n)/SR; f=hz(m); o=saw(f,n,0.) if shape=='saw' else np.sin(6.28318*f*t)+.25*np.sin(12.5664*f*t)
    x=ladder(o*.8,cut+amt*np.exp(-t/dec),np.full(n,res)); return (x+sub*np.sin(6.28318*f*t))*env(n,a,dur,.5,.02)
def stab(notes,dur,cut,amt,dec,res=.6,det=.08,a=.004,rel=.05,sus=.2,wave='saw'):
    n=int(dur*SR); t=np.arange(n)/SR; o=np.zeros((n,2))
    for m in notes:
        for k,(d,p) in enumerate([(-det,.3),(det,.7),(0,.5)]):
            f=hz(m+d); w=saw(f,n,rng.random()) if wave=='saw' else np.sign(np.sin(6.28318*f*t+rng.random()*6))*.6; o[:,0]+=w*(1-p); o[:,1]+=w*p
    o/=len(notes); c=cut+amt*np.exp(-t/dec); R=np.full(n,res)
    return np.stack([ladder(o[:,i],c,R) for i in (0,1)],1)*env(n,a,dec*2,sus,rel)[:,None]*1.6
def rhodes(notes,dur,g=1):
    n=int(dur*SR); t=np.arange(n)/SR; o=np.zeros((n,2))
    for j,m in enumerate(notes):
        f=hz(m); x=np.sin(6.28318*f*t+1.6*np.exp(-t*5)*np.sin(6.28318*f*t))+.25*np.exp(-t*14)*np.sin(6.28318*f*7*t); x*=np.exp(-t*1.6); p=.35+.3*j/len(notes); tr=1+.18*np.sin(6.28318*4.6*t)
        o[:,0]+=x*(1-p)*tr; o[:,1]+=x*p*(2-tr)
    return o/len(notes)*env(n,.004,9,1,.08)[:,None]*1.7*g
def organ(notes,dur):
    n=int(dur*SR); t=np.arange(n)/SR; o=sum(np.sin(6.28318*hz(m)*h*t)*a for m in notes for h,a in ((1,1),(2,.6),(3,.35),(4,.15))); return np.tanh(o/len(notes)*1.6)*env(n,.002,.25,.45,.03)
F4=[i*4 for i in range(128)]
def four(bars,skip=()): return [b*16+i*4 for b in bars if b not in skip for i in range(4)]
def kick(s,name,g=1,skip=(),rate=1,dur=None):
    st=four(range(s.bars),skip)
    for x in st: s.put('kick',x,smp(name,rate,dur),g)
    return st

def disco():
    s=Song(116,.1); k=kick(s,'bd_haus',.95,skip=(15,)); s.seq('dr','....x.......x...','drum_snare_hard',.5); s.seq('dr','....x.......x...','perc_snap',.35)
    s.seq('dr','..x...x...x...x.','drum_cymbal_open',.34,.2,dur=.16); s.seq('dr','x.o.x.o.x.o.x.o.','drum_cymbal_closed',.24,-.2); s.seq('dr','...o..o....o..o.','drum_cowbell',.1,.4,bars=range(8,32)); s.seq('dr','..,x..,.x.,x..x.','tabla_te2',.2,-.4,bars=range(4,32))
    prog=[(33,[57,60,64,67]),(38,[57,60,62,66]),(31,[55,59,62,66]),(36,[55,59,64,67])]
    for b in range(32):
        r,c=prog[(b//2)%4] if 0 else prog[b%4]
        for i,o in [(0,0),(2,12),(3,0),(6,12),(8,0),(10,12),(11,7),(14,12)]: s.put('bass',b*16+i,bass(r+o,.17,350,900,.07,.7,.7),.62)
        if b>=4:
            for i,g in [(2,.8),(5,.5),(7,.7),(10,.8),(13,.6),(15,.4)]: s.put('gtr',b*16+i,filt(stab(c,.09,3200,2500,.03,.3,.03,.001,.02),'high',500),g*.55,.35)
        if b>=8: s.put('str',b*16,stab([n+12 for n in c],16*s.st/SR*1.05,1700,300,2,.2,.14,.25,.3,.9),.24)
    s.delay('gtr','fx',3,.4,.3); s.reverb('str','fx',1.8,.4); s.reverb('dr','fx',.7,.14); s.duck(['str','fx','bass'],k,.35)
    s.out('disco',dict(kick=1,dr=.9,bass=.8,gtr=.9,str=1,fx=1))
def deep():
    s=Song(120,.16); k=kick(s,'bd_klub',1,skip=(16,17,18)); s.seq('dr','....x.......x...','sn_dub',.38); s.seq('dr','....x.......x..,','perc_snap',.3); s.seq('dr','..x...x...x...x.','hat_noiz',.3,.15,dur=.14)
    s.seq('dr','x,o,x,o,x,o,x,o,','hat_bdu',.18,-.25); s.seq('dr','...o......o..o..','elec_wood',.13,.5); s.seq('dr','.......o..,.....','tabla_tun1',.17,-.5,dur=.4)
    pr=[[60,63,67,70,74],[58,62,65,69,72],[56,60,63,67,70],[58,62,65,69,74]]; roots=[36,34,32,34]
    for b in range(32):
        c=pr[(b//2)%4]; r=roots[(b//2)%4]
        if b%2==0: s.put('ep',b*16,rhodes(c,1.5),.8); s.put('ep',b*16+7,rhodes(c,.35),.5); s.put('ep',b*16+22,rhodes([n+(2 if j==4 else 0) for j,n in enumerate(c)],1.1),.6)
        for i,o,d in [(0,0,.34),(3,0,.12),(6,12,.16),(10,7,.2),(11,10,.12),(14,0,.2)]:
            if not(b in(16,17)): s.put('bass',b*16+i,bass(r+o,d,260,300,.1,.4,.9,'sine'),.7)
        if b>=8: s.put('pad',b*16,stab(c[1:],16*s.st/SR*1.1,700,0,2,.1,.12,.4,.4,.9),.24)
        if b>=16:
            for i,n in zip((4,7,9,14),rng.permutation(c)[:4]): s.put('bell',b*16+i,rhodes([n+12],.5),.22,)
    s.delay('ep','fx',3,.45,.3); s.delay('bell','fx',3,.55,.6); s.reverb('ep','fx',2.2,.35); s.reverb('dr','fx',.9,.12); s.duck(['pad','fx','ep','bass'],k,.42)
    s.out('deep',dict(kick=1,dr=.95,bass=.85,ep=.9,pad=1,bell=1,fx=.9))
def house():
    s=Song(123,.12); k=kick(s,'bd_haus',1.05,skip=(23,)); s.seq('dr','....x.......x...','perc_snap2',.5); s.seq('dr','....x.......x...','sn_dolf',.35); s.seq('dr','..x...x...x...x.','hat_gnu',.42,.1,dur=.18); s.seq('dr','x.,xo.,xx.,xo.,x','hat_star',.16,-.3)
    s.seq('dr','..o..o....o..o.o','drum_tom_hi_soft',.14,.45,rate=1.3,dur=.15,bars=range(8,32)); s.seq('dr','.............x.x','sn_dolf',.2,bars=range(7,32,8))
    for b in range(32):
        v=[0,0,3,-2][b%4]
        for i,o,d in [(0,0,.2),(3,0,.1),(5,12,.1),(6,0,.14),(9,10,.1),(11,12,.12),(14,7,.12)]: s.put('bass',b*16+i,np.tanh(1.4*organ([33+v+o],d)),.62)
        if b>=4:
            for i in ([0,3,6,10,13] if b%2==0 else [0,3,6,11,14]): s.put('org',b*16+i,organ([57+v,60+v,64+v,67+v],.13),.42,-.15)
        if b>=16:
            for i in [2,7,10,15]: s.put('pno',b*16+i,stab([69+v,72+v,76+v,81+v],.3,2600,3500,.08,.2,.05,.002,.05),.42,.2)
    s.delay('org','fx',3,.35,.22); s.reverb('pno','fx',1.4,.4); s.reverb('dr','fx',.6,.14); s.duck(['org','pno','fx','bass'],k,.4)
    s.out('house',dict(kick=1,dr=1,bass=.8,org=.9,pno=.9,fx=.9))
def dub():
    s=Song(125); k=kick(s,'bd_pure',1.05); s.seq('dr','..x...x...x...x.','hat_noiz',.2,dur=.12); s.seq('dr','............x...','sn_dub',.24,.1); s.seq('dr',',.,o,.,o,.,o,.,o','hat_tap',.11,.35)
    s.seq('dr','.......o........','perc_impact2',.18,-.4,bars=range(3,32,4))
    for b in range(32):
        L=1+.5*np.sin(b/32*6.283-1.5)
        for i,g in ([(2,1),(5,.7)] if b%2==0 else [(10,.55),(13,.35)]): s.put('st',b*16+i,filt(stab([57,60,64,67],.34,420+650*L,1600*L,.09,1.5,.1,.002,.12),'high',180),.9*g)
        for i,o in [(2,0),(6,0),(7,0),(10,0),(14,-2 if b%4==3 else 0)]: s.put('bass',b*16+i,bass(33+o,.2,150,120,.1,.2,1,'sine'),.6)
        if b>=8 and b%4==0: s.put('pad',b*16,stab([45,57,64],64*s.st/SR,500,0,3,.3,.09,1.5,1.5,.95),.32)
    s.delay('st','fx',3,.68,.75,350,2600,14); s.reverb('fx','rv',3.2,.55); s.reverb('dr','rv',1.2,.12)
    h=smp('vinyl_hiss'); h=np.resize(h,s.N); s.b('hiss')[:]+=np.stack([h,np.roll(h,9999)],1)*.03
    s.duck(['fx','rv','pad','bass'],k,.55); s.out('dub',dict(kick=1,dr=.9,bass=.9,st=.7,fx=.85,rv=.8,pad=.9,hiss=1))
def minimal():
    s=Song(127,.14); k=kick(s,'bd_tek',1,skip=(16,)); s.seq('dr','....x.......x...','elec_snare',.16); s.seq('dr','....x.......x...','perc_snap',.34); s.seq('dr','..x...x...x...x.','hat_cab',.34,dur=.09); s.seq('dr','.,.x.,.x.,.,.x.,','elec_tick',.35,.5)
    s.seq('pc','...x..x....x..o.','elec_pop',.3,-.5); s.seq('pc','x......o..x.....x....o......x...','elec_plip',.22,.6,bars=range(4,32)); s.seq('pc','.....x.......o..','elec_wood',.18,-.3,rate=1.4); s.seq('pc','..........x.....','elec_blip2',.17,.3,bars=range(8,32,2)); s.seq('pc','.o....,...o..,..','tabla_ke3',.3,.2)
    for b in range(32):
        for i,o,d in [(0,0,.09),(3,0,.07),(6,12,.06),(8,0,.09),(11,3,.07),(14,0 if b%2 else -2,.1)]: s.put('bass',b*16+i,bass(31+o,d,200,1100,.035,1.8,.9),.8)
        if b>=8 and b%2==1: s.put('st',b*16+3,stab([55,58,62],.12,900,2200,.04,2,.04,.001,.03),.55,); s.put('st',b*16+6,stab([55,58,62],.08,700,1200,.04,2,.04,.001,.03),.35)
        if b%8==7: s.put('pc',b*16+8,smp('perc_swash',.7),.2)
    s.delay('pc','fx',3,.4,.22,600,6000); s.delay('st','fx',5,.6,.6); s.reverb('pc','fx',.8,.2); s.duck(['fx','bass'],k,.4)
    s.out('minimal',dict(kick=1.05,dr=1,pc=1,bass=.85,st=.9,fx=.8))
def acid():
    s=Song(129,.06); k=kick(s,'bd_808',1.05,skip=(24,25)); s.seq('dr','....x.......x...','perc_snap',.45,bars=range(4,32)); s.seq('dr','..x...x...x...x.','hat_raw',.4,dur=.12); s.seq('dr','x.xxx.xxx.xxx.xx','hat_hier',.14,.25); s.seq('dr','..............xx','elec_mid_snare',.2,dur=.2,bars=range(3,32,4))
    pat=[(0,1,0),(0,0,0),(12,1,1),(None,)*3,(0,0,0),(3,1,1),(0,0,0),(10,0,0),(None,)*3,(0,1,0),(0,0,1),(15,1,0),(12,0,0),(0,0,0),(-2,1,1),(0,0,0)]
    n=s.N*2; f=np.zeros(n); amp=np.zeros(n); cut=np.zeros(n); cur=hz(45); 
    for b in range(64):
        w=.5-.5*np.cos((b%32)/32*6.283); base=220+900*w
        for i,(o,ac,sl) in enumerate(pat):
            p=s.at(b*16+i); q=min(n,s.at(b*16+i+1)); 
            if q<=p: continue
            t=np.arange(q-p)/SR
            if o is None: f[p:q]=cur; cut[p:q]=base; continue
            to=hz(45+o+(3 if b%8>5 else 0)); f[p:q]=to+(cur-to)*np.exp(-t/(.028 if sl else .001)); cur=to
            e=np.exp(-t/.16); g=np.minimum(1,t/.003)*np.minimum(1,(len(t)-np.arange(len(t)))/(60 if sl else 900)); amp[p:q]=g*(.75+.25*ac); cut[p:q]=base+(1300+2600*w)*(.6+.7*ac)*e
    ph=np.cumsum(f)/SR%1; x=ladder((2*ph-1)*.9,cut,np.full(n,3.55))*amp; x=np.tanh(x*3.4)*.6; s.b('ac')[:]+=x[s.N:,None]
    for b in range(32):
        for i in (2,6,10,14): s.put('bass',b*16+i,bass(33+(3 if b%8>5 else 0),.12,150,100,.1,.2,1,'sine'),.55)
        if b>=16 and b%4==0: s.put('pad',b*16,stab([57,64,72],64*s.st/SR,900,0,2,.1,.1,.8,.8,.9),.2)
    s.delay('ac','fx',3,.4,.25,500,4000); s.reverb('pad','fx',2,.4); s.duck(['fx','bass','pad'],k,.5)
    s.out('acid',dict(kick=1.05,dr=.95,ac=.62,bass=.8,pad=1,fx=.8))
def brk(s,bars,kp,sp,gp,hp,g=1,rate=1):
    s.seq('dr',kp,'drum_bass_hard',.95*g,bars=bars,rate=rate); s.seq('dr',kp,'bd_fat',.5*g,bars=bars); s.seq('dr',sp,'drum_snare_hard',.8*g,bars=bars,rate=rate); s.seq('dr',gp,'drum_snare_soft',.42*g,.1,bars=bars,rate=rate); s.seq('dr',hp,'drum_cymbal_closed',.38*g,-.15,bars=bars,rate=rate)
def crunch(x): return np.tanh(filt(x,'high',45)*1.9)*.75
def breaks():
    s=Song(131,.12); brk(s,range(32),'x.x.......xx....x.x.......x..x..','....x.......x.......x.......x...','.......o.,.....,.......o.,...,.,','x.o.x.o.x.o.x.o.',rate=1.08); s.seq('dr','..............x.','drum_cymbal_open',.4,dur=.25,rate=1.1); s.seq('dr','x...............','drum_splash_hard',.3,bars=range(0,32,8))
    s.wrap('dr',crunch); s.seq('pc','..o..o.o..o..o.o','tabla_re',.2,.4,bars=range(8,32)); 
    for b in range(32):
        v=[0,0,5,3][b//2%4]
        for i,o,d in [(0,0,.3),(3,0,.12),(6,10,.14),(8,12,.12),(10,0,.25),(14,7,.1)]: 
            if (i,b%2)!=(8,1): s.put('bass',b*16+i,np.tanh(1.5*bass(28+v+o,d,300,1300,.09,1.6,.8)),.62)
        if b>=4 and b%2==0: s.put('st',b*16+2,stab([64+v,67+v,71+v,74+v],.22,1500,3500,.07,.5,.1),.7); s.put('st',b*16+5,stab([64+v,67+v,71+v,74+v],.16,1200,2500,.05,.5,.1),.5)
        if b>=16 and b%2==0:
            for i,n in ((8,76),(11,79),(14,83),(18,81),(22,79)): s.put('ld',b*16+i,rhodes([n+v],.4),.33)
    s.delay('st','fx',3,.5,.4); s.delay('ld','fx',3,.5,.5); s.reverb('st','fx',1.6,.3); s.reverb('dr','fx',.5,.1); s.out('breaks',dict(dr=.85,pc=.8,bass=.8,st=.8,ld=.9,fx=.8))
def electro():
    s=Song(133); s.seq('kick','x.....x...x.....x..x..x...x.....','bd_808',1.1,rate=1.05,hum=0); s.seq('dr','....x.......x...','elec_hi_snare',.4); s.seq('dr','....x.......x...','sn_zome',.42,dur=.22); s.seq('dr','x.xxx.xxx.xxx.xx','hat_sci',.24,.1); s.seq('dr','..x.......x.....','hat_gem',.3,-.2); s.seq('dr','..........o..o.o','drum_cowbell',.16,.4,rate=1.25,bars=range(4,32)); s.seq('dr','.......x..x....x','elec_mid_snare',.13,-.4,dur=.15,bars=range(8,32))
    for b in range(32):
        v=[0,0,-4,-2][b//4%4]
        for i,o in [(0,0),(2,0),(3,12),(5,0),(6,3),(8,0),(10,12),(11,0),(13,10),(14,7)]: s.put('bass',b*16+i,bass(29+v+o,.1,320,1800,.05,2.2,.6),.62)
        if b>=8:
            for i in range(0,16,1):
                n=[65,68,72,77][(i*3+b)%4]+v; s.put('arp',b*16+i,stab([n],.07,900+1100*(b%8)/8,1500,.03,.6,.05,.001,.02,.2,'sq'),.2,.5*np.sin(i))
        if b%4==0 and b>=4: s.put('pad',b*16,stab([53+v,60+v,63+v,68+v],64*s.st/SR,1100,0,2,.1,.13,.5,.6,.9),.25)
    s.delay('arp','fx',3,.5,.5); s.reverb('dr','fx',.7,.22); s.reverb('pad','fx',2,.3); s.duck(['pad','fx'],[b*16+i for b in range(32) for i in(0,6,10)],.35); s.out('electro',dict(kick=1,dr=.95,bass=.8,arp=.9,pad=.9,fx=.8))
def techno():
    s=Song(136); k=kick(s,'bd_zome',1.05,skip=(16,17)); s.seq('dr','..x...x...x...x.','hat_metal',.24,dur=.12); s.seq('dr','xoxoxoxoxoxoxoxo','hat_zan',.13,.2,dur=.06); s.seq('dr','....x.......x...','sn_generic',.2,dur=.2,bars=range(8,32)); s.seq('dr','x.o.x.o.x.o.x.o.','ride_via',.12,-.25,dur=.35,bars=range(20,32))
    for x in k: s.put('rum',x,smp('bd_zome'),.8)
    s.wrap('rum',lambda x:np.tanh(filt(x,'low',110)*2)); s.reverb('rum','rm',.5,.9,35,140)
    for b in range(32):
        w=.5-.5*np.cos(b/32*6.283)
        for i in (0,3,6,9,12,14): s.put('st',b*16+i,stab([45,52,57],.13,300+900*w,900+1500*w,.05,2.1,.06,.001,.03),.65,.25*(-1)**i)
        for i,g in zip(range(16),[0,.5,.8,.6]*4): 
            if g: s.put('bass',b*16+i,bass(33,.08,120,60,.1,.2,1,'sine'),g*.5)
        if b%4==2 : s.put('pc',b*16+7,smp('perc_impact1',.9),.25)
        if b>=8 and b%2: s.put('pc',b*16+10,stab([69,70],.15,1500,2500,.05,2.4,.03),.28)
    s.delay('st','fx',3,.55,.35,400,3000); s.delay('pc','fx',3,.6,.5); s.reverb('st','fx',2,.35); s.duck(['fx','rm','bass','st'],k,.6); s.out('techno',dict(kick=1.1,rm=.45,dr=1,bass=.8,st=.7,pc=.8,fx=.7))
def jungle():
    s=Song(164,.06); R=1.35
    pats=[('x.x.......xx....','....x.......x...','.......o.o.....o'),('x.x.......x.....','....x.........x.','.......o.o..,..o'),('..x.......xx....','....x..x....x...','.......,.o.....o'),('x.x...x.......x.','....x.....x..x..','.......o....o..o')]
    for q,(a,b,c) in enumerate(pats): brk(s,range(q,32,4),a,b,c,'x.o.x.o.x.o.x.o.',rate=R)
    s.seq('dr','x...............','drum_cymbal_hard',.3,bars=range(0,32,8),rate=1.2); s.seq('dr','x.......x.......','ride_tri',.13,.3,dur=.5,bars=range(16,32)); s.wrap('dr',crunch)
    for b in range(32):
        v=[0,0,-4,-2][b//2%4]
        for i,o,d in ([(0,0,.42),(6,0,.16),(10,3,.3)] if b%2==0 else [(0,0,.3),(4,7,.16),(8,5,.3),(14,-2,.14)]): s.put('bass',b*16+i,bass(33+v+o,d,130,120,.1,.2,1.1,'sine'),.8)
        c=[57+v,60+v,64+v,67+v,71+v]
        if b%2==0: s.put('pad',b*16,stab(c,32*s.st/SR*1.1,900,0,2,.1,.13,.35,.4,.95),.5); s.put('ep',b*16+3,rhodes([n+12 for n in c],1.2),.45); 
        if b>=8 and b%4==3: s.put('ep',b*16+6,rhodes([76+v,79+v],.8),.35)
        if b in (15,31): s.put('pc',b*16+4,smp('vinyl_rewind',1.4),.2)
    s.delay('ep','fx',6,.5,.5); s.reverb('pad','fx',2.4,.4); s.reverb('dr','fx',.5,.12); s.out('jungle',dict(dr=.85,bass=.85,pad=.9,ep=.9,pc=1,fx=.8))
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()
