/* Escena 3D de la intro de la portada (WebGL2, sin librerías).

   La idea: un solo punto de luz lo hace todo. Cae, impacta y levanta la «i»; rebota dibujando la «W»; salta y aterriza como el
   punto de la «i». Ese segundo impacto enciende el símbolo y empuja el nombre a su sitio.

   Todo es función del tiempo (pinta(t)): la web lo reproduce en vivo y el MP4 sale de aquí mismo, fotograma a fotograma.
   En la web corre dentro de un worker con OffscreenCanvas, así que no compite con la carga de la página. Donde no se puede,
   js/intro.js lo ejecuta en la propia página. Coordenadas: las del símbolo (caja de 48 × 48, la «y» hacia abajo) y la z hacia quien mira. */
(() => {
  'use strict';

  // ---------- partitura (segundos) ----------
  const T = { enciende: .05, cae: .36, impacto: .62, sube: .665, salta: .81, w: [.99, 1.1, 1.22, 1.33, 1.47], aterriza: 2.02, nombre: 2.06, plano: 2.3, marca: 2.86, sale: 3.64 };
  const SUELO = 41;
  const W = [[17, 19], [23.5, 38], [30, 23.5], [36.5, 38], [43, 19]];

  const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mez = (a, b, u) => a + (b - a) * u;
  const suave = (u) => { u = lim(u); return u * u * u * (u * (u * 6 - 15) + 10); };
  const frena = (u, p = 4) => 1 - Math.pow(1 - lim(u), p);
  const azar = (() => { let s = 20261215; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();

  // ---------- el punto de luz: dónde está en cada instante ----------
  const Y0 = -30;
  const sal = (() => { const dx = W[4][0] - W[3][0], dy = W[4][1] - W[3][1], l = Math.hypot(dx, dy); return [dx / l, dy / l]; })();
  const VUELO = [[43, 19], [43 + sal[0] * 46, 19 + sal[1] * 46], [9, -46], [8, 9]];
  const bajaW = (u) => Math.pow(u, 1.35), subeW = (u) => 1 - Math.pow(1 - u, 1.35);
  function muelle(t) {   // el punto, al aterrizar: baja hasta tocar el palo y vuelve a su sitio
    const d = t - T.aterriza; return d < 0 ? 0 : Math.exp(-8.5 * d) * Math.sin(27 * d);
  }
  function pluma(t) {
    if (t < T.cae) { const u = lim((t - T.enciende) / (T.cae - T.enciende)); return [8, Y0 - 3.2 * Math.sin(u * Math.PI * .5) ** 2, 0]; }
    if (t < T.impacto) { const u = (t - T.cae) / (T.impacto - T.cae); return [8, mez(Y0 - 3.2, 38, Math.pow(u, 2.3)), 0]; }
    if (t < T.sube) return [8, 38, 0];
    if (t < T.salta) return [8, mez(38, 19, subeW((t - T.sube) / (T.salta - T.sube))), 0];
    if (t < T.w[0]) { const u = (t - T.salta) / (T.w[0] - T.salta); return [mez(8, 17, u), 19 - 40 * u * (1 - u), 5 * Math.sin(Math.PI * u)]; }
    for (let i = 0; i < 4; i++) if (t < T.w[i + 1]) {
      const u = (t - T.w[i]) / (T.w[i + 1] - T.w[i]), h = i % 2 ? subeW(u) : bajaW(u);
      return [mez(W[i][0], W[i + 1][0], h), mez(W[i][1], W[i + 1][1], h), 0];
    }
    if (t < T.aterriza) {   // parábola con el tiempo estirado arriba: casi se para y luego se lanza
      const v = (t - T.w[4]) / (T.aterriza - T.w[4]), u = v + .62 * Math.sin(2 * Math.PI * v) / (2 * Math.PI), q = 1 - u;
      const b = [q * q * q, 3 * q * q * u, 3 * q * u * u, u * u * u];
      return [0, 1].map((k) => b.reduce((s, c, i) => s + c * VUELO[i][k], 0)).concat(15 * Math.sin(Math.PI * u));
    }
    return [8, 9 + 3.4 * muelle(t), 0];
  }

  // ---------- cámara ----------
  function pista(t, claves) {
    let v = claves[0][0];
    for (let i = 1; i < claves.length; i++) { const [val, ini, dur, f] = claves[i]; v += (val - claves[i - 1][0]) * (f || suave)((t - ini) / dur); }
    return v;
  }
  const golpe = (u) => 1 - Math.pow(1 - lim(u), 5);
  function camara(t, en) {
    const asp = en.W / en.H, alto = (h) => Math.log(Math.max(h, h * .84 / asp)), L = T.aterriza;
    const c = {
      x: pista(t, [[8.5], [15, .5, .5], [29, .78, .7], [24, 1.36, .6], [en.cx, L, .95, golpe]]),
      y: pista(t, [[-2], [23, .3, .42], [22, .78, .6], [1, 1.36, .55], [en.cy, L, .95, golpe]]),
      alto: Math.exp(pista(t, [[alto(86)], [alto(66), .28, .5], [alto(58), .78, .6], [alto(94), 1.34, .56], [Math.log(en.H / en.ppu), L, .95, golpe]])),
      giro: pista(t, [[-.7], [-.46, .3, .6], [.5, .72, .95], [.16, 1.5, .5], [0, L, .9, golpe]]),
      picado: pista(t, [[.1], [.3, .3, .5], [.17, .85, .6], [.04, 1.4, .5], [0, L, .9, golpe]]),
      ladeo: pista(t, [[-.07], [.035, .55, .9], [0, 1.4, .6]]),
    };
    for (const [t0, f] of [[T.impacto, 1], [T.aterriza, 1.35]]) {   // sacudida de los dos golpes
      const d = t - t0; if (d <= 0 || d > .7) continue;
      const a = f * Math.exp(-8 * d) * c.alto * .012;
      c.y += a * Math.cos(52 * d); c.x += a * .55 * Math.sin(41 * d + 1); c.ladeo += f * .012 * Math.exp(-8 * d) * Math.sin(38 * d);
      c.alto *= 1 - .035 * f * Math.exp(-11 * d);
    }
    return c;
  }
  const FOV = Math.tan(.29);   // mitad del campo de visión en vertical (objetivo largo, poca deformación)
  function matriz(c, asp) {   // proyección × vista, con la «y» del mundo hacia arriba
    const dist = c.alto / (2 * FOV), cp = Math.cos(c.picado), sp = Math.sin(c.picado), cy = Math.cos(c.giro), sy = Math.sin(c.giro);
    const z = [sy * cp, sp, cy * cp], o = [c.x + z[0] * dist, -c.y + z[1] * dist, z[2] * dist];
    let x = [cy, 0, -sy], y = [-sy * sp, cp, -cy * sp];
    const cr = Math.cos(c.ladeo), sr = Math.sin(c.ladeo); [x, y] = [x.map((v, i) => v * cr + y[i] * sr), y.map((v, i) => v * cr - x[i] * sr)];
    const d = (a) => -(a[0] * o[0] + a[1] * o[1] + a[2] * o[2]), fx = 1 / (FOV * asp), fy = 1 / FOV, n = 4, f = 3000, A = (f + n) / (n - f), B = 2 * f * n / (n - f);
    return { ojo: o, m: new Float32Array([x[0] * fx, y[0] * fy, z[0] * A, -z[0], x[1] * fx, y[1] * fy, z[1] * A, -z[1], x[2] * fx, y[2] * fy, z[2] * A, -z[2], d(x) * fx, d(y) * fy, d(z) * A + B, -d(z)]) };
  }
  const proyecta = (m, x, y, z) => { y = -y; const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5 + .5]; };

  // ---------- chispas: todas con su nacimiento calculado de antemano ----------
  function chispas() {
    const d = [];
    const echa = (t0, p, n, dir, abre, v0, v1, vida, tam) => {
      for (let i = 0; i < n; i++) {
        const a = dir + (azar() - .5) * abre, v = mez(v0, v1, azar() ** 1.8), fz = (azar() - .5) * 1.5;
        d.push(p[0], p[1], 0, t0 + azar() * .02, Math.cos(a) * v, Math.sin(a) * v, fz * v * .8, vida * mez(.45, 1, azar()), tam * mez(.5, 1.25, azar()), azar());
      }
    };
    const R = -Math.PI / 2;
    echa(T.impacto, [8, 40], 120, R, 3.0, 22, 230, .95, 1);
    echa(T.impacto, [8, 40.5], 50, R, 3.14, 90, 330, .5, .7);
    echa(T.salta, [8, 18], 10, R, 1.1, 20, 80, .4, .6);
    for (let i = 1; i < 4; i++) echa(T.w[i], [W[i][0], W[i][1] + (i % 2 ? 2.5 : -2.5)], 22, i % 2 ? R + .25 : R + .5, 2.5, 18, 125, .5, .7);
    echa(T.w[4], W[4], 34, Math.atan2(sal[1], sal[0]), 1.1, 40, 190, .6, .8);
    echa(T.aterriza, [8, 11], 150, R, 6.283, 30, 330, .95, 1);
    return new Float32Array(d);
  }

  // ---------- programas ----------
  const CAB = '#version 300 es\nprecision highp float;\n';
  const COMUN = `
    uniform float uT; uniform vec3 uLuz; uniform float uLuzF;
    const vec3 CALOR=vec3(1.0,.80,1.15), VIOLETA=vec3(.40,.15,1.0);
    vec3 alReves(vec3 c){ return -log(1.-min(c,vec3(.982))); }`;

  // tubos del símbolo: cada trazo es una cápsula de verdad que crece hasta donde va la luz
  const V_TUBO = `${CAB}layout(location=0) in float aH; layout(location=1) in vec3 aN;
    uniform mat4 uM; uniform vec4 uAB; uniform float uR,uZ,uEspejo; uniform vec2 uAplasta;
    out vec3 vP,vN;
    void main(){ vec2 A=uAB.xy,B=uAB.zw,e=B-A; float l=length(e); vec2 u=l>1e-4?e/l:vec2(0.,1.); vec2 s=vec2(-u.y,u.x);
      vec3 n=vec3(u*aN.x+s*aN.y,aN.z); vec3 p=vec3(mix(A,B,aH),0.)+uR*vec3(n.xy*uAplasta,n.z*uZ);
      vN=normalize(vec3(n.xy*max(uZ,.02),n.z)); vP=p; float y=uEspejo>0.?2.*uEspejo-p.y:p.y;
      gl_Position=uM*vec4(p.x,-y,p.z,1.); }`;
  const F_TUBO = `${CAB}${COMUN}
    in vec3 vP,vN; out vec4 o;
    uniform vec4 uTramo; uniform vec2 uTt; uniform float uSube,uTipo,uPlano,uTa,uEspejo,uBarre; uniform vec3 uOjo;
    const vec3 LK=vec3(-.50,-.62,.60), LB=vec3(.74,-.10,-.35);   // luz principal (arriba a la izquierda) y contraluz violeta
    void main(){
      vec3 N=normalize(vN), ojo=vec3(uOjo.x,-uOjo.y,uOjo.z), V=normalize(ojo-vP);
      vec2 e=uTramo.zw-uTramo.xy; float h=clamp(dot(vP.xy-uTramo.xy,e)/max(dot(e,e),1e-4),0.,1.);
      float u=uSube>.5?1.-pow(1.-h,1./1.35):pow(h,1./1.35);
      float edad=max(0.,uT-mix(uTt.x,uTt.y,u));
      vec3 base=vec3(.879,.846,.956);
      if(uTipo>.5){ vec4 c=uTipo>1.5?vec4(4.6,5.6,6.8,6.8):vec4(17.,19.,26.,19.); vec2 q=clamp((vP.xy-c.xy)/c.zw,-.12,1.12); base=mix(vec3(.558,.328,1.),vec3(.195,.044,1.),clamp((q.x+q.y)*.5,0.,1.)); }
      // la onda del segundo golpe recorre el símbolo y lo enciende
      float da=uT-uTa, r=length(vP.xy-vec2(8.,9.)), frente=da*150.;
      float vivo=da>0.?smoothstep(frente+2.,frente-14.,r):0.;
      float ola=da>0.?exp(-pow((r-frente)/9.,2.))*exp(-da*2.):0.;
      float calor=exp(-edad*5.2)*1.25+exp(-edad*17.)*4.;
      vec3 K=normalize(LK); float nv=max(dot(N,V),0.), fr=pow(1.-nv,2.6), dif=max((dot(N,K)+.30)/1.30,0.); vec3 H=normalize(K+V);
      float es=pow(max(dot(N,H),0.),70.)*1.5+pow(max(dot(N,H),0.),12.)*.20; float con=fr*smoothstep(-.35,.75,dot(N,normalize(LB)));
      vec3 L=uLuz-vP; float d2=dot(L,L), lam=max((dot(N,normalize(L))+.25)/1.25,0.); vec3 HL=normalize(normalize(L)+V);
      vec3 luz=(base*lam+pow(max(dot(N,HL),0.),40.)*.8)*uLuzF*30./(d2+30.);
      vec3 violeta=vec3(.50,.22,1.15);
      vec3 c=base*(.022+.15*dif*dif)+violeta*(con*1.9+fr*.22)+vec3(1.,.95,1.1)*es*.30+luz;
      vec3 enc=base*(.26+1.15*dif*dif)+violeta*con*2.4+mix(base,vec3(1.),.35)*fr*.35+vec3(1.,.96,1.06)*es*1.5+luz;
      c=mix(c,enc,vivo);
      c+=mix(CALOR,uTipo>.5?vec3(.42,.10,1.25):vec3(.62,.40,1.15),smoothstep(.03,.34,edad))*calor*2.4;
      c+=(CALOR*.6+base)*ola*9.;
      float lin=vP.x*.94-vP.y*.34; c=mix(c,alReves(base),uPlano);
      c+=vec3(1.,.95,1.05)*exp(-pow((lin-uBarre)/7.,2.))*(uTipo>.5?1.5:.5)*uPlano;
      float a=1.; if(uEspejo>0.){ float f=uEspejo-vP.y; a=.17*exp(-f*.12); }
      o=vec4(c*a,a); }`;

  // suelo: un mar de puntos que se levanta con cada golpe y se ilumina al pasar la luz
  const V_SUELO = `${CAB}${COMUN}
    layout(location=0) in vec2 aP; uniform mat4 uM; uniform vec3 uOjo; uniform float uPx,uY,uBrillo; uniform vec4 uG[2]; out vec3 vC;
    void main(){ vec3 p=vec3(aP.x,uY,aP.y); float sube=0.,cresta=0.;
      for(int i=0;i<2;i++){ float d=uT-uG[i].z; if(d>0.){ float r=length(p.xz-vec2(uG[i].x,0.)), R=d*uG[i].y, a=uG[i].w*exp(-d*1.5);
        float g=exp(-pow((r-R)/(9.+d*20.),2.)); float cola=r<R?exp(-(R-r)*.030)*sin((R-r)*.26):0.; sube+=a*(g*1.2+cola*.38); cresta+=a*(g+max(cola,0.)*.22); } }
      sube+=.55*sin(p.x*.045+uT*1.1)*cos(p.z*.06-uT*.8);
      p.y-=sube;
      vec3 L=uLuz-p; float luz=uLuzF*70./(dot(L,L)*.75+70.);
      gl_Position=uM*vec4(p.x,-p.y,p.z,1.); float dist=gl_Position.w; float px=uPx*(.50+min(cresta*.05,.45))/dist; gl_PointSize=clamp(px,1.6,9.)+.6;
      float nie=exp(-max(dist-uOjo.z*.0-140.,0.)*.0042)*smoothstep(10.,70.,dist); float chico=min(1.,px*px/2.2);
      vC=(vec3(.085,.06,.19)+mix(VIOLETA,CALOR,clamp(luz*.55,0.,1.))*luz*2.1+mix(VIOLETA*1.5,CALOR,clamp(cresta*.06,0.,1.))*cresta*.34)*nie*chico*uBrillo; }`;
  const F_SUELO = `${CAB}in vec3 vC; out vec4 o; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.55,r); o=vec4(vC*a,0.); }`;

  const V_CHISPA = `${CAB}layout(location=0) in vec2 aQ; layout(location=1) in vec4 aP; layout(location=2) in vec4 aV; layout(location=3) in vec2 aX;
    uniform mat4 uM; uniform float uT,uPx,uAsp,uY; out vec2 vQ; out vec3 vC;
    vec3 donde(float d){ float k=3.2; vec3 p=aP.xyz+aV.xyz*(1.-exp(-k*d))/k; p.y+=95.*d*d; if(p.y>uY) p.y=uY-(p.y-uY)*.35; return p; }
    void main(){ float d=uT-aP.w; vQ=aQ; if(d<=0.||d>=aV.w){ gl_Position=vec4(2.,2.,2.,1.); vC=vec3(0.); return; }
      float v=d/aV.w; vec3 p=donde(d), q=donde(max(d-.022,0.)); vec4 a=uM*vec4(p.x,-p.y,p.z,1.), b=uM*vec4(q.x,-q.y,q.z,1.);
      vec2 s=(a.xy/a.w-b.xy/b.w)*vec2(uAsp,1.); float l=length(s); vec2 u=l>1e-5?s/l:vec2(0.,1.), n=vec2(-u.y,u.x);
      float g=uPx*aX.x*.42/a.w*(1.-v*v*.8); g=max(g,.0016); vec4 c=aQ.y>0.?a:b; vec2 o=(n*aQ.x+u*aQ.y)*g; c.xy+=o/vec2(uAsp,1.)*c.w; gl_Position=c;
      vC=mix(vec3(1.2,.95,1.35)*7.,vec3(.42,.14,1.1)*5.,smoothstep(.0,.55,v+aX.y*.25))*(1.-v)*(1.-v); }`;
  const F_CHISPA = `${CAB}in vec2 vQ; in vec3 vC; out vec4 o; void main(){ float a=exp(-vQ.x*vQ.x*3.2)*(1.-smoothstep(.2,1.,abs(vQ.y)*.9)); o=vec4(vC*a,0.); }`;

  // estela del punto de luz
  const V_ESTELA = `${CAB}layout(location=0) in vec3 aP; layout(location=1) in vec3 aS; layout(location=2) in vec2 aL; uniform mat4 uM; uniform float uAsp,uPx; out vec2 vL;
    void main(){ vec4 a=uM*vec4(aP.x,-aP.y,aP.z,1.), b=uM*vec4(aS.x,-aS.y,aS.z,1.); vec2 s=(a.xy/a.w-b.xy/b.w)*vec2(uAsp,1.); float l=length(s); vec2 n=l>1e-6?vec2(-s.y,s.x)/l:vec2(0.);
      float g=uPx*2.7*pow(1.-aL.y,.7)/a.w; a.xy+=n*aL.x*g/vec2(uAsp,1.)*a.w; gl_Position=a; vL=aL; }`;
  const F_ESTELA = `${CAB}in vec2 vL; uniform float uF; out vec4 o; void main(){ float n=exp(-vL.x*vL.x*3.), k=1.-vL.y; o=vec4(mix(vec3(.45,.16,1.2)*3.,vec3(1.1,.9,1.3)*9.,k*k*n)*n*k*k*uF,0.); }`;

  // destellos: la cabeza de luz y la ráfaga horizontal de cada golpe
  const V_LUZ = `${CAB}layout(location=0) in vec2 aQ; uniform mat4 uM; uniform vec3 uP; uniform vec2 uTam; uniform float uAsp; out vec2 vQ;
    void main(){ vec4 a=uM*vec4(uP.x,-uP.y,uP.z,1.); a.xy+=aQ*uTam/vec2(uAsp,1.)*a.w; gl_Position=a; vQ=aQ; }`;
  const F_LUZ = `${CAB}in vec2 vQ; uniform vec3 uC; uniform float uModo; out vec4 o;
    void main(){ float r=length(vQ), a; if(uModo<.5){ a=smoothstep(.36,.26,r)+.16*exp(-r*r*9.)+.05*pow(max(0.,1.-r),3.); } else { a=exp(-abs(vQ.y)*9.)*pow(max(0.,1.-abs(vQ.x)),2.6); } o=vec4(uC*a,0.); }`;

  // letras: cada una es un plano que llega girando desde el fondo, al rojo blanco y desenfocada, y se enfoca al frenar
  const V_LETRA = `${CAB}layout(location=0) in vec2 aQ; uniform mat4 uM; uniform vec4 uCaja,uUV; uniform vec4 uMov; uniform vec3 uPal; out vec2 vU; out vec2 vP;
    void main(){ vec2 q=aQ*.5+.5; vec2 p=mix(uCaja.xy,uCaja.zw,q); vec2 c=(uCaja.xy+uCaja.zw)*.5; vP=p; vec2 d=(p-c)*uPal.z;
      float s=sin(uMov.z),k=cos(uMov.z); vec3 w=vec3(uPal.xy+c*uPal.z,0.)+vec3(d.x*k+uMov.x,d.y,d.x*s+uMov.y); vU=mix(uUV.xy,uUV.zw,q); gl_Position=uM*vec4(w.x,-w.y,w.z,1.); }`;
  const F_LETRA = `${CAB}${COMUN}in vec2 vU,vP; uniform sampler2D uTex; uniform vec3 uCol; uniform vec4 uMov; uniform float uLod,uCalor,uBarre,uEsc; out vec4 o;
    void main(){ vec2 e=vec2(exp2(uLod))*.75/vec2(textureSize(uTex,0)); float a=0.;
      if(uLod>.05){ for(int i=0;i<4;i++){ vec2 s=vec2(i%2==0?-1.:1.,i<2?-1.:1.); a+=textureLod(uTex,vU+e*s,uLod).r; a+=textureLod(uTex,vU+e*1.414*(i<2?vec2(s.x,0.):vec2(0.,s.x)),uLod).r; } a*=.125; } else a=texture(uTex,vU).r;
      a*=uMov.w; vec3 c=alReves(uCol)+(CALOR+uCol*.8)*uCalor*6.; c+=vec3(1.,.95,1.05)*exp(-pow((vP.x*.94-vP.y*.34-uBarre)/9.,2.))*1.3; o=vec4(c*a,a); }`;

  // resplandor: se reduce la imagen por pasos y se vuelve a ampliar sumando
  const V_PANT = `${CAB}out vec2 vU; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vU=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
  const F_BAJA = `${CAB}in vec2 vU; uniform sampler2D uTex; uniform vec2 uPaso; uniform float uUmbral; out vec4 o;
    vec3 c(float x,float y){ return min(texture(uTex,vU+uPaso*vec2(x,y)).rgb,vec3(60.)); }
    void main(){ vec3 s=c(0.,0.)*.125+(c(-2.,-2.)+c(2.,-2.)+c(-2.,2.)+c(2.,2.))*.03125+(c(0.,-2.)+c(-2.,0.)+c(2.,0.)+c(0.,2.))*.0625+(c(-1.,-1.)+c(1.,-1.)+c(-1.,1.)+c(1.,1.))*.125;
      if(uUmbral>0.){ float l=dot(s,vec3(.3,.45,.25)); s*=smoothstep(uUmbral*.55,uUmbral*1.6,l); } o=vec4(s,1.); }`;
  const F_SUBE = `${CAB}in vec2 vU; uniform sampler2D uTex; uniform vec2 uPaso; uniform float uF; out vec4 o;
    vec3 c(float x,float y){ return texture(uTex,vU+uPaso*vec2(x,y)).rgb; }
    void main(){ vec3 s=c(0.,0.)*4.+(c(-1.,0.)+c(1.,0.)+c(0.,-1.)+c(0.,1.))*2.+c(-1.,-1.)+c(1.,-1.)+c(-1.,1.)+c(1.,1.); o=vec4(s/16.*uF,1.); }`;

  // montaje final: ondas de choque que doblan la imagen, resplandor, niebla, revelado y la salida en puntos hacia la web
  const F_FINAL = `${CAB}in vec2 vU; uniform sampler2D uTex,uBrillo; uniform vec2 uRes; uniform vec4 uOnda[2]; uniform vec4 uNiebla; uniform vec2 uHor; uniform float uT,uFlash,uGlow,uGrano; uniform vec4 uPuerta; uniform vec3 uFondo; out vec4 o;
    float ruido(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    void main(){ vec2 a=vec2(uRes.x/uRes.y,1.), p=vU*a, des=vec2(0.); float borde=0.;
      for(int i=0;i<2;i++){ if(uOnda[i].w>0.){ vec2 d=p-uOnda[i].xy*a; float r=length(d), w=.035+uOnda[i].z*.07, g=(r-uOnda[i].z)/w; float b=exp(-g*g); des-=d/max(r,1e-3)*b*uOnda[i].w*(g>0.?1.:.6); borde+=b*uOnda[i].w; } }
      vec2 cen=(vU-.5); vec2 ab=cen*dot(cen,cen)*.006+des*.35/a; vec2 u=vU+des/a;
      vec3 c=vec3(texture(uTex,u+ab).r,texture(uTex,u).g,texture(uTex,u-ab).b); vec3 g=vec3(texture(uBrillo,u+ab*2.).r,texture(uBrillo,u).g,texture(uBrillo,u-ab*2.).b);
      vec2 n=(vU-uNiebla.xy)*a; float h=exp(-dot(n,n)/(uNiebla.w*uNiebla.w)); float hy=vU.y-uHor.x; float hz=exp(-abs(hy)*(hy>0.?9.:26.))*exp(-n.x*n.x*1.5)*uHor.y;
      vec3 f=uFondo+vec3(.030,.012,.085)*h*uNiebla.z+vec3(.013,.005,.042)*hz;
      c+=f+g*uGlow+vec3(.60,.38,1.)*uFlash*(.03+h*h*1.5)+vec3(.5,.3,1.)*borde*.55;
      c*=1.-smoothstep(.35,1.05,length(cen*vec2(1.,.9)))*.55;
      c=1.-exp(-c); c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
      float gr=ruido(gl_FragCoord.xy+fract(uT*7.13)*971.)-.5; c+=gr*(uGrano+.9/255.);
      float al=1.;
      if(uPuerta.w>0.){ vec2 q=vU*uRes, o0=uPuerta.xy*uRes; float celda=uPuerta.z; vec2 ce=(floor(q/celda)+.5)*celda; float banda=celda*9.; float k=clamp((uPuerta.w-length(ce-o0))/banda,0.,1.); float ro=k*k*(3.-2.*k)*celda*.76; float ds=length(q-ce)-ro;
        al=k>0.?smoothstep(-.8,.8,ds):1.; float filo=k>0.?exp(-abs(ds)/(celda*.10))*(1.-k)*smoothstep(0.,.12,k):0.; float antes=exp(-max(length(q-o0)-uPuerta.w,0.)/(banda*.8))*.10;
        c=(c+vec3(.62,.36,1.)*antes)*al+vec3(.80,.62,1.)*filo*.85; }
      o=vec4(clamp(c,0.,1.),al); }`;

  // ---------- escena ----------
  function crear(lienzo, { letras, captura = false }) {
    const gl = lienzo.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !captura, preserveDrawingBuffer: captura });
    if (!gl) return null;
    const hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    if (!hdr || !gl.getParameter(gl.MAX_DRAW_BUFFERS)) return null;   // sin color de 16 bits no hay resplandor: mejor la versión sencilla

    const prog = (v, f) => {
      const p = gl.createProgram();
      for (const [tipo, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); p['s' + tipo] = s; }
      gl.linkProgram(p); return p;
    };
    const P = { tubo: prog(V_TUBO, F_TUBO), suelo: prog(V_SUELO, F_SUELO), chispa: prog(V_CHISPA, F_CHISPA), estela: prog(V_ESTELA, F_ESTELA), luz: prog(V_LUZ, F_LUZ), letra: prog(V_LETRA, F_LETRA), baja: prog(V_PANT, F_BAJA), sube: prog(V_PANT, F_SUBE), final: prog(V_PANT, F_FINAL) };
    const U = {};
    for (const [k, p] of Object.entries(P)) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`intro ${k}: ${gl.getProgramInfoLog(p) || ''} ${gl.getShaderInfoLog(p['s' + gl.VERTEX_SHADER]) || ''} ${gl.getShaderInfoLog(p['s' + gl.FRAGMENT_SHADER]) || ''}`);
      U[k] = new Proxy({}, { get: (c, n) => (n in c ? c[n] : (c[n] = gl.getUniformLocation(p, n))) });
    }

    // mallas
    const vao = (atr, indices) => {
      const v = gl.createVertexArray(); gl.bindVertexArray(v);
      for (const [loc, datos, tam, paso = 0, des = 0, div = 0, uso] of atr) {
        let b = datos; if (datos instanceof Float32Array) { b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, datos, uso || gl.STATIC_DRAW); } else gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, tam, gl.FLOAT, false, paso, des); if (div) gl.vertexAttribDivisor(loc, div);
      }
      if (indices) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW); }
      gl.bindVertexArray(null); return v;
    };
    const capsula = (() => {
      const G = 40, C = 10, h = [], n = [], ix = [];
      for (let j = 0; j <= 2 * C + 1; j++) { const fin = j > C, a = fin ? (j - C - 1) / C * Math.PI / 2 : (j / C - 1) * Math.PI / 2; for (let i = 0; i <= G; i++) { const b = i / G * 2 * Math.PI; h.push(fin ? 1 : 0); n.push(Math.sin(a), Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b)); } }
      for (let j = 0; j < 2 * C + 1; j++) for (let i = 0; i < G; i++) { const a = j * (G + 1) + i, b = a + G + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
      return { v: vao([[0, new Float32Array(h), 1], [1, new Float32Array(n), 3]], new Uint16Array(ix)), n: ix.length };
    })();
    const suelo = (() => { const p = []; for (let z = 452; z > -440; z -= 6.2) for (let x = -300; x < 570; x += 5.4) p.push(x + (Math.round(z / 6.2) & 1 ? 2.7 : 0), z); return { v: vao([[0, new Float32Array(p), 2]]), n: p.length / 2 }; })();
    const cuadro = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]); const plano = vao([[0, cuadro, 2]]);
    const datosCh = chispas(), bufCh = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufCh); gl.bufferData(gl.ARRAY_BUFFER, datosCh, gl.STATIC_DRAW);
    const vCh = vao([[0, cuadro, 2], [1, bufCh, 4, 40, 0, 1], [2, bufCh, 4, 40, 16, 1], [3, bufCh, 2, 40, 32, 1]]); const nCh = datosCh.length / 10;
    const NE = 56, estela = new Float32Array(NE * 2 * 8), bufE = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufE); gl.bufferData(gl.ARRAY_BUFFER, estela, gl.DYNAMIC_DRAW);
    const vE = vao([[0, bufE, 3, 32, 0], [1, bufE, 3, 32, 12], [2, bufE, 2, 32, 24]]); const vacio = gl.createVertexArray();

    // hoja con las letras (cada una en su celda, con aire alrededor para poder desenfocarla)
    const AIRE = 15, Y1 = 10.89 - AIRE, Y2 = 42.65 + AIRE; let ancho = 0;
    const celdas = letras.map((l, i) => { const c = { x0: l.b[0] - AIRE, x1: l.b[2] + AIRE, u: ancho, i }; ancho += c.x1 - c.x0; return c; });
    const texL = (() => {
      const k = Math.min(4.6, gl.getParameter(gl.MAX_TEXTURE_SIZE) / ancho), w = Math.ceil(ancho * k), h = Math.ceil((Y2 - Y1) * k);
      const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
      const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff';
      celdas.forEach((q) => { x.setTransform(k, 0, 0, k, (q.u - q.x0) * k, -Y1 * k); x.fill(new Path2D(letras[q.i].d)); });
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
    })();

    // lienzos intermedios
    let en = null, F = null, escala = 1;
    function textura(w, h) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
    function monta() {
      const w = Math.max(2, Math.round(en.W * en.dpr * escala)), h = Math.max(2, Math.round(en.H * en.dpr * escala));
      if (F && F.w === w && F.h === h) return;
      if (F) { [F.res, ...F.niv].forEach((x) => { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); }); gl.deleteFramebuffer(F.ms); F.rb.forEach((r) => gl.deleteRenderbuffer(r)); }
      lienzo.width = w; lienzo.height = h; const rb = [gl.createRenderbuffer(), gl.createRenderbuffer()];
      const ms = gl.createFramebuffer(), mues = Math.min(4, ...[gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)[0] || 0]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb[0]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, mues, gl.RGBA16F, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb[0]);
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb[1]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, mues, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb[1]);
      const res = textura(w, h), niv = []; let a = w, b = h; for (let i = 0; i < 7; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); niv.push(textura(a, b)); if (Math.min(a, b) < 8) break; }
      F = { w, h, ms, rb, res, niv };
    }
    const toca = (n, t) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); };
    const lleno = (dest, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dest); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); };

    // qué se ve del símbolo en el instante t: [de, hasta, tramo entero, t0, t1, sube, tipo, radio, aplastado]
    function trazos(t) {
      const r = [], m = muelle(t), avance = (a, b, f) => f(lim((t - a) / (b - a)));
      if (t > T.impacto) { const h = avance(T.sube, T.salta, subeW), alto = mez(38, 19 + 1.5 * Math.max(0, m), h), est = t < T.salta ? 0 : Math.exp(-13 * (t - T.salta)) * Math.sin(34 * (t - T.salta)) * 2.2; r.push([[8, 38], [8, alto - est], [8, 38, 8, 19], T.sube, T.salta, 1, 0, 3 * frena((t - T.impacto) / .09, 2), [1, 1]]); }
      for (let i = 0; i < 4; i++) if (t > T.w[i]) { const h = avance(T.w[i], T.w[i + 1], i % 2 ? subeW : bajaW); r.push([W[i], [mez(W[i][0], W[i + 1][0], h), mez(W[i][1], W[i + 1][1], h)], [...W[i], ...W[i + 1]], T.w[i], T.w[i + 1], i % 2, 1, 3 * (i ? 1 : frena((t - T.w[0]) / .07, 2)), [1, 1]]); }
      if (t > T.aterriza - .012) { const p = pluma(Math.max(t, T.aterriza)), s = Math.exp(-9 * Math.max(0, t - T.aterriza)) * Math.cos(27 * (t - T.aterriza)) * .34; r.push([[p[0], p[1]], [p[0], p[1] + .001], [8, 9, 8, 9.001], T.aterriza, T.aterriza, 0, 2, 3.4, [1 + s, 1 - s]]); }
      return r;
    }

    function pinta(t, { logo = 1, salida = null, calma = 0, aliento = 0 } = {}) {
      monta();
      const asp = F.w / F.h, cam = camara(t, en), { m, ojo } = matriz(cam, asp), p = pluma(t), L = T.aterriza;
      const nace = suave((t - T.enciende) / .22), viva = t < L ? nace : Math.exp(-9 * (t - L));
      const fuerza = t < L ? nace * (1 + (t > T.impacto ? 2.2 * Math.exp(-7 * (t - T.impacto)) : 0)) : 5 * Math.exp(-4.2 * (t - L));
      const plano_ = suave((t - T.plano) / .46), ySuelo = SUELO + pista(t, [[0], [en.bajaSuelo, L + .02, 1.05, golpe]]);
      const barre = mez(-40, 330, suave((t - T.marca + .16) / .9)), px = 2 / (2 * FOV);   // px / distancia = tamaño de una unidad en la pantalla (de -1 a 1)

      gl.bindFramebuffer(gl.FRAMEBUFFER, F.ms); gl.viewport(0, 0, F.w, F.h); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE);
      const comun = (u) => { gl.uniformMatrix4fv(u.uM, false, m); gl.uniform1f(u.uT, t); gl.uniform3f(u.uLuz, p[0], p[1], p[2] + 5); gl.uniform1f(u.uLuzF, fuerza); gl.uniform3f(u.uOjo, ojo[0], ojo[1], ojo[2]); gl.uniform1f(u.uPx, px); gl.uniform1f(u.uAsp, asp); gl.uniform1f(u.uBarre, barre); gl.uniform1f(u.uY, ySuelo); };

      // reflejo en el suelo, suelo y símbolo
      const tubos = (espejo, f) => {
        const u = U.tubo; gl.useProgram(P.tubo); comun(u); gl.uniform1f(u.uZ, Math.max(.001, 1 - plano_)); gl.uniform1f(u.uPlano, plano_); gl.uniform1f(u.uTa, L); gl.uniform1f(u.uEspejo, espejo); gl.bindVertexArray(capsula.v);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
        const pasada = () => { for (const [a, b, tr, t0, t1, sube, tipo, r, ap] of lista) { gl.uniform4f(u.uAB, a[0], a[1], b[0], b[1]); gl.uniform4f(u.uTramo, ...tr); gl.uniform2f(u.uTt, t0, t1); gl.uniform1f(u.uSube, sube); gl.uniform1f(u.uTipo, tipo); gl.uniform1f(u.uR, r * f); gl.uniform2f(u.uAplasta, ap[0], ap[1]); gl.drawElements(gl.TRIANGLES, capsula.n, gl.UNSIGNED_SHORT, 0); } };
        const lista = trazos(t);
        if (espejo) { gl.colorMask(false, false, false, false); pasada(); gl.colorMask(true, true, true, true); }
        pasada();
        gl.disable(gl.DEPTH_TEST);
      };
      if (ySuelo < 58 && plano_ < .6) { tubos(ySuelo, 1); gl.clear(gl.DEPTH_BUFFER_BIT); }
      { const u = U.suelo; gl.useProgram(P.suelo); comun(u); gl.uniform1f(u.uPx, px * F.h / 2); gl.uniform1f(u.uBrillo, nace * mez(1, .62, suave((t - L - .3) / 1.2)) * (1 - .9 * calma)); gl.uniform4fv(u.uG, [8, 165, T.impacto, 11, 8, 360, L + .03, 17]); gl.bindVertexArray(suelo.v); gl.drawArrays(gl.POINTS, 0, suelo.n); }
      if (logo > 0) tubos(0, 1);

      // nombre
      if (t > T.nombre && logo > 0) {
        const u = U.letra; gl.useProgram(P.letra); comun(u); toca(0, texL); gl.uniform1i(u.uTex, 0); gl.uniform3f(u.uPal, en.px, en.py, en.ps); gl.bindVertexArray(plano);
        celdas.forEach((c, i) => {
          const d = t - T.nombre - i * .038; if (d <= 0) return; const e = frena(d / .62, 5), v = c.u / ancho, v2 = (c.u + c.x1 - c.x0) / ancho;
          const hueco = en.apilado ? (c.x0 + c.x1) / 2 - 163 : (c.x0 + c.x1) / 2 - 44;
          gl.uniform4f(u.uCaja, c.x0, Y1, c.x1, Y2); gl.uniform4f(u.uUV, v, 0, v2, 1);
          gl.uniform4f(u.uMov, -hueco * en.ps * (1 - e) * .36, -46 * (1 - e), -1.25 * (1 - frena(d / .7, 4)), lim(d / .14) * logo);
          gl.uniform1f(u.uLod, 3.9 * Math.pow(1 - lim(d / .44), 1.7)); gl.uniform1f(u.uCalor, .62 * Math.exp(-5.4 * d)); if (i < 6) gl.uniform3f(u.uCol, .879, .846, .956); else gl.uniform3f(u.uCol, .367, .147, 1);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        });
      }

      // luces que suman
      gl.blendFunc(gl.ONE, gl.ONE);
      if (viva > .01) {
        const dt = .0034; let q = p;
        for (let i = 0; i < NE; i++) { const s = pluma(Math.max(T.enciende, t - (i + 1) * dt)), k = i / (NE - 1); for (let l = 0; l < 2; l++) estela.set([...q, ...s, l ? 1 : -1, k], (i * 2 + l) * 8); q = s; }
        gl.bindBuffer(gl.ARRAY_BUFFER, bufE); gl.bufferSubData(gl.ARRAY_BUFFER, 0, estela); gl.useProgram(P.estela); comun(U.estela); gl.uniform1f(U.estela.uF, viva); gl.bindVertexArray(vE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, NE * 2);
      }
      { const u = U.luz; gl.useProgram(P.luz); comun(u); gl.bindVertexArray(plano);
        const luz = (x, y, z, w, h, c, modo) => { gl.uniform3f(u.uP, x, y, z); gl.uniform2f(u.uTam, w, h); gl.uniform3f(u.uC, ...c); gl.uniform1f(u.uModo, modo); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
        const dist = cam.alto / (2 * FOV);
        if (viva > .01) { const late = (1 + .25 * Math.sin(t * 46) * (1 - nace * .6) * (1 - lim((t - .22) / .13))) * (1 + .16 * Math.sin(aliento * 5.2) * Math.exp(-9 * Math.max(0, t - T.cae))), g = px / dist * 8.6 * mez(.55, 1, nace) * late; luz(p[0], p[1], p[2], g, g, [1.1 * 15 * viva, .88 * 15 * viva, 1.3 * 15 * viva], 0); }
        for (const [t0, x, y, f] of [[T.impacto, 8, 40, 1], [L, 8, 10, 1.25]]) { const d = t - t0; if (d > 0 && d < .6) { const a = f * Math.exp(-17 * d); luz(x, y, 2, (.5 + 1.5 * frena(d / .3)) * asp * .62, .032 * f * (1 - d), [1.3 * 7 * a, .75 * 7 * a, 2.2 * 7 * a], 1); } } }
      { gl.useProgram(P.chispa); comun(U.chispa); gl.bindVertexArray(vCh); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nCh); }

      // resplandor
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, F.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, F.res.f); gl.blitFramebuffer(0, 0, F.w, F.h, 0, 0, F.w, F.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.disable(gl.BLEND); gl.bindVertexArray(vacio); gl.useProgram(P.baja); gl.uniform1i(U.baja.uTex, 0); let a = F.res;
      F.niv.forEach((n, i) => { toca(0, a.t); gl.uniform2f(U.baja.uPaso, 1 / a.w, 1 / a.h); gl.uniform1f(U.baja.uUmbral, i ? 0 : 2.5); lleno(n.f, n.w, n.h); a = n; });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.sube); gl.uniform1i(U.sube.uTex, 0);
      for (let i = F.niv.length - 1; i > 0; i--) { const n = F.niv[i], d = F.niv[i - 1]; toca(0, n.t); gl.uniform2f(U.sube.uPaso, 1 / n.w, 1 / n.h); gl.uniform1f(U.sube.uF, .86); lleno(d.f, d.w, d.h); }

      // montaje
      gl.disable(gl.BLEND); gl.useProgram(P.final); const u = U.final; toca(0, F.res.t); toca(1, F.niv[0].t); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uBrillo, 1);
      gl.uniform2f(u.uRes, F.w, F.h); gl.uniform1f(u.uT, t); gl.uniform1f(u.uGlow, .115); gl.uniform1f(u.uGrano, .012); gl.uniform3f(u.uFondo, .0021, .0013, .0041);
      const on = []; for (const [t0, y, f, v] of [[T.impacto, 40, .02, 1.5], [L, 9, .042, 1.75]]) { const d = t - t0, q = proyecta(m, 8, y, 0); on.push(q[0], q[1], Math.max(0, d) * v * (1 - .18 * d), d > 0 && d < 1 ? f * Math.exp(-3.4 * d) * (1 - d) : 0); } gl.uniform4fv(u.uOnda, on);
      const foco = t < L ? p : [mez(8, en.cx, suave((t - L - .06) / .7)), mez(9, en.cy, suave((t - L - .06) / .7)), 0], qn = proyecta(m, foco[0], foco[1], 0);
      gl.uniform4f(u.uNiebla, qn[0], qn[1], Math.min(1.7, fuerza * .5) * (1 - suave((t - L) / .9)) + .34 * suave((t - L) / .9), mez(.34, .50, suave((t - L) / .9)) * Math.min(1, Math.sqrt(asp * 1.1)));
      const hor = proyecta(m, cam.x, ySuelo, -2600); gl.uniform2f(u.uHor, hor[1], nace * (.75 + (t > T.impacto ? 1.6 * Math.exp(-3 * (t - T.impacto)) : 0) + (t > L ? 2.4 * Math.exp(-2.2 * (t - L)) : 0)));
      gl.uniform1f(u.uFlash, (t > T.impacto ? .75 * Math.exp(-17 * (t - T.impacto)) : 0) + (t > L ? 1.15 * Math.exp(-14 * (t - L)) : 0));
      if (salida !== null) { const R = Math.hypot(Math.max(en.ox, en.W - en.ox), Math.max(en.oy, en.H - en.oy)) * en.dpr * escala, celda = en.celda * en.dpr * escala; gl.uniform4f(u.uPuerta, en.ox / en.W, 1 - en.oy / en.H, celda, Math.max(.001, salida * (R + celda * 10))); } else gl.uniform4f(u.uPuerta, 0, 0, 1, 0);
      lleno(null, F.w, F.h);
    }
    return { pinta, encuadra(e) { en = e; }, reduce() { if (escala > .5) { escala *= .78; return true; } return false; }, acaba() { gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
  }

  const abre = (u) => 1 - Math.pow(1 - lim(u), 2.3);   // la web se abre de golpe, como una onda, y frena

  /* Reproduce la escena en tiempo real. avisa('lista' | 'marca' | 'sale' | 'fin', datos) marca los momentos a la página. */
  function reproduce(escena, avisa) {
    let t = 0, antes = 0, aviso = 0, oculta = 0, sale = null, media = [], para = false, medidas = [];
    // la luz se enciende y, antes de caer, contiene la respiración mientras el navegador pinta la portada debajo: así ese trabajo no
    // quita fotogramas a nada que se mueva. Cae cuando la gráfica lleva unos fotogramas libre (o a los 1,8 s, pase lo que pase)
    let quieta = 0, pide = 0, seguidos = 0, libre = false;
    const paso = (ahora) => {
      if (para) return;
      const dt = antes ? ahora - antes : 0; antes = ahora; t += Math.min(dt, 42) / 1000;   // si un fotograma tarda, la escena espera en vez de dar un salto
      if (!libre && !sale && t >= T.cae) {
        if (!quieta) avisa('espera'); t = T.cae; quieta += Math.max(dt, 1) / 1000; seguidos = pide && dt < 27 ? seguidos + 1 : 0;
        if ((seguidos >= 5 && ahora - pide > 110) || quieta > 1.8) { libre = true; avisa('cae', { quieta }); }
      } else if (dt) { medidas.push(dt); media.push(dt); if (media.length >= 14) { const m = media.slice().sort((a, b) => a - b)[7]; media = []; if (m > 21 && sale === null) escena.reduce(); } }
      if (aviso === 0 && t >= T.marca) { aviso = 1; avisa('marca'); }
      if (aviso === 1 && t >= T.sale) { aviso = 2; avisa('sale'); }
      const s = sale === null ? null : (t - sale.t) / sale.dur;
      const logo = oculta ? 1 - lim((t - oculta) / .12) : 1;
      escena.pinta(t, { logo: sale && sale.ya ? logo * (1 - lim(s * 2.4)) : logo, salida: s === null || s <= sale.desde ? null : abre((s - sale.desde) / (1 - sale.desde)), calma: s === null ? 0 : lim(s * 2), aliento: quieta });
      if (s !== null && s >= 1) { para = true; avisa('fin', { ms: medidas }); return; }
      requestAnimationFrame(paso);
    };
    requestAnimationFrame((a) => { escena.pinta(0); avisa('lista'); antes = a; requestAnimationFrame(paso); });
    return { sigue() { pide = pide || performance.now(); }, oculta() { oculta = oculta || t; }, sal(dur, ya, desde = 0) { if (!sale) { sale = { t, dur, ya, desde }; aviso = 2; } }, para() { para = true; } };
  }

  self.IntroEscena = { T, crear, reproduce, abre };

  // ---------- dentro del worker ----------
  if (typeof document === 'undefined') {
    let escena = null, marcha = null;
    self.onmessage = ({ data: d }) => {
      try {
        if (d.lienzo) { escena = crear(d.lienzo, d); if (!escena) { self.postMessage({ que: 'nada' }); return; } escena.encuadra(d.encuadre); marcha = reproduce(escena, (que, datos) => self.postMessage({ que, ...datos })); }
        else if (d.encuadre) escena?.encuadra(d.encuadre);
        else if (d.que === 'sigue') marcha?.sigue();
        else if (d.que === 'oculta') marcha?.oculta();
        else if (d.que === 'sal') marcha?.sal(d.dur, d.ya, d.desde);
        else if (d.que === 'acaba') { marcha?.para(); escena?.acaba(); self.close(); }
      } catch (e) { self.postMessage({ que: 'nada', error: String(e && e.message || e) }); }
    };
  }
})();
