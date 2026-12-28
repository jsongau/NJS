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
G=lambda shade: 'url(#ar-gs)' if shade==SKIN else 'url(#ar-gs2)'
GC=lambda shade: 'url(#ar-gc)' if shade==SKIN else 'url(#ar-gc2)'
HAIR='#6A4028'  # brunette
EYE='#3E8E5A'   # green, natural
def upper(shade): return '<path d="M-6.500 0C-8.500 9-7.500 22-5 30L5 30C7.500 22 8.500 9 6.500 0A6.500 6.500 0 0 0-6.500 0z" fill="%s" %s/><path d="M2.500 5c1.500 5 1.500 11 .500 17" stroke="#fff" stroke-width="1.600" fill="none" stroke-linecap="round" opacity=".35"/><g class="ar-gold"><path d="M-7.900 8C-3 10 3 10 7.900 8L7.700 12.500C3 14.500-3 14.500-7.700 12.500z" fill="#EDBE4B" stroke="#121416" stroke-width="1.300"/><path d="M-2 10.500l2-1.200 2 1.200-2 1.200z" fill="#fff" stroke="#121416" stroke-width=".800"/></g><g class="ar-praj"><path d="M-7.800 9C-3 11 3 11 7.800 9L7.600 14C3 16-3 16-7.600 14z" fill="#2FB3A3" %s/><path d="M-6.500 14.500q-4 4-3.500 10M-5 15q-1 5 0 9" stroke="#2FB3A3" stroke-width="2" fill="none" stroke-linecap="round"/></g>' % (G(shade),S,S)
def fore(shade): return ('<path d="M-5.200 0C-7 8-6 20-4.400 28L4.400 28C6 20 7 8 5.200 0A5.200 5.200 0 0 0-5.200 0z" fill="%s" %s/>' % (G(shade),S) +
  '<g class="ar-wrap" stroke="%s" stroke-width="2" stroke-linecap="round"><path d="M-4.800 17h9.600M-4.600 21h9.200"/></g>' % CREAM +
  # The glove: padded body, a separate thumb, a strapped cuff with a tab, stitching and a highlight.
  '<g class="ar-glove" transform="translate(0 28)">'
  '<path d="M-10.500-3C-16 5-15 19-5.500 24C5 28 14.500 21 13.500 8.500C13 0 8-7 0-7.500z" fill="%s" %s/>' % (GC(shade),S) +
  '<path d="M9-2.500C15.500-2.500 18.500 5 15.500 11.500C13.500 15 9 14 8 9.500z" fill="%s" %s/>' % (CORAL2,S) +
  '<path d="M-9.500-12.500h19a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-19a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2z" fill="%s" %s/>' % (INK,S) +
  '<path d="M-8-8h10" stroke="%s" stroke-width="2" stroke-linecap="round"/><rect x="4.500" y="-10.500" width="5" height="5" rx="1.200" fill="%s"/>' % (CREAM,CORAL) +
  '<path d="M-10 7C-9 15-4 20 4 20.500" stroke="%s" stroke-width="1.300" stroke-dasharray="2 2.600" fill="none" stroke-linecap="round" opacity=".9"/>' % CREAM +
  '<path d="M-1 23.500c6 0 10-4 12-9" stroke="%s" stroke-width="1.400" fill="none" stroke-linecap="round" opacity=".55"/>' % INK +
  '<path d="M-8.500 1c-2.200 5-1.200 10 2 14" stroke="#fff" stroke-width="2.200" fill="none" stroke-linecap="round" opacity=".65"/></g>' +
  '<g class="ar-gold"><path d="M-5.600 18.500C-2 20 2 20 5.600 18.500L5.400 21.300C2 22.800-2 22.800-5.400 21.300z" fill="#EDBE4B" stroke="#121416" stroke-width="1.300"/><path d="M-5.300 22.600C-2 24 2 24 5.300 22.600L5.100 25.200C2 26.600-2 26.600-5.100 25.200z" fill="#EDBE4B" stroke="#121416" stroke-width="1.300"/><path d="M-3 19.800l1.500.400M-3 23.800l1.500.400" stroke="#fff" stroke-width="1" stroke-linecap="round"/></g><g class="ar-hand" transform="translate(0 28)"><path d="M-4.500-2C-6.500 3-5 9 0 10.500C5 9 6.500 3 4.500-2z" fill="%s" %s/><path d="M-1.500 5v4M1.500 5v4" stroke="%s" stroke-width="1" stroke-linecap="round" opacity=".6"/></g>' % (shade,S,INK))
def thigh(shade): return (
  '<path d="M-5-8C-14-8-19-2-17.500 6C-16.500 11-13.500 14-12.500 17C-12 28-9.500 38-7 46L7 46C10 36 12.500 20 12 6C12-2 8-8 1-8z" fill="%s" %s/>' % (G(shade),S) +
  '<path d="M4 24c1.500 7 1.500 13 .500 19" stroke="#fff" stroke-width="1.800" fill="none" stroke-linecap="round" opacity=".35"/><path d="M-8.500 27c.800 6 2.300 11 4 15" stroke="%s" stroke-width="1.400" fill="none" stroke-linecap="round" opacity=".45"/>' % INK +
  # shorts leg: covers the hip and the glute; the hem follows the gluteal fold
  '<path d="M-5-8.500C-15-8.500-20-2-18.500 6C-17.500 11.500-14.500 14.500-13.500 18L-13 22L12.800 20.500C13.200 13 13.200 3 12.500-2C11-6 7-8.500 1-8.500z" fill="%s" %s/>' % (GC(shade),S) +
  '<path d="M-12.800 23.500L12.600 22L12.300 25.500L-12.300 27z" fill="%s" opacity=".14"/>' % INK +
  '<path d="M-13.400 18.800L12.900 17.300" stroke="%s" stroke-width="2.200"/><path class="ar-out" d="M8.500-3v19" stroke="%s" stroke-width="2" opacity=".7"/>' % (CREAM,CREAM) +
  '<g class="ar-inn"><path d="M-3-6C-6 2-6 10-4 18" stroke="%s" stroke-width="1.600" fill="none" stroke-linecap="round" opacity=".45"/><path d="M0 24C-2.500 31-2.500 38-1 44" stroke="%s" stroke-width="1.500" fill="none" stroke-linecap="round" opacity=".4"/><path d="M-8 26c1 6 2.500 11 4 15" stroke="#fff" stroke-width="1.800" fill="none" stroke-linecap="round" opacity=".4"/></g>' % (INK,INK) +
  '<path d="M-17.500 5c.300 5 2 8.500 5 11" stroke="%s" stroke-width="1.600" fill="none" stroke-linecap="round" opacity=".4"/>' % INK +
  '<path d="M-12-3c-3 2-4 5-3.500 8" stroke="#fff" stroke-width="2.200" fill="none" stroke-linecap="round" opacity=".45"/>')
def shin(shade): return ('<path d="M-7 0C-12 9-11 26-5 46L5 46C6.500 30 8 12 7 0A7 7 0 0 0-7 0z" fill="%s" %s/><path d="M-3.500 4q3.500 3 7 0" stroke="%s" stroke-width="1.500" fill="none" stroke-linecap="round" opacity=".45"/><path d="M-8 12c-1 6 0 12 2 18" stroke="%s" stroke-width="1.300" fill="none" stroke-linecap="round" opacity=".35"/><path d="M3 12c1 8 .500 16-.500 24" stroke="#fff" stroke-width="1.600" fill="none" stroke-linecap="round" opacity=".35"/>' % (G(shade),S,INK,INK) +
  '<g class="ar-pad"><path d="M0 7C5 6 8.500 9 8.500 14L7 36C6.500 39 3 40 0 39z" fill="%s" %s/><path d="M3 12v22" stroke="%s" stroke-width="1.600" stroke-linecap="round" opacity=".8"/></g>' % (CORAL,S,CREAM) +
  '<g class="ar-gold"><path d="M-5.400 39.500C-2 41 2 41 5.400 39.500L5.200 42.400C2 43.800-2 43.800-5.200 42.400z" fill="#EDBE4B" stroke="#121416" stroke-width="1.300"/><circle cx="4.500" cy="44.500" r="1.500" fill="#EDBE4B" stroke="#121416" stroke-width="1.300"/></g><g class="ar-ankle" stroke="%s" stroke-width="2" stroke-linecap="round"><path d="M-5 38h10M-4.800 42h9.600"/></g>' % CREAM)
def foot(shade): return ('<g class="ar-boot"><path d="M-6.500-8L-6.500 7L18 7C19 1 13.500-2 6-3L5-8z" fill="%s" %s/><path d="M-6.500 7h24.500" stroke="%s" stroke-width="3" stroke-linecap="round"/><path d="M-2-3h6M-2 0h7" stroke="%s" stroke-width="1.400" stroke-linecap="round"/></g>' % (INK,S,CORAL,CREAM) +
  # The bare foot, drawn properly: heel, arch, ball, a big toe with its nail, the smaller toes behind it, ankle bone.
  '<g class="ar-bare" transform="scale(1.12)"><path d="M-5.300-6C-7.600-2.500-8.200 3-6.200 6.200C-5.400 7.300-4 7.400-2.800 7.200C.500 6.600 3 5.400 6 6.200C8.500 6.900 11 7.600 14 7.500C17.500 7.400 20.300 6.300 20.200 4.300C20.100 2.600 17.500 1.700 14.800 1.200C11 .400 7.600-1 6-3C5.200-4 5-5 5-6z" fill="%s" %s/>' % (G(shade),S) +
  '<g class="ar-toes"><path d="M9.200.200q1.500-1.300 2.900-.100M11.800 1q1.500-1.100 2.800.100M14.200 1.700q1.400-.900 2.600.300" stroke="%s" stroke-width="1.300" fill="none" stroke-linecap="round"/><path d="M15.600 3.400C17.600 2.700 20 3.200 20.200 4.500C20.300 5.900 18 6.700 15.800 6.600" fill="%s" stroke="%s" stroke-width="1.400" stroke-linejoin="round"/><path d="M18.300 3.700q1.100.300 1.300 1.200" stroke="#fff" stroke-width="1.100" fill="none" stroke-linecap="round" opacity=".9"/></g>' % (INK,G(shade),INK) +
  '<path d="M-2.500 6.800C.500 5 3.500 4.600 6.500 6" stroke="%s" stroke-width="1.200" fill="none" stroke-linecap="round" opacity=".45"/><path d="M-1.800-2.600q2-1.600 4 0" stroke="%s" stroke-width="1.200" fill="none" stroke-linecap="round" opacity=".5"/><path d="M-6.300-1c-.800 2-.800 4 0 5.600" stroke="#fff" stroke-width="1.400" fill="none" stroke-linecap="round" opacity=".5"/><path d="M4-1.500c3 2 6 3 9.500 3.600" stroke="#fff" stroke-width="1.300" fill="none" stroke-linecap="round" opacity=".4"/></g>' % (INK,INK))
# The body. Its first path is the outline arena.js redraws to round the back, so keep the two in step.
def body(a=0): h=a/2; return 'M-12 2C%s -12 %s -24 %s -34C-14 -44 -15 -52 -11 -58C-5 -63 8 -63 13 -57C19 -50 18 -42 %s -36C%s -30 %s -18 13 2z' % (-13+a,-7+a,-10+h,14+h,9+a,8+a)
torso=('<path d="%s" fill="url(#ar-gs)" %s/>' % (body(),S) +
  '<path d="M3-30v14" stroke="%s" stroke-width="1.400" stroke-linecap="round" opacity=".5"/><circle cx="6" cy="-13" r="1" fill="%s" opacity=".6"/>' % (SKIN2,INK) +
  # crop top
  '<path d="M-11-58C-5-63 8-63 13-57C19-50 18-42 14-36C6-33.500-4-33.500-10-34.500C-14-44-15-52-11-58z" fill="url(#ar-gk)" %s/><path d="M-10-37.500C-3-36.500 7-36.500 14.500-39" stroke="%s" stroke-width="2.200" fill="none"/><path d="M5-55c4 3 7 7 8 12" stroke="#59616B" stroke-width="1.600" fill="none" stroke-linecap="round"/>' % (S,CORAL) +
  '<path d="M-10.500-15C-14.500-11-16-3-13.500 6L13 8L13.500-15z" fill="url(#ar-gc)" %s/>' % S +
  '<path d="M-11.500-11.500h25" stroke="%s" stroke-width="2.600"/><path d="M1-15v4" stroke="%s" stroke-width="2"/>' % (CREAM,INK))
head=('<path d="M-3.500-4h8.500v9h-8.500z" fill="%s" %s/>' % (SKIN,S) +
  # ponytail, tied high, swinging behind
  '<g class="ar-tails"><path class="ar-tail-a" d="M-5-43C-22-52-38-38-38-16C-38 4-33 22-25 36C-25 22-27 8-25-6C-23-18-16-28-8-33z" fill="%s" %s/><path class="ar-tail-b" d="M-30-22c-3 14-2 30 3 44M-22-30c-5 10-6 22-4 34" stroke="#8C5A3A" stroke-width="1.600" fill="none" stroke-linecap="round"/></g>' % (HAIR,S) +
  '<path d="M-13.500-22C-14.500-35-4-41 5-39.500C14-38.500 18.500-31 18-23C20-21.500 21-18.500 19.500-16.500L18-15.500C17.500-8.500 12-3 4.500-3C-5.500-3-12.500-11-13.500-22z" fill="%s" %s/>' % (SKIN,S) +
  '<path d="M-14-22C-17-37-5-46 6-44C13-43 18-39 19-33C12-37 4-36-1-31C-3-25-6-20-9-17C-11-18-13-20-14-22z" fill="%s" %s/>' % (HAIR,S) +
  '<path d="M-8-39c5-3.500 12-4 18-1.500" stroke="#8C5A3A" stroke-width="1.600" fill="none" stroke-linecap="round"/>' +
  '<path class="ar-band" d="M-13.500-29C-6-35 8-36 19-31.500L19-27.500C8-31.500-4-30.500-12.500-25z" fill="%s" %s/>' % (CORAL,S) +
  # kickboxing: a Thai rope headband with two cords trailing from the knot
  '<g class="ar-hp ar-hp-kick"><path d="M-13-27.500q-9-2-13 5M-13-26.500q-7 4-8 13" stroke="#2FB3A3" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M-13-27.500q-9-2-13 5M-13-26.500q-7 4-8 13" stroke="%s" stroke-width="1" stroke-dasharray="1 3" fill="none" stroke-linecap="round" opacity=".7"/><circle cx="-13" cy="-27" r="2.800" fill="#2FB3A3" %s/><path d="M-8-30.500l3-2.500M-2-32.500l2.500-2.800M5-33l2-3M12-31.500l1.500-3" stroke="%s" stroke-width="1.200" stroke-linecap="round" opacity=".7"/></g>' % (INK,S,INK) +
  # yoga: hair up in a bun with a lotus pin
  '<g class="ar-hp ar-hp-yoga" transform="translate(3 -31) scale(.8)"><path d="M0 0C-6-3-6-9 0-11C6-9 6-3 0 0z" fill="#fff" stroke="#B8860B" stroke-width="1.600" stroke-linejoin="round"/><path d="M0 0C-8 0-10-5-8-9C-4-8-1-5 0 0zM0 0C8 0 10-5 8-9C4-8 1-5 0 0z" fill="#FBE7A6" stroke="#B8860B" stroke-width="1.600" stroke-linejoin="round"/><circle cy="-1" r="1.400" fill="#B8860B"/></g>' +
  '<circle class="ar-scr" cx="-6" cy="-40.500" r="3.400" fill="%s" %s/>' % (CORAL2,S) +
  '<path d="M-4.500-19c-2.500 0-3.500 3.500-1.500 6" stroke="%s" stroke-width="1.600" fill="none" stroke-linecap="round"/><circle cx="-5" cy="-11.500" r="1.500" fill="%s" stroke="%s" stroke-width="1"/>' % (INK,CREAM,INK) +
  '<circle cx="9" cy="-13.500" r="3.400" fill="%s" opacity=".35"/>' % CORAL +
  '<g class="ar-eye"><path d="M7.800-20.200q4-4 8.200-.600q-4 3.600-8.200.600z" fill="#fff"/><circle cx="12" cy="-20.300" r="2.300" fill="%s"/><circle cx="12.200" cy="-20.300" r="1.050" fill="%s"/><circle cx="12.900" cy="-21.200" r=".650" fill="#fff"/><path d="M7.500-22.500q4-3.500 8.500-.800l3.400-2.400" stroke="%s" stroke-width="1.800" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M7.500-27q4-2 8-.500" stroke="%s" stroke-width="1.500" fill="none" stroke-linecap="round"/></g>' % (EYE,INK,INK,'#4A2C1C') +
  '<path class="ar-eye-shut" d="M8-20q4 3 8 .200l2.400 1.200" stroke="%s" stroke-width="1.800" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' % INK +
  '<path d="M12.500-10.200q2.500 1.800 5-.200" stroke="#D2463A" stroke-width="2.200" fill="none" stroke-linecap="round"/>')
g=lambda k,inner: '<g data-ar-p="%s" transform="%s">%s</g>' % (k,T[k],inner)
SH2='#E3AE8E'
fighter=(g('rua',upper(SH2))+g('rfa',fore(SH2))+g('rth',thigh(SH2))+g('rsh',shin(SH2))+g('rft',foot(SH2))+g('torso',torso)+g('head',head)+g('lth',thigh(SKIN))+g('lsh',shin(SKIN))+g('lft',foot(SKIN))+g('lua',upper(SKIN))+g('lfa',fore(SKIN)))
BX=356
bag=('<g class="ar-bag" data-ar-bag transform="rotate(0 %d 26)"><path d="M%d 26V78" stroke="%s" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/><path d="M%d 78L%d 104M%d 78L%d 104" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % (BX,BX,INK,BX,BX-26,BX,BX+26,INK) +
  '<path d="M%d 104C%d 96 %d 96 %d 104L%d 284C%d 304 %d 304 %d 284z" fill="%s" %s/>' % (BX-40,BX-30,BX+30,BX+40,BX+38,BX+30,BX-30,BX-38,CORAL,S) +
  '<path d="M%d 126h80M%d 262h76" stroke="%s" stroke-width="2.400"/><path d="M%d 126h80v-14c-20-8-60-8-80 0z" fill="%s" %s/>' % (BX-40,BX-38,INK,BX-40,CORAL2,S) +
  '<path d="M%d 140v104" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".45"/><path d="M%d 170v16M%d 200v16M%d 230v10" stroke="%s" stroke-width="2.400" stroke-linecap="round" opacity=".7"/>' % (BX-24,BX+16,BX+16,BX+16,INK) +
  '<path class="ar-dent" d="M%d 150C%d 175 %d 215 %d 240" stroke="%s" stroke-width="2.400" fill="none" stroke-linecap="round" opacity="0"/><circle cx="%d" cy="298" r="4.500" fill="%s"/></g>' % (BX-40,BX-30,BX-30,BX-40,INK,BX,INK))
svg=f'''<svg class="ar-svg" viewBox="0 0 520 380" fill="none" role="img" aria-label="A woman in a boxing stance facing a heavy bag. Pick a move below and she throws it.">
  <defs><radialGradient id="ar-spot" cx="50%" cy="0%" r="90%"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <linearGradient id="ar-gs" x1="0" x2="1"><stop offset="0" stop-color="#D99872"/><stop offset=".42" stop-color="#F3C2A2"/><stop offset="1" stop-color="#FBD9C0"/></linearGradient>
  <linearGradient id="ar-gs2" x1="0" x2="1"><stop offset="0" stop-color="#BF8260"/><stop offset=".6" stop-color="#DBA583"/><stop offset="1" stop-color="#E3AE8E"/></linearGradient>
  <radialGradient id="ar-gc" cx=".42" cy=".3" r=".85"><stop offset="0" stop-color="#FFB49C"/><stop offset=".45" stop-color="#FF8A6B"/><stop offset="1" stop-color="#DB5A40"/></radialGradient>
  <radialGradient id="ar-gc2" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#F08367"/><stop offset="1" stop-color="#C24E37"/></radialGradient>
  <linearGradient id="ar-gk" x1="0" x2="1"><stop offset="0" stop-color="#0B0C0E"/><stop offset="1" stop-color="#343A42"/></linearGradient>
  <linearGradient id="ar-fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0D9CC"/><stop offset="1" stop-color="#F0D9CC" stop-opacity="0"/></linearGradient></defs>
  <g class="ar-bg"><path d="M150 0L60 344h170z" fill="url(#ar-spot)" opacity=".55"/><path d="M356 0L270 344h190z" fill="url(#ar-spot)" opacity=".4"/>
    <g class="ar-ropes" stroke="{INK}" stroke-opacity=".1" stroke-width="3" stroke-linecap="round"><path d="M0 196h520M0 236h520M0 276h520"/><path d="M28 180v164M492 180v164" stroke-opacity=".16" stroke-width="6"/></g>
    <circle class="ar-halo" cx="206" cy="210" r="118" stroke="{TEAL}" stroke-width="2.400" stroke-dasharray="64 26" opacity=".7"/><circle class="ar-halo ar-halo-b" cx="206" cy="210" r="140" stroke="#B9A7F5" stroke-width="2" stroke-dasharray="3 12" stroke-linecap="round" opacity=".8"/>
    <g class="ar-sun"><circle cx="206" cy="200" r="96" fill="#FFF3E6"/><circle cx="206" cy="200" r="126" stroke="#B9A7F5" stroke-width="2" opacity=".6"/><circle class="ar-breath" cx="206" cy="200" r="112" stroke="#7A5BD0" stroke-width="3" opacity=".5"/></g></g>
  <path d="M0 344h520v36H0z" fill="url(#ar-fl)"/><path d="M24 344h472" stroke="{INK}" stroke-width="3" stroke-linecap="round" opacity=".85"/>
  <g class="ar-block"><rect x="222" y="327" width="30" height="16" rx="3" fill="#C9A27A" stroke="{INK}" stroke-width="2.400"/><path d="M228 332h18" stroke="#fff" stroke-width="1.400" stroke-linecap="round" opacity=".6"/></g>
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
  <p class="ar-open" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>The Movement Lab</p>
  <p class="sr" data-ar-live aria-live="polite"></p>
</figure>
'''
open('partials/fitness/art/art-arena.html','w').write(stage)
MODES=[('boxing','Boxing',[('jab','Jab'),('cross','Cross'),('hook','Hook'),('upper','Uppercut')],'Hands first. Four punches, thrown clean, before any power.','/fitness/boxing','How I coach boxing'),
       ('kickboxing','Kickboxing',[('teep','Teep'),('round','Roundhouse'),('knee','Knee'),('switch','Switch kick')],'Kicks and knees. Balance first, then range, then speed.','/fitness/kickboxing','How I coach kickboxing'),
       ('yoga','Yoga',[('warrior2','Warrior II'),('tree','Tree'),('warrior3','Warrior III'),('sugar','Sugar cane')],'Slow down. She sits and breathes between shapes. Hold each one with the ring.','/fitness/mobility-and-yoga','How I coach mobility and yoga')]
ACT='''<button type="button" class="ar-auto" data-ar-auto aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="ar-ic-play" d="M8 5.500v13l11-6.500z"/><path class="ar-ic-stop" d="M7 6h3.500v12H7zM13.500 6H17v12h-3.500z"/></svg><span data-ar-auto-t>Auto play</span></button>
    <a class="ar-book" href="/fitness/book?pack=12&amp;focus=boxing" data-ar-book>Train this with me<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6.500l5.500 5.500-5.500 5.500"/></svg></a>
    <button type="button" class="ar-snd" data-ar-snd aria-pressed="true" aria-label="Sound is on. Turn it off"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path class="ar-snd-on" d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/><path class="ar-snd-off" d="M15.500 9.500l5 5M20.500 9.500l-5 5"/></svg></button>
'''
# Mode plates, third drawing (64 grid, 2026-12-25). Glove: a long cuff with two crossed straps, splint rails along the
# back of the hand, a padded knuckle panel and an attached thumb (the build premium leather gloves share; no brand marks).
# Kick: a bare foot with heel, arch, ankle bone, big toe and nail and three small toes, landing the instep on a Thai pad.
# Yoga: a nine petal lotus in three layers over water, a glow behind it and petals drifting down.
ICON={'boxing':'<svg viewBox="0 0 64 64" aria-hidden="true"><g class="ti-fx ti-box-fx"><path d="M57 16l4-4M59 31h5M57 46l4 4"/><path class="ti-star" d="M55 25l2 3.500 3.500 2-3.500 2-2 3.500-2-3.500-3.500-2 3.500-2z"/></g><g class="ti-box"><path class="d" d="M8 22.500l14-2.500v27l-14-2.500a3 3 0 0 1-3-3v-16a3 3 0 0 1 3-3z"/><path class="w" d="M6.500 27.500l15 13M6.500 40.500l15-13"/><path class="w2" d="M6 34h3M18 34h3.500"/><path class="f" d="M22 18.500c6-5.500 18-7 27-1.500 8 5 10 16 5 24-4 6.500-12 9-21 9H22z"/><path class="rg" d="M25.500 22c5-2.400 10.500-3.200 15.500-2.600M25.500 25.200c5-2.200 10-3 14.800-2.600M25.500 28.400c4.500-2 9-2.700 13.600-2.500M25.500 31.600c4-1.600 8-2.300 12-2.200M25.500 34.800c3-1.200 6-1.700 9-1.800"/><path class="l" d="M44.500 16c-3.500 8-3.500 20 2.500 30"/><path class="f2" d="M27 38c5-4.500 15-4.500 19 .500 3 4 0 9.500-6.500 10.500-5 .800-10-.300-13-3"/><path class="l" d="M41 36.500l3-4.500"/><path class="st" d="M24 46.500c9 1.500 19 .500 26-4"/><path class="h" d="M30 15c6-2.300 13-1.500 18 2"/><path class="h" d="M50 22c2 2.500 3 5.500 3 8.500"/></g></svg>',
      'kickboxing':'<svg viewBox="0 0 64 64" aria-hidden="true"><path class="ti-fx ti-kick-arc" d="M14 60c14 0 27-8 35-22"/><g class="ti-pad"><rect class="d" x="52" y="6" width="9" height="34" rx="4.500"/><path class="w" d="M56.500 12v22"/><path class="w2" d="M53.500 17h6M53.500 29h6"/></g><g class="ti-kick"><g transform="translate(27 38) rotate(-32)"><path class="sk" d="M-34-6L0-6C8-7.500 16-6 23-3.500C26.500-2.600 28.600-.800 28 1.200C27.400 3 25 3.400 22.500 4.200C20.500 6.400 17.500 7.600 14.500 6.600C11.500 5.400 9 4.400 6.500 5.600C4.500 8.600 .500 9.800-3 8.400C-5.500 7.400-6.500 6.200-8 6L-34 6Z"/><path class="sh" d="M-30 2.800L-9 3.200"/><circle class="l" cx="-1" cy=".500" r="2.600"/><path class="l" d="M2 6.400c3-1.600 6-1.800 9-.600"/><path class="l" d="M24.500 3.600c-.600-1.400-.400-2.600.400-3.600M22 4.600c-.700-1.400-.600-2.800.100-3.800M19.600 5.800c-.700-1.300-.700-2.600-.100-3.600"/><path class="nl" d="M25.600-2.400c1.200.300 2 1 2.300 2.200"/><path class="h" d="M-28-3h22c6-.600 12 0 17 1.200"/></g></g><g class="ti-fx ti-kick-fx"><path d="M50 10l-3-4M50 38l-2.500 4M45 14l-4.500-2"/></g></svg>',
      'yoga':'<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="tig-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7B6DA"/><stop offset=".55" stop-color="#A98BF0"/><stop offset="1" stop-color="#6B4FC8"/></linearGradient><linearGradient id="tig-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD9EC"/><stop offset="1" stop-color="#C5B2FA"/></linearGradient><radialGradient id="tig-g"><stop offset="0" stop-color="#FFE9A8"/><stop offset="1" stop-color="#FFE9A8" stop-opacity="0"/></radialGradient></defs><circle class="ti-glow" cx="32" cy="27" r="22" fill="url(#tig-g)"/><g class="ti-fall"><path class="fp fp1" d="M12 6c3 1 4 4 2 7-3-1-4-4-2-7z"/><path class="fp fp2" d="M50 4c3 1.500 3.500 4.500 1.500 7-3-1.500-3.500-4.500-1.500-7z"/><path class="fp fp3" d="M30 2c2.500 1.500 2.500 4 .500 6-2.500-1.500-2.500-4-.500-6z"/></g><g class="ti-lotus"><path class="pa pl3" d="M32 50C19 53 8 49 3 40c10-3 22 1 29 10z"/><path class="pa pr3" d="M32 50c13 3 24-1 29-10-10-3-22 1-29 10z"/><path class="pa pl2" d="M32 50c-13-1-21-9-23-21 10 1 20 9 23 21z"/><path class="pa pr2" d="M32 50c13-1 21-9 23-21-10 1-20 9-23 21z"/><path class="pb pl1" d="M32 50c-10-6-14-17-10-29 8 6 12 17 10 29z"/><path class="pb pr1" d="M32 50c10-6 14-17 10-29-8 6-12 17-10 29z"/><path class="pa pc" d="M32 50c-7-9-7-23 0-34 7 11 7 25 0 34z"/><path class="vn" d="M32 22c-2.500 8-2.500 17 0 25M22 30c3 5 6 11 8 17M42 30c-3 5-6 11-8 17"/></g><g class="ti-water"><path d="M10 55c7-2 15-2 22 0s15 2 22 0"/><path d="M18 60c5-1.500 9-1.500 14 0s9 1.500 14 0"/></g><g class="ti-fx ti-yoga-fx"><path d="M9 20l1 2.500 2.500 1-2.500 1-1 2.500-1-2.500-2.500-1 2.500-1zM54 16l.800 2 2 .800-2 .800-.800 2-.800-2-2-.800 2-.800z"/></g></svg>'}
ui='<div class="ar-ui">\n  <div class="ar-act">\n    '+ACT+'  </div>\n  <div class="ar-tabs" role="group" aria-label="Pick what to train">'+''.join('<button type="button" class="ar-tab ar-tab-%s" data-ar-mode="%s" aria-pressed="%s">%s<span>%s</span></button>' % (m,m,'true' if i==0 else 'false',ICON[m],n) for i,(m,n,_,_,_,_) in enumerate(MODES))+'</div>\n'
# The coaching cue: arena.js writes the cue of the move being shown here (CUE), so the words always match the drawing.
ui+='  <p class="ar-cue" data-ar-cue><b>The Movement Lab</b><span>Explore the techniques we practice on the training floor.</span></p>\n'
for i,(m,n,mv,line,href,lk) in enumerate(MODES):
    ui+='  <div class="ar-set" data-ar-set="%s"%s><div class="ar-moves">%s</div><p class="ar-about">%s <a href="%s">%s</a></p></div>\n' % (m,'' if i==0 else ' hidden',''.join('<button type="button" data-ar-move="%s">%s</button>' % (k,l) for k,l in mv),line,href,lk)
ui+='</div>\n'
open('partials/fitness/art/art-arena-ui.html','w').write(ui)
print(len(stage), json.dumps(STANCE))
