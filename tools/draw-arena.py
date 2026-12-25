# Draws the hero arena partials (run from the repo root: python3 tools/draw-arena.py, then rebuild pages).
# The segment lengths and joint offsets here must match LEN and solve() in assets/studio/arena.js.
import math, json
INK='#121416'; SKIN='#F3C2A2'; SKIN2='#E2A27F'; CORAL='#FF8A6B'; CORAL2='#E9694F'; CREAM='#FFF3E6'; TEAL='#7FD3C8'
FLOOR=344; HX=206
L=dict(torso=62, ua=30, fa=28, th=46, sh=46)
STANCE=[8,0, 42,152, 22,165, 24,-4, -20,-46, 0,18, 0,0]
def d(a): r=math.radians(a); return (math.sin(r), math.cos(r))
def fk(P, hx=HX):
    t,h,lU,lF,rU,rF,lT,lS,rT,rS,lFt,rFt,dx,air=P
    def rot(x,y,a):
        r=math.radians(a); return (x*math.cos(r)-y*math.sin(r), x*math.sin(r)+y*math.cos(r))
    def solve(hy):
        hip=(hx+dx,hy)
        J={}
        J['hip']=hip
        nx,ny=rot(0,-L['torso'],t); J['neck']=(hip[0]+nx,hip[1]+ny)
        for k,(sx,sy),U,F in (('l',(7,-54),lU,lF),('r',(-5,-54),rU,rF)):
            ox,oy=rot(sx,sy,t); s=(hip[0]+ox,hip[1]+oy); e=(s[0]+L['ua']*d(U)[0], s[1]+L['ua']*d(U)[1]); w=(e[0]+L['fa']*d(F)[0], e[1]+L['fa']*d(F)[1])
            J[k+'s']=s; J[k+'e']=e; J[k+'w']=w
        for k,ox,T,S in (('l',5,lT,lS),('r',-5,rT,rS)):
            hj=(hip[0]+ox,hip[1]); kn=(hj[0]+L['th']*d(T)[0], hj[1]+L['th']*d(T)[1]); an=(kn[0]+L['sh']*d(S)[0], kn[1]+L['sh']*d(S)[1])
            J[k+'h']=hj; J[k+'k']=kn; J[k+'a']=an
        return J
    J=solve(0); low=max(J['la'][1]+7, J['ra'][1]+7, J['lk'][1]+9, J['rk'][1]+9, 15)
    return solve(FLOOR-low-air)
def tf(P):
    J=fk(P); t,h,lU,lF,rU,rF,lT,lS,rT,rS,lFt,rFt,dx,air=P
    f=lambda p,a: 'translate(%.1f %.1f) rotate(%.1f)' % (p[0],p[1],a)
    return dict(torso=f(J['hip'],t), head=f(J['neck'],t+h), lua=f(J['ls'],-lU), lfa=f(J['le'],-lF), rua=f(J['rs'],-rU), rfa=f(J['re'],-rF),
                lth=f(J['lh'],-lT), lsh=f(J['lk'],-lS), rth=f(J['rh'],-rT), rsh=f(J['rk'],-rS), lft=f(J['la'],lFt), rft=f(J['ra'],rFt)), J
T,J=tf(STANCE)
S='stroke="%s" stroke-width="2.400" stroke-linejoin="round" stroke-linecap="round"' % INK
def upper(shade): return '<path d="M-7.500 0C-10 9-9 22-5.500 30L5.500 30C9 22 10 9 7.500 0A7.500 7.500 0 0 0-7.500 0z" fill="%s" %s/><path d="M-3 6c-1.500 6-1 13 .500 18" stroke="%s" stroke-width="1.600" fill="none" stroke-linecap="round" opacity=".55"/>' % (shade,S,SKIN2 if shade==SKIN else INK)
def fore(shade): return ('<path d="M-6 0C-8 8-7 20-5 28L5 28C7 20 8 8 6 0A6 6 0 0 0-6 0z" fill="%s" %s/>' % (shade,S) +
  '<g class="ar-wrap" stroke="%s" stroke-width="2" stroke-linecap="round"><path d="M-5.500 19h11M-5.300 23h10.600"/></g>' % CREAM +
  '<g class="ar-glove" transform="translate(0 28)"><path d="M-9-5C-14 4-12 19-2 21C9 22 14 12 12 2C11-5 4-9-3-8z" fill="%s" %s/><path d="M8 0c5 1 7 6 4 10" fill="%s" %s/><path d="M-9-5h18v-5h-18z" fill="%s" %s/><path d="M-6-7.500h12" stroke="%s" stroke-width="1.600" stroke-linecap="round"/><path d="M-6 6c-1 5 1 10 5 11" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".6"/></g>' % (CORAL,S,CORAL2,S,INK,S,CREAM) +
  '<g class="ar-hand" transform="translate(0 28)"><path d="M-5-2C-7 3-5 9 0 10C5 9 7 3 5-2z" fill="%s" %s/></g>' % (shade,S))
def thigh(shade): return ('<path d="M-11 0C-13 14-11 34-7.500 46L7.500 46C11 34 13 14 11 0A11 11 0 0 0-11 0z" fill="%s" %s/>' % (shade,S) +
  '<path d="M-12.500-2C-14 9-13.500 19-12 27L12 27C13.500 19 14 9 12.500-2z" fill="%s" %s/><path d="M-12 22.500h24" stroke="%s" stroke-width="2.200"/><path d="M8.500 0v20" stroke="%s" stroke-width="2" opacity=".7"/>' % (CORAL,S,CREAM,CREAM))
def shin(shade): return ('<path d="M-7.500 0C-10.500 12-9.500 30-5.500 46L5.500 46C7.500 30 9.500 12 7.500 0A7.500 7.500 0 0 0-7.500 0z" fill="%s" %s/><path d="M-4 4q4 3 8 0" stroke="%s" stroke-width="1.600" fill="none" stroke-linecap="round" opacity=".6"/>' % (shade,S,SKIN2 if shade==SKIN else INK) +
  '<g class="ar-pad"><path d="M0 7C5 6 9 9 9 14L7.500 36C7 39 3 40 0 39z" fill="%s" %s/><path d="M3 12v22" stroke="%s" stroke-width="1.600" stroke-linecap="round" opacity=".8"/></g>' % (CORAL,S,CREAM) +
  '<g class="ar-ankle" stroke="%s" stroke-width="2" stroke-linecap="round"><path d="M-5.300 38h10.600M-5 42h10"/></g>' % CREAM)
def foot(shade): return ('<g class="ar-boot"><path d="M-7-8L-7 7L19 7C20 1 14-2 6-3L5-8z" fill="%s" %s/><path d="M-7 7h26" stroke="%s" stroke-width="3" stroke-linecap="round"/><path d="M-2-3h6M-2 0h7" stroke="%s" stroke-width="1.400" stroke-linecap="round"/></g>' % (INK,S,CORAL,CREAM) +
  '<g class="ar-bare"><path d="M-6-3C-7 2-6 6-4 7L17 7C19 6 19 3 16 2L5-3z" fill="%s" %s/><path d="M12 4.500v2.500M15 4.500v2.500" stroke="%s" stroke-width="1.200" stroke-linecap="round"/></g>' % (shade,S,INK))
torso=('<path d="M-13 2C-17-18-18-42-13-58C-6-63 8-63 14-57C18-42 17-18 14 2z" fill="%s" %s/>' % (INK,S) +
  '<path d="M-6-60C-4-52 6-52 9-60" fill="%s" %s/>' % (SKIN,S) +
  '<path d="M2-46c5 3 8 9 8 15M-2-30h9M-2-22h8" stroke="#3A4048" stroke-width="1.800" fill="none" stroke-linecap="round"/>' +
  '<path d="M-14-6L15-6L16 9C6 13-6 13-16 9z" fill="%s" %s/><path d="M-14-2.500h29.500" stroke="%s" stroke-width="2.400"/><path d="M0-6v4" stroke="%s" stroke-width="2"/>' % (CORAL,S,CREAM,INK))
head=('<path d="M-4-4h10v9h-10z" fill="%s" %s/>' % (SKIN,S) +
  '<g class="ar-tails" stroke="%s" stroke-width="3.200" stroke-linecap="round" fill="none"><path class="ar-tail-a" d="M-13-27q-10 0-16 7"/><path class="ar-tail-b" d="M-13-24q-8 4-10 13"/></g>' % CORAL2 +
  '<path d="M-14-22C-15-36-4-42 5-40C15-39 20-31 19-22C22-21 23-18 21-16L19-15C18-8 12-3 4-3C-6-3-13-11-14-22z" fill="%s" %s/>' % (SKIN,S) +
  '<path d="M-14-24C-16-38-4-45 6-43C13-42 18-38 19-33C10-36 0-35-8-30z" fill="%s" %s/>' % (INK,S) +
  '<path d="M-14-27C-6-33 8-34 19.500-29L19.500-24.500C8-29-5-28-14-22z" fill="%s" %s/>' % (CORAL,S) +
  '<path d="M-6-20c-3 0-4 4-2 7" stroke="%s" stroke-width="1.800" fill="none" stroke-linecap="round"/>' % INK +
  '<g class="ar-eye"><ellipse cx="11" cy="-20" rx="1.900" ry="2.400" fill="%s"/><path d="M7.500-25.500l7 1.300" stroke="%s" stroke-width="2.200" stroke-linecap="round"/></g><path class="ar-eye-shut" d="M8.500-20q3 2 6 0" stroke="%s" stroke-width="2" fill="none" stroke-linecap="round"/>' % (INK,INK,INK) +
  '<path d="M11-10.500q3 1 6-.500" stroke="%s" stroke-width="1.800" fill="none" stroke-linecap="round"/>' % INK)
g=lambda k,inner: '<g data-ar-p="%s" transform="%s">%s</g>' % (k,T[k],inner)
SH2='#E3AE8E'
fighter=(g('rua',upper(SH2))+g('rfa',fore(SH2))+g('rth',thigh(SH2))+g('rsh',shin(SH2))+g('rft',foot(SH2))+g('torso',torso)+g('head',head)+g('lth',thigh(SKIN))+g('lsh',shin(SKIN))+g('lft',foot(SKIN))+g('lua',upper(SKIN))+g('lfa',fore(SKIN)))
BX=356
bag=('<g class="ar-bag" data-ar-bag transform="rotate(0 %d 26)"><path d="M%d 26V78" stroke="%s" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/><path d="M%d 78L%d 104M%d 78L%d 104" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % (BX,BX,INK,BX,BX-26,BX,BX+26,INK) +
  '<path d="M%d 104C%d 96 %d 96 %d 104L%d 284C%d 304 %d 304 %d 284z" fill="%s" %s/>' % (BX-40,BX-30,BX+30,BX+40,BX+38,BX+30,BX-30,BX-38,CORAL,S) +
  '<path d="M%d 126h80M%d 262h76" stroke="%s" stroke-width="2.400"/><path d="M%d 126h80v-14c-20-8-60-8-80 0z" fill="%s" %s/>' % (BX-40,BX-38,INK,BX-40,CORAL2,S) +
  '<path d="M%d 140v104" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".45"/><path d="M%d 170v16M%d 200v16M%d 230v10" stroke="%s" stroke-width="2.400" stroke-linecap="round" opacity=".7"/>' % (BX-24,BX+16,BX+16,BX+16,INK) +
  '<path class="ar-dent" d="M%d 150C%d 175 %d 215 %d 240" stroke="%s" stroke-width="2.400" fill="none" stroke-linecap="round" opacity="0"/><circle cx="%d" cy="298" r="4.500" fill="%s"/></g>' % (BX-40,BX-30,BX-30,BX-40,INK,BX,INK))
svg=f'''<svg class="ar-svg" viewBox="0 0 520 380" fill="none" role="img" aria-label="A fighter in a boxing stance facing a heavy bag. Pick a move below and he throws it.">
  <defs><radialGradient id="ar-spot" cx="50%" cy="0%" r="90%"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <linearGradient id="ar-fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0D9CC"/><stop offset="1" stop-color="#F0D9CC" stop-opacity="0"/></linearGradient></defs>
  <g class="ar-bg"><path d="M150 0L60 344h170z" fill="url(#ar-spot)" opacity=".55"/><path d="M356 0L270 344h190z" fill="url(#ar-spot)" opacity=".4"/>
    <g class="ar-ropes" stroke="{INK}" stroke-opacity=".1" stroke-width="3" stroke-linecap="round"><path d="M0 196h520M0 236h520M0 276h520"/><path d="M28 180v164M492 180v164" stroke-opacity=".16" stroke-width="6"/></g>
    <circle class="ar-halo" cx="206" cy="210" r="118" stroke="{TEAL}" stroke-width="2.400" stroke-dasharray="64 26" opacity=".7"/><circle class="ar-halo ar-halo-b" cx="206" cy="210" r="140" stroke="#B9A7F5" stroke-width="2" stroke-dasharray="3 12" stroke-linecap="round" opacity=".8"/>
    <g class="ar-sun"><circle cx="206" cy="200" r="96" fill="#FFF3E6"/><circle cx="206" cy="200" r="126" stroke="#B9A7F5" stroke-width="2" opacity=".6"/><circle class="ar-breath" cx="206" cy="200" r="112" stroke="#7A5BD0" stroke-width="3" opacity=".5"/></g></g>
  <path d="M0 344h520v36H0z" fill="url(#ar-fl)"/><path d="M24 344h472" stroke="{INK}" stroke-width="3" stroke-linecap="round" opacity=".85"/>
  <g class="ar-mat"><rect x="96" y="341" width="230" height="9" rx="4.500" fill="#7A5BD0" stroke="{INK}" stroke-width="2.400"/><path d="M110 345.500h200" stroke="#fff" stroke-width="1.600" stroke-dasharray="2 8" stroke-linecap="round" opacity=".7"/></g>
  <ellipse class="ar-shadow" data-ar-shadow cx="{HX}" cy="348" rx="52" ry="6" fill="{INK}" opacity=".2"/>
  {bag}
  <g class="ar-fighter" data-ar-fighter>{fighter}</g>
  <g class="ar-fx" data-ar-fx></g>
</svg>'''
stage=f'''<figure class="ar-stage" data-ar-stage>
  <button type="button" class="ar-tap" data-ar-tap aria-label="Throw the next move in the combination"></button>
{svg}
  <p class="ar-call" data-ar-call aria-hidden="true"></p>
  <p class="ar-combo" data-ar-combo aria-hidden="true"><b>0</b><span>hits</span></p>
  <p class="ar-tip" data-ar-tip>Pick a move, or tap the bag</p>
  <div class="ar-pips" data-ar-pips aria-hidden="true">{"<i></i>"*12}</div>
  <div class="ar-win" data-ar-win hidden><p><b>That is twelve.</b> The 12-pack is twelve sessions like this, with me in your corner.</p><a class="nf-btn nf-coral" href="/fitness/book?pack=12" data-ar-book>Book your first session</a><button type="button" class="ar-again" data-ar-again>Go again</button></div>
  <p class="sr" data-ar-live aria-live="polite"></p>
</figure>
'''
open('partials/fitness/art/art-arena.html','w').write(stage)
MODES=[('boxing','Boxing',[('jab','Jab'),('cross','Cross'),('hook','Hook'),('upper','Uppercut')],'Hands first. Four punches, thrown clean, before any power.','/fitness/boxing','How I coach boxing'),
       ('kickboxing','Kickboxing',[('teep','Teep'),('round','Round kick'),('knee','Knee'),('low','Low kick')],'Kicks and knees. Balance first, then range, then speed.','/fitness/kickboxing','How I coach kickboxing'),
       ('yoga','Yoga',[('sit','Meditate'),('tree','Tree'),('warrior','Warrior')],'Slow down. Hold the shape and breathe with the ring.','/fitness/mobility-and-yoga','How I coach mobility and yoga')]
ui='<div class="ar-ui">\n  <div class="ar-tabs" role="group" aria-label="Pick what to train">'+''.join('<button type="button" data-ar-mode="%s" aria-pressed="%s">%s</button>' % (m,'true' if i==0 else 'false',n) for i,(m,n,_,_,_,_) in enumerate(MODES))+'</div>\n'
for i,(m,n,mv,line,href,lk) in enumerate(MODES):
    ui+='  <div class="ar-set" data-ar-set="%s"%s><div class="ar-moves">%s</div><p class="ar-about">%s <a href="%s">%s</a></p></div>\n' % (m,'' if i==0 else ' hidden',''.join('<button type="button" data-ar-move="%s">%s</button>' % (k,l) for k,l in mv),line,href,lk)
ui+='</div>\n'
open('partials/fitness/art/art-arena-ui.html','w').write(ui)
print(len(stage), json.dumps(STANCE))
