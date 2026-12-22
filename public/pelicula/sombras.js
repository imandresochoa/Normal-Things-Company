// Todos los programas de la gráfica. Las fórmulas de la bruma, la ventisca, el cielo, los copos y el revelado son las de
// blender/montana/bruma.py y acabado.py; aquí solo cambia dónde se calculan.
export const NL = 48, NLUZ = 40, T0 = 2, T1 = 1400, G0 = 1.2, G1 = 900;
const CAB = `#version 300 es
precision highp float;precision highp int;precision highp sampler3D;precision highp sampler2D;`;
const COM = `${CAB}
uniform vec3 cC,cF,cR,cU;uniform vec2 cT;               // cámara: sitio, ejes, tangentes
uniform vec3 L;uniform float sol,amb;                    // sol
uniform vec4 G0_;uniform vec4 G1_;uniform float zPie;     // niebla mar nivel bancos | ventisca avance t racha
uniform vec3 corC[4],corR[4];uniform vec4 corD;uniform int nC;
uniform sampler3D N;
const float T0=${T0}.,LT=${Math.log(T1 / T0).toFixed(6)},NL=${NL}.,G0=${G0},LG=${Math.log(G1 / G0).toFixed(6)},NG=${NLUZ}.;
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
float tri(vec3 p){return texture(N,p+.5/128.).r;}
vec3 rayo(vec2 u){vec2 q=(u*2.-1.)*cT;return cF+cR*q.x+cU*q.y;}
float hg(float c,float g){return(1.-g*g)/(12.566*pow(1.+g*g-2.*g*c,1.5));}
float fase(float c){return .62*hg(c,.66)+.10*hg(c,.93)+.28*hg(c,-.12);}`;
const MASA = `
float masa(vec3 p){                                       // bruma grande: extinción por metro
  float av=G1_.y,t=G1_.z,zr=p.z-zPie,r=G0_.x*exp(-max(zr,0.)/70.);vec2 s=p.xy+vec2(-.866,.5)*av*.30;
  float n1=tri(vec3(s/190.,p.z/120.+t*.0016)),n2=tri(vec3(s.x/47.+.3*n1,s.y/47.,p.z/34.-t*.004));
  r+=G0_.y*ss(-1.,1.,(G0_.z+17.*(n1-.5)+9.*(n2-.5)-p.z)/5.5);
  vec2 q=p.xy+vec2(-.866,.5)*av*.62;
  float n3=tri(vec3(q.x/88.+.25*n2,q.y/88.,p.z/40.)),n4=tri(vec3(q.x/21.+.4*n3,q.y/21.,p.z/13.+t*.01));
  r+=G0_.w*ss(.50,.86,.62*n3+.38*n4)*exp(-max(zr-6.,0.)/14.);
  for(int i=0;i<nC;i++){vec3 a=(p-corC[i])/corR[i];float k=dot(a,a);if(k<4.)r+=corD[i]*exp(-k*1.2)*(.35+1.3*ss(.25,.75,n2))*ss(4.,2.8,k);}
  return r;}`;
const ALT = `
uniform sampler2D hF,hG,pF;uniform vec4 rF,rG;             // relieve fino y grueso: origen, 1/paso, 1/tamaño (el fino es cuadrado)
float altF(vec2 p){return texture(hF,((p-rF.xy)*rF.z+.5)*rF.w).r;}
float altG(vec2 p){return texture(hG,((p-rG.xy)*rG.z+.5)*vec2(rG.w,1./float(textureSize(hG,0).y))).r;}
bool dentro(vec2 p){vec2 q=(p-rF.xy)*rF.z*rF.w;return q.x>0.&&q.y>0.&&q.x<.997&&q.y<.997;}`;
const POLVO = `
float polvo(vec3 p,float d){                               // nieve que corre por el suelo y penachos de las crestas
  bool f=dentro(p.xy);float a=p.z-(f?altF(p.xy):altG(p.xy));if(a>5.)return 0.;float so=f?1.:ss(-1.2,-.1,a);a=max(a,0.);
  float pe=f?texture(pF,((p.xy-rF.xy)*rF.z+.5)*rF.w).r:0.,s=p.x*.866-p.y*.5,l=p.x*.5+p.y*.866,av=G1_.y,t=G1_.z;
  float g=tri(vec3((s-av*.80)/60.,l/75.,.37));g=G1_.w*(.25+1.5*ss(.35,.8,g));
  float w=tri(vec3((s-av*.45)/17.,l/11.,a/9.+t*.03))-.5;
  float f1=tri(vec3((s-av*.52)/23.,(l+2.2*w)/6.5,a/5.+t*.05)),f2=tri(vec3((s-av*.60)/7.5,(l+1.6*w)/2.3,a/1.9+t*.06));
  float k=ss(.42,.95,.55*f1+.45*f2+.10*pe),e=.085*(.6+.7*g);
  float v=exp(-a/e)+.16*exp(-a/(e*4.5))*f2;v+=pe*(1.1*exp(-a/(.32+.35*g))+.22*exp(-a/1.6)*ss(.4,.8,f2));
  return so*G1_.x*g*k*v*ss(2.2,5.,d);}`;
const LUZ = `
uniform sampler3D V;                                      // luz del sol que llega a cada punto del aire
float luzEn(vec2 u,float d){return texture(V,vec3(u,(log(max(d,G0)/G0)/LG*(NG-1.)+.5)/NG)).r;}`;
const AIRE = `
uniform sampler3D B;                                      // aire acumulado hasta cada distancia: luz que añade y cuánto deja pasar
vec2 aire(vec2 u,float d){float w=(log(max(d,T0)/T0)/LT*(NL-1.)+.5)/NL;return texture(B,vec3(u,w)).rg;}`;
const SALE = `
uniform sampler2D D;uniform vec2 dT;                      // ventisca a media resolución: luz, paso, distancia de la nieve de detrás
vec2 ventisca(vec2 u,float d){                            // solo cuentan los vecinos que están a la misma distancia
  vec2 q=u/dT-.5,i=floor(q),f=q-i;vec3 s=vec3(0.);
  for(int k=0;k<4;k++){vec2 o=vec2(k&1,k>>1);vec4 c=texture(D,(i+o+.5)*dT);float w=(o.x>.5?f.x:1.-f.x)*(o.y>.5?f.y:1.-f.y)+.002;
    float e=(min(c.b,160.)-min(d,160.))/(.06*min(d,160.)+.1);w*=exp(-e*e)+1e-4;s+=vec3(c.rg,1.)*w;}
  return s.rg/s.z;}`;
// lo que tapa el sol en directo, visto desde el sol: la silueta del carnero (ya difuminada) y ella
const TAPA = `
uniform sampler2D SO,SE;uniform vec3 sH,sV,oS,oE;uniform vec3 kS;uniform float tam;  // ejes, centros, y medio lado de cada mapa; kS.z: hay sombra del carnero
float tapaC(vec3 p){vec3 q=p-oS;vec2 u=vec2(dot(q,sH),dot(q,sV))/kS.x;return max(abs(u.x),abs(u.y))>.98?0.:kS.z*texture(SO,u*.5+.5).r*smoothstep(0.,-4.,dot(q,L));}
float tapaE(vec3 p){vec3 q=p-oE;vec2 u=vec2(dot(q,sH),dot(q,sV))/kS.y;float t=dot(-q,L);if(max(abs(u.x),abs(u.y))>.97||t<-1.)return 0.;
  // hasta dónde llega la penumbra: a esta altura del rayo, la distancia al trozo de ella que lo corta
  vec3 b=vec3(0.,0.,1.);float bl=L.z,s=clamp((dot(-q,L)*bl-dot(-q,b))/(1.-bl*bl),-.8,.8);float d=max(dot(b*s-q,L),0.);
  float px=2.*kS.y/float(textureSize(SE,0).x),r=max(d*tam*.5,px*.5),l=max(log2(r/px),0.),e=r/(2.*kS.y);vec2 c=u*.5+.5;
  float v=0.;for(int i=0;i<8;i++){float a=float(i)*.785+.3,R=(i&1)==0?.9:.45;v+=textureLod(SE,c+vec2(cos(a),sin(a))*R*e*1.,l-.6).r;}return v/8.*smoothstep(.02,.12,d+.06);}`;
const TRI = `${CAB}
out vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p*.5+.5;gl_Position=vec4(p,1.,1.);}`;
const VER = `
uniform mat4 VP;`;

// ------------------------------------------------------------------ aire
const salidas = (n, t) => Array.from({ length: n }, (_, i) => `layout(location=${i})out ${t} o${i};`).join('');
export const luz = [TRI, COM + MASA + ALT + `in vec2 u;uniform float capa;${salidas(4, 'float')}
float lz(vec3 p){float s=1.,e=.5;for(int i=0;i<21;i++){vec3 q=p+L*e;s=min(s,.5+(q.z-altG(q.xy))/(e*.05+.25));if(s<=0.)return 0.;e*=1.32;}
  float od=masa(p+L*2.5)*5.+masa(p+L*10.5)*11.+masa(p+L*29.)*26.+masa(p+L*71.)*58.;return min(s,1.)*(.75*exp(-od*.8)+.25*exp(-od*.2));}
void main(){vec3 d=normalize(rayo(u));float r[4];for(int k=0;k<4;k++)r[k]=lz(cC+d*G0*exp(LG*(capa+float(k))/(NG-1.)));o0=r[0];o1=r[1];o2=r[2];o3=r[3];}`];
// cada fotograma mira en otro punto de la celda y lo suma a lo que ya había, llevado al sitio donde está ahora la cámara
export const celdas = [TRI, COM + MASA + LUZ + `in vec2 u;uniform float capa,nuevo,toca;uniform vec3 az3,pC,pF,pR,pU;uniform vec2 pT,cel;uniform sampler3D A;${salidas(4, 'vec2')}
void main(){vec3 d0=normalize(rayo(u)),d=normalize(rayo(u+(az3.xy-.5)*cel*.5));float ph=fase(dot(d,L))+.035;vec2 r[4];
  for(int k=0;k<4;k++){float i=capa+float(k),b=T0*exp(LT*i/(NL-1.)),a=i<.5?0.:T0*exp(LT*(i-1.)/(NL-1.)),s=0.,tr=1.;
    float tc=i<.5?1.4:sqrt(a*b);vec3 q=cC+d0*tc-pC;float z=dot(q,pF);vec2 v=vec2(dot(q,pR),dot(q,pU))/max(z,.01)/pT*.5+.5;float w=nuevo*toca;if(z<=.01||v.x<0.||v.y<0.||v.x>1.||v.y>1.)w=1.;
    if(w>0.)    for(int j=0;j<2;j++){float h=(b-a)*.5,t=a+h*(float(j)+.5+(az3.z-.5)*.35);
      float o=masa(cC+d*t)*(.12+.88*ss(5.,26.,t))*(1.-.975*ss(75.,260.,t)),v=luzEn(u,t),e=exp(-o*h);
      s+=tr*(1.-e)*(sol*v*ph+amb*(.72+.28*v));tr*=e;}
    r[k]=vec2(s,tr);if(w<1.)r[k]=mix(texture(A,vec3(v,(log(max(length(q),T0*.7)/T0)/LT*(NL-1.)+1.)/NL)).rg,r[k],w);}
  o0=r[0];o1=r[1];o2=r[2];o3=r[3];}`];
export const suma = [TRI, `${CAB}in vec2 u;uniform int capa;uniform sampler3D A;${salidas(4, 'vec2')}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);float s=0.,t=1.;vec2 r[4];for(int k=0;k<capa+4;k++){vec2 c=texelFetch(A,ivec3(p,k),0).rg;s+=t*c.r;t*=c.g;if(k>=capa)r[k-capa]=vec2(s,t);}
  o0=r[0];o1=r[1];o2=r[2];o3=r[3];}`];
export const ruidoMotas = [TRI, `${CAB}in vec2 u;uniform float capa,lado;out vec4 o;
// el mismo ruido de Blender (Jenkins + Perlin), para que la bandada haga los mismos grumos
#define rot(x,k) (((x)<<(k))|((x)>>(32-(k))))
uint h3(uint x,uint y,uint z){uint a,b,c;a=b=c=0xdeadbeefu+(3u<<2)+13u;c+=z;b+=y;a+=x;c^=b;c-=rot(b,14);a^=c;a-=rot(c,11);b^=a;b-=rot(a,25);c^=b;c-=rot(b,16);a^=c;a-=rot(c,4);b^=a;b-=rot(a,14);c^=b;c-=rot(b,24);return c;}
float gr(uint h,vec3 p){h&=15u;float a=h<8u?p.x:p.y,b=h<4u?p.y:(h==12u||h==14u?p.x:p.z);return((h&1u)!=0u?-a:a)+((h&2u)!=0u?-b:b);}
float pe(vec3 p){vec3 i=floor(p),f=p-i,w=f*f*f*(f*(f*6.-15.)+10.);ivec3 q=ivec3(i);float r[8];
  for(int k=0;k<8;k++){ivec3 e=ivec3(k&1,(k>>1)&1,k>>2);uvec3 z=uvec3(q+e);r[k]=gr(h3(z.x,z.y,z.z),f-vec3(e));}
  return .982*mix(mix(mix(r[0],r[1],w.x),mix(r[2],r[3],w.x),w.y),mix(mix(r[4],r[5],w.x),mix(r[6],r[7],w.x),w.y),w.z);}
float fb(vec3 p){return .5*(pe(p)+.5*pe(p*2.))/1.5;}
uniform vec3 d1,d2;vec3 co(vec3 p){return vec3(fb(p),fb(p+d1),fb(p+d2));}
void main(){vec3 p=(vec3(gl_FragCoord.xy,capa+.5)/lado*2.-1.)*3.6;o=vec4((co(p*1.1)+.2*co(p*3.7))+.5,1.);}`];

// ------------------------------------------------------------------ nieve
const TERR = VER + `uniform vec4 lo,hi;uniform vec3 oC;layout(location=0)in vec4 a;
vec3 sitio(){vec4 q=mix(lo,hi,a);return oC+q.xyz*exp(q.w);}`;
export const fondoBajo = [COM + TERR + `out vec3 p;void main(){p=sitio();gl_Position=VP*vec4(p,1.);}`, COM + `in vec3 p;out float o;void main(){o=distance(p,cC);}`];
export const arrastre = [TRI, COM + ALT + POLVO + LUZ + AIRE + `in vec2 u;uniform sampler2D Z,AZ;out vec4 o;uniform float pasos;
void main(){float dt=texture(Z,u).r,tm=min(dt>0.?dt:1400.,160.);vec3 d=normalize(rayo(u));float ph=fase(dot(d,L))+.035;
  float j=texelFetch(AZ,ivec2(gl_FragCoord.xy)&63,0).r,lp=log(1750.)/pasos,ta=1.8,s=0.,tr=1.;float k0=ceil(log(1.8/.8)/lp);
  for(float k=k0;k<96.;k++){float tb=.8*exp(lp*(k+j));bool fin=tb>=tm;if(fin)tb=tm;float h=tb-ta,t=ta+.5*h;if(h>0.){float r=polvo(cC+d*t,t);
      if(r>1e-5){float v=luzEn(u,t),e=exp(-r*h);vec2 b=aire(u,t);s+=tr*(1.-e)*((sol*v*ph+amb*(.72+.28*v))*b.g+b.r);tr*=e;}}
    ta=tb;if(fin||tr<.004)break;}
  o=vec4(s,tr,dt>0.?dt:2000.,1.);}`];
export const alisa = [TRI, `${CAB}in vec2 u;uniform sampler2D D;uniform vec2 dT;uniform vec2 eje;out vec4 o;
void main(){vec4 c=texture(D,u);vec3 s=vec3(c.rg,1.);for(int i=-3;i<=3;i++){if(i==0)continue;vec4 q=texture(D,u+eje*dT*float(i));float e=(q.b-c.b)/(.035*c.b+.02),w=exp(-float(i*i)/5.-e*e);s+=vec3(q.rg,1.)*w;}o=vec4(s.rg/s.z,c.b,1.);}`];
const RES = `
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vr(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
uniform vec4 ella;uniform vec3 pie;uniform float res,fA;  // ella en pantalla: centro, alto y proporción
float resplandor(vec2 u){vec2 q=vec2((u.x-ella.x)*ella.w,ella.y-u.y)/ella.z;vec2 k=vec2(q.x*.94+q.y*.34,-q.x*.34+q.y*.94);
  float n=.55*vr(vec2(k.x*1.1-fA*.055+50.,k.y*3.2+fA*.004+50.))+.45*vr(vec2(k.x*2.6-fA*.10+90.,k.y*8.+90.));
  return res*exp(-k.x*k.x/3.61-k.y*k.y/.3844)*clamp(.35+1.5*n,0.,1.6);}`;
export const nieve = [COM + TERR + `out vec3 p;void main(){p=sitio();gl_Position=VP*vec4(p,1.);}`,
  COM + AIRE + SALE + RES + TAPA + `in vec3 p;
uniform sampler2D Ss,Sc,Ts,Tc,Sl,Tl;uniform vec4 pS,pT,cS,cT_;uniform vec2 qS,qT,mS,mT,nS,nT;  // luz del sol y del cielo en la clave de antes (S) y la de después (T): polar, máximos; parche sin huellas: caja y máximos
uniform float w;uniform vec3 hu[8];uniform int nH;uniform float ni;uniform vec2 px;out vec4 o;
float destello(vec3 q,vec3 d,float t){                    // cristales: una faceta al azar por celda, que se enciende en su ángulo
  float ce=.006*exp2(ceil(log2(max(.006,t*2.*cT.y/720.*.9)/.006)));ivec3 i=ivec3(floor(q/ce));int h=(i.x*73856093)^(i.y*19349663)^(i.z*83492791);h=(h^(h>>13))*1274126177;h^=h>>16;
  float a=float(h&1023)/1023.*6.283,th=.75*sqrt(float((h>>10)&1023)/1023.),g=float((h>>20)&1023)/1023.;vec3 m=normalize(L-d);return ss(.9985,.9998,dot(vec3(cos(a)*sin(th),sin(a)*sin(th),cos(th)),m))*(.3+g)*ss(45.,12.,t);}
vec2 luzN(sampler2D a,sampler2D b,sampler2D c,vec4 P,vec2 R,vec2 m,vec4 K,vec2 n,float nu){
  vec2 q=p.xy-P.xy,u=vec2((degrees(atan(q.x,q.y))-P.z)*P.w,log(length(q)*R.x)*R.y);vec2 v=vec2(texture(a,u).r,texture(b,u).r);v*=v*m;
  if(nu>0.&&K.z>0.){vec2 k=(p.xy-K.xy)*K.zw;if(min(k.x,k.y)>.01&&max(k.x,k.y)<.99){vec2 l=texture(c,k).rg;v=mix(v,l*l*n,nu);}}return v;}
void main(){vec2 u=gl_FragCoord.xy*px;vec3 e=p-cC;float d=length(e),nu=0.;for(int i=0;i<nH;i++)nu=max(nu,smoothstep(.36,.27,distance(p.xy,hu[i].xy))*hu[i].z);
  vec2 l=mix(luzN(Ss,Sc,Sl,pS,qS,mS,cS,nS,nu),luzN(Ts,Tc,Tl,pT,qT,mT,cT_,nT,nu),w);float r=l.x*(1.-tapaC(p))*(1.-tapaE(p))+l.y;
  r=r*ni+resplandor(u);float le=clamp((d-250.)/200.,0.,1.);r=mix(r,min(r,.45*amb),le);if(d<45.)r+=.5*min(r*2.6*min(1.,sol/1.5)*destello(p,e/d,d),3.*r+.15*amb);
  vec2 v=ventisca(u,d);vec2 f=aire(u,d);o=vec4((r*f.g+f.r)*v.g+v.r,0.,0.,1.);}`];
export const cielo = [TRI, COM + AIRE + SALE + `in vec2 u;uniform float hor,cen,aura,disco,nub;out vec4 o;
void main(){vec3 d=normalize(rayo(u));float c=max(0.,dot(d,L)),l=mix(hor,cen,ss(-.05,.6,d.z)),av=G1_.y,t=G1_.z;vec2 p=d.xy/(max(d.z,0.)+.16);
  float a=tri(vec3(p.x*.075+av*.00035,p.y*.15-av*.0002,.21+t*.0004)),b=tri(vec3(p.x*.21+.35*a+av*.0008,p.y*.52,.63+t*.0009)),e=tri(vec3(p.x*.62+.5*b,p.y*1.5,.17));
  float n=ss(.25,.85,.55*a+.3*b+.15*e),g=aura*(.5*pow(c,6.)+.8*pow(c,40.));
  l=l*(1.-nub*(n-.35)*1.35)+g*(1.-.75*nub*n);l+=disco*ss(.99955,.99982,c)*(1.-.7*nub*n)+.1*disco*pow(c,900.);
  vec2 v=ventisca(u,2000.),f=aire(u,1400.);o=vec4((l*f.g+f.r)*v.g+v.r,0.,0.,1.);}`];

// ------------------------------------------------------------------ bisonte
const HUESOS = VER + `uniform sampler2D H;uniform mat4 Ab;           // huesos de este instante y sitio del bisonte
mat4 hue(uint i){int k=int(i);vec4 a=texelFetch(H,ivec2(0,k),0),b=texelFetch(H,ivec2(1,k),0),c=texelFetch(H,ivec2(2,k),0);return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}`;
const BIS = `uniform float sil,viva;uniform vec4 pal;uniform float esB; // tono de la piel, del pelo, de la punta y del canto; escala;  «silueta» de luces.py: menos aire por delante de las bestias
vec2 vela(vec2 u,float d,float lum){vec2 f=aire(u,d),v=ventisca(u,d);return vec2((lum*f.g+f.r*(1.-sil))*v.g+v.r*(1.-sil),v.g*f.g);}
uniform vec4 hc;uniform float hv,fh;                       // un jirón claro entre la tercera cabeza del lobo y su pecho: sitio, tamaño y distancia
float hueco(vec2 q,float d){if(hv<=0.)return 0.;float s=(q.x-hc.x)/hc.z,t=(hc.y-q.y)/hc.z-.25;return hv*.042*exp(-s*s/.9025-t*t/.5625)*(.9+.25*sin(s*5.-fh*.05)*sin(t*7.+1.))*clamp((d-hc.w-.45)/.8,0.,1.);}`;
export const piel = [COM + HUESOS + `uniform vec3 lo,hi;layout(location=0)in vec3 a;layout(location=1)in uvec4 h;layout(location=2)in vec4 w;out vec3 p;
void main(){mat4 m=hue(h.x)*w.x+hue(h.y)*w.y+hue(h.z)*w.z+hue(h.w)*w.w;vec4 q=m*vec4(mix(lo,hi,a),1.);p=(Ab*vec4(q.xyz/q.w,1.)).xyz;gl_Position=VP*vec4(p,1.);}`,
  COM + AIRE + SALE + BIS + `in vec3 p;uniform vec2 px;uniform float ni;out vec4 o;void main(){vec2 u=gl_FragCoord.xy*px;float d=distance(p,cC);o=vec4(vela(u,d,pal.x*ni+hueco(gl_FragCoord.xy,d)).x,0.,0.,1.);}`];
export const pielBajo = [piel[0], COM + `in vec3 p;out float o;void main(){o=distance(p,cC);}`];
const PANT = `vec2 enP(vec4 c){return c.xy/c.w*.5+.5;}`;
export const pelo = [COM + HUESOS + AIRE + SALE + BIS + PANT + `uniform vec3 lo,hi;uniform vec4 es,vi;uniform vec2 vi2,pant;uniform float ni,grueso;uniform int hijos;  // vi: frecuencia del bucle y del ciclo, escala del dibujo, temblor; vi2: balanceo y empuje
layout(location=0)in vec3 a;layout(location=1)in vec4 d0;layout(location=2)in vec4 d1;layout(location=3)in vec4 d2;layout(location=4)in uvec4 h;layout(location=5)in vec4 n;layout(location=6)in vec2 vm;uniform vec3 aO;uniform float fA;out vec2 c;out float la;
uint pcg(inout uint s){s=s*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return(w>>22u)^w;}
float rz(inout uint s){return float(pcg(s))/4294967295.;}
float se(vec3 p,float w,float x,float y,float z,float d){return sin(fA*w-(dot(p.yzx,vec3(x,y,z))/vi.z+d));}
vec3 sopla(vec3 r,vec3 p,float s){                         // el viento de pelo.py: fijo en el mundo, dobla sin estirar y no se mete en la piel
  float v=vm.x*es.z*pow(s,1.15),me=vm.y*es.w*s*s,W=vi.x,Y=vi.y;if(s<=0.)return p;
  float ra=.22*se(p,W*2.,.9,.5,-1.1,0.)+.20*se(p,W*5.,1.7,-.8,-2.,1.3)+.13*se(p,W*9.,3.1,1.5,-3.6,.4),fa=v*3.2;
  vec3 w=aO*(ra+1.)+normalize(cross(aO,vec3(0.,0.,1.)))*.2*se(p,W*vi.w,7.,4.,-6.,fa)+vec3(0.,0.,.22*se(p,W*(vi.w+5.),-5.,9.,8.,1.7+fa)+.12);w-=n.xyz*min(dot(w,n.xyz),0.)*.97;
  vec3 d=p-r;float l=length(d)+1e-6;d=normalize(d/l+w*v*1.5)*l;
  float vx=se(p,Y,2.1,1.3,0.,0.)+.35*se(p,Y*2.,5.,-3.,2.,1.),vy=se(p,Y*2.,1.7,2.2,1.,.8)+.4*se(p,Y,-4.,3.,3.,2.),r2=.6*se(p,W*2.,1.1,.4,.8,0.)+.4*se(p,W*6.,6.,4.,5.,0.);
  return r+d+vec3(vx*vi2.x+(r2+.6)*vi2.y,vy*vi2.x,0.)*me*3.;}
void main(){int k=gl_VertexID>>1;float lado=float(gl_VertexID&1)*2.-1.,e=float(h.w)/255.;e=e*e*es.x;vec3 r=mix(lo,hi,a);
  // cada pelo guardado son varios: los hijos nacen al lado y se abren hacia la punta
  uint sm=uint(gl_InstanceID)*2654435761u+9u;vec3 az=vec3(rz(sm),rz(sm),rz(sm))*2.-1.;bool hijo=gl_InstanceID%hijos!=0;float esc=hijo?.75+.4*rz(sm):1.;if(hijo)r+=(az-n.xyz*dot(az,n.xyz))*.011;e*=esc;
  vec3 q[5];q[0]=vec3(0.);q[1]=d0.xyz*e;q[2]=vec3(d0.w,d1.xy)*e;q[3]=vec3(d1.zw,d2.x)*e;q[4]=d2.yzw*e;
  float w=float(h.z)/255.;mat4 m=hue(h.x)*w+hue(h.y)*(1.-w);if(hijo)for(int j=1;j<5;j++)q[j]+=az.yzx*e*.13*float(j)/4.;int ka=max(k-1,0),kb=min(k+1,4);float s=float(k)/4.;
  vec3 ro=(m*vec4(r,1.)).xyz,pa=sopla(ro,(m*vec4(r+q[ka],1.)).xyz,float(ka)/4.),pb=sopla(ro,(m*vec4(r+q[kb],1.)).xyz,float(kb)/4.),p0=k==0?pa:k==4?pb:sopla(ro,(m*vec4(r+q[k],1.)).xyz,s);
  vec3 p=(Ab*vec4(p0,1.)).xyz,t=mat3(Ab)*(pb-pa);m=Ab*m;
  vec4 A=VP*vec4(p,1.),T=VP*vec4(p+t*.05,1.);vec2 dir=(T.xy/T.w-A.xy/A.w)*pant;dir=length(dir)>1e-6?normalize(dir):vec2(0.,1.);
  float an=n.w*es.y*esB*grueso*(k==0?.8:k==4?.3:k==3?.75:1.)*pant.y/(cT.y*A.w),mi=max(an,1.);la=min(1.,an/mi)*(k==4?.25:1.)*(1.-(.5+.35*ss(1.2,4.,grueso))*s);      // con pocos pelos y gordos, la punta se deshace en vez de pinchar
  A.xy+=vec2(-dir.y,dir.x)*lado*mi/pant*A.w;gl_Position=A;
  vec3 nn=normalize(mat3(m)*n.xyz);float co=max(0.,dot(nn,L)+.12),D_=distance(p,cC),lum=(pal.y+pal.z*s*s*amb+sol*pal.w*co*co*(.3+s))*ni;vec2 eq=enP(VP*vec4(p,1.));c=vela(eq,D_,lum+hueco(eq*pant,D_));c.y=D_;}`,
  `${CAB}in vec2 c;in float la;out vec4 o;void main(){o=vec4(c.x,0.,0.,la);}`];
export const peloBajo = [pelo[0], `${CAB}in vec2 c;in float la;out float o;void main(){if(la<.35)discard;o=c.y;}`];
export const motas = [COM + HUESOS + AIRE + SALE + BIS + PANT + `uniform vec3 lo,hi;uniform vec2 pant;uniform float ni,fm,cobre;uniform sampler3D RM;uniform vec3 vl;uniform int ciclo;
layout(location=0)in vec3 a;layout(location=1)in uvec4 h;out vec2 c;flat out float la;
uint pcg(inout uint s){s=s*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return(w>>22u)^w;}
float rz(inout uint s){return float(pcg(s))/4294967295.;}
vec2 gau(inout uint s){float r=sqrt(-2.*log(max(rz(s),1e-6))),t=6.2832*rz(s);return r*vec2(cos(t),sin(t));}
void main(){uint s=uint(gl_InstanceID*3+gl_VertexID)*2654435761u+17u;float w=float(h.z)/255.;vec4 q=(hue(h.x)*w+hue(h.y)*(1.-w))*vec4(mix(lo,hi,a),1.);vec3 p=q.xyz/q.w;
  vec2 g1=gau(s),g2=gau(s);vec3 az=vec3(g1,g2.x);float r=.0009*pow(4.889,pow(rz(s),2.));if(rz(s)<.004)r=.0044*(1.+.9*rz(s));float lar=1.+rz(s);
  float e=fract(fm/168.+float(h.w)/255.+(gl_VertexID==0?0.:g2.y*.11)),x=pow(e,1.25)*2.4;
  vec3 la_=cross(vl,vec3(0.,0.,1.));float rv=sin(x*6.+az.y*3.)*.035,l=az.x*x*.18+rv,su=x*(az.z*.09+.05)+rv;
  vec3 nu=texture(RM,(p+vl*x*.18+az*.05)/7.2+.5).rgb-.5;
  p+=vl*x+la_*l+vec3(0.,0.,1.)*su+nu*pow(x,.8)*1.7;
  r*=min(e*10.,1.)*min((1.-e)*3.,1.);vec3 P=(Ab*vec4(p,1.)).xyz;vec4 A=VP*vec4(P,1.);
  float R=r*esB*pant.y/(cT.y*A.w)*.5*cobre*.79*sqrt(1.+.5*lar),D_=2.*R,m=max(D_,1.35);la=min(1.,D_*D_/(m*m));gl_PointSize=m+.6;gl_Position=r>0.?A:vec4(2.,2.,2.,1.);
  c=vela(enP(A),distance(P,cC),.0055*ni);}`,
  `${CAB}in vec2 c;flat in float la;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;o=vec4(c.x,0.,0.,la*smoothstep(1.05,.62,r));}`];
export const ojo = [`${CAB}uniform vec4 s;uniform vec2 pant;out vec2 q;void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;gl_Position=vec4(s.xy+q*s.z*26./pant,0.,1.);}`,
  `${CAB}in vec2 q;uniform vec2 f;out vec4 o;void main(){float d=dot(q,q)*169.;float m=1.445*exp(-d*.5)+.066*exp(-d/23.12);o=vec4(m*.407*f.x*f.y,m*.63*f.x*sqrt(f.y),0.,0.);}`];

// ------------------------------------------------------------------ ella
// el viento en vivo corre con el reloj de verdad (vt), no con la película: con el scroll parado crece (vq) y al retomarlo se recoge sin saltos
const ELLA = `uniform vec3 pie;uniform float tv,viva,vt,vq;
float racha(float t){float a=.5+.5*sin(t*1.25+1.7*sin(t*.47)),b=.5+.5*sin(t*.61+2.+sin(t*.29));return a*a*(.45+.55*b)+.25*b;}
vec3 ondea(vec3 p){float s=dot(p.xy,vec2(.866,-.5)),h=smoothstep(1.15,.2,p.z),g=racha(vt-s*.35),e=(.12+1.9*clamp(s+.02,0.,.55))*h*viva*(.25+.75*vq),o=sin(s*8.5-vt*7.4+p.z*3.)*.6+sin(s*15.-vt*11.7-p.z*5.+1.)*.25;
  return p+vec3(.866,-.5,0.)*e*(g-.45)*.13+vec3(.5,.866,0.)*e*o*(.03+.07*g)+vec3(0.,0.,1.)*e*(g*.10+o*.025-.035);}
vec3 gira(vec3 d,float a,float b){float c=cos(a),s=sin(a),w=dot(d.xy,vec2(.866,-.5)),l=dot(d.xy,vec2(.5,.866));vec2 q=vec2(w*c-d.z*s,w*s+d.z*c);w=q.x;c=cos(b);s=sin(b);vec2 r=vec2(w*c-l*s,w*s+l*c);return vec3(vec2(.866,-.5)*r.x+vec2(.5,.866)*r.y,q.y);}
vec3 mece(vec3 p,float k){float o=sin(tv*2.6-p.x*3.-p.z*2.2)+.45*sin(tv*5.3-p.x*7.+p.z*5.+1.);return p+vec3(.866,-.5,.10)*(o+.35)*viva*k;}`;
const FELLA = AIRE + ALT + POLVO + LUZ + TAPA + `
vec2 tapa(vec2 u,vec3 p,float lum){vec3 e=p-cC;float d=length(e);e/=d;float s=0.,t=1.,v=luzEn(u,d),J=sol*v*(fase(dot(e,L))+.035)+amb*(.72+.28*v);
  for(int i=0;i<6;i++){float a=.05*(exp2(float(i)*.8)-1.),h=.05*(exp2(float(i+1)*.8)-1.)-a,x=d-a-h*.5,o=exp(-polvo(cC+e*x,x)*h);s=s*o+(1.-o)*J;t*=o;}
  vec2 f=aire(u,d);return vec2((lum*t+s)*f.g+f.r,1.);}`;
export const cuerpo = [COM + VER + ELLA + `layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=2)in float t;out vec3 p,m;out float he;void main(){he=t<254.5?exp(-t*.5/254./.055):0.;float k=t<254.5?smoothstep(1.05,.15,a.z)*.028:0.;p=pie+(t<254.5?ondea(mece(a,k)):a);m=n;gl_Position=VP*vec4(p,1.);}`,
  COM + FELLA + `in vec3 p,m;in float he;uniform vec2 px;uniform float ni;out vec4 o;void main(){vec3 n=normalize(m),v=normalize(cC-p);if(dot(n,v)<0.)n=-n;float ca=pow(1.-max(dot(n,v),0.),4.),co=max(dot(n,L)+.25,0.),so_=sol*(1.-tapaC(p));
  float r=(.0030+.012*amb*(.5+.5*n.z)+so_*.012*co*co+so_*.004*ca*max(dot(-v,L),0.))*ni+.0035+.034*he;o=vec4(tapa(gl_FragCoord.xy*px,p,r).x,-1.,0.,1.);}`];
export const melena = [COM + VER + ELLA + `uniform sampler2D Q;uniform vec2 pant;uniform float grueso,fija;uniform int porGuia;uniform highp usampler2D J;out vec3 p;out float la;out float s_;out float br;
uint pcg(inout uint s){s=s*747796405u+2891336453u;uint w=((s>>((s>>28u)+4u))^s)*277803737u;return(w>>22u)^w;}
float rz(inout uint s){return float(pcg(s))/4294967295.;}
vec3 cu(int g,float x){int i=int(min(floor(x),7.));float f=x-float(i);vec3 a=texelFetch(Q,ivec2(max(i-1,0),g),0).xyz,b=texelFetch(Q,ivec2(i,g),0).xyz,c=texelFetch(Q,ivec2(i+1,g),0).xyz,d=texelFetch(Q,ivec2(min(i+2,8),g),0).xyz;
  return b+.5*f*(c-a+f*(2.*a-5.*b+4.*c-d+f*(3.*(b-c)+d-a)));}
vec3 hebra(int g,uvec2 j,float x,vec4 z,vec4 y){if(fija<.5){float at=step(1.,texelFetch(Q,ivec2(0,g),0).w);          // en vivo: la hebra no sale de su mechón, y se cierra hacia la punta
    float u=x/8.;vec3 q=cu(g,x);q+=(cu(int(j.x),x)-q)*z.x+(cu(int(j.y),x)-q)*z.y*.6;vec3 e=y.xyz*2.-1.;float r5=pow(z.z,6.);
    return q+e*(mix(.0065*(1.-.72*u),.0036,at)+mix(.030*u*u,0.,at)*r5)+at*(e+vec3(.35,-.2,.15)*(.6+.8*racha(tv-u*.2))+.35*vec3(sin(tv*3.1+z.w*40.+u*5.),0.,sin(tv*4.3+z.z*50.)))*.040*smoothstep(.84,1.,z.z)*smoothstep(.05,.5,u)*(1.-smoothstep(.75,.95,u))+vec3(sin(u*7.+z.z*40.),sin(u*8.+y.x*40.+1.),sin(u*6.+y.y*40.+2.))*.0042*u;}
float u=x/8.,k=1.-.86*u;vec3 q=cu(g,x);q+=(cu(int(j.x),x)-q)*z.x*k+(cu(int(j.y),x)-q)*z.y*k;
  float r5=pow(z.z,5.);q+=(y.xyz*2.-1.)*.0062*(1.-.55*u);vec3 w=vec3(sin(u*9.+z.z*40.),sin(u*11.+y.x*40.+1.),sin(u*8.+y.y*40.+2.));
  q+=w*.42*(.011+.045*r5)*pow(u,.8);float o=sin(6.283*(u*1.3+y.z)-tv*2.4),o2=sin(6.283*(u*2.4+z.w)-tv*4.6);q+=vec3(y.x-.5,y.y-.5,y.z-.5)*2.*(o*.05*pow(u,1.2)+o2*.02*u*u);
  // con las guías guardadas: la melena entera sube y cae con cada racha, y la onda viaja de la raíz a la punta; se gira en torno a la raíz para no estirarla
  q=mece(q,.05*u*u);vec3 ra=texelFetch(Q,ivec2(0,g),0).xyz;float me=dot(ra,vec3(23.,17.,31.))+z.w*.8,tt=vt-.42*u-.05*sin(me),gg=racha(tt),k_=viva*(.25+.75*vq)*pow(u,.55);
  float a_=(gg-.33)*.62+.13*sin(tt*4.3+me*.35)+.07*sin(tt*9.1+me)*u,b_=.13*sin(tt*2.1+me*.2)+.10*sin(tt*6.3+me*.7)*u;return ra+gira(q-ra,a_*k_,b_*k_);}
void main(){int g=gl_InstanceID/porGuia;uvec2 j=texelFetch(J,ivec2(0,g),0).xy;uint s=uint(gl_InstanceID)*2654435761u+5u;vec4 z=vec4(rz(s)*.62,rz(s)*.55,rz(s),rz(s)),y=vec4(rz(s),rz(s),rz(s),rz(s));
  int k=gl_VertexID>>1;float lado=float(gl_VertexID&1)*2.-1.,x=float(k)/13.*8.*mix(.28+.72*y.w*sqrt(y.w),.97,step(1.,texelFetch(Q,ivec2(0,g),0).w)*step(fija,.5));p=pie+hebra(g,j,x,z,y);vec3 p2=pie+hebra(g,j,min(x+.15,8.),z,y);
  vec4 A=VP*vec4(p,1.),T=VP*vec4(p2,1.);vec2 d=(T.xy/T.w-A.xy/A.w)*pant;d=length(d)>1e-6?normalize(d):vec2(1.,0.);float u=x/8.;
  float v_=float(k)/13.,an=grueso*(1.-(fija<.5?.45:.93)*v_)*pant.y/(cT.y*A.w),mi=max(an,1.);la=min(1.,an/mi)*(1.-.55*v_)*smoothstep(.5,.8,p.z-pie.z)*(k==13?.0:1.);s_=u;if(fija<.5){float me=fract(texelFetch(Q,ivec2(0,g),0).w);la=min(1.,an/mi)*(1.-.30*v_)*smoothstep(.45,.7,p.z-pie.z)*(k==13?.0:1.);br=(.15+.85*me*me)*(.35+1.3*z.w*z.w);vec3 t=normalize(p2-p);br*=.35+.65*sqrt(max(0.,1.-t.z*t.z))+.5*smoothstep(.0,.35,u);}else br=0.;A.xy+=vec2(-d.y,d.x)*lado*mi/pant*A.w;
  if(fija<.5){float at=step(1.,texelFetch(Q,ivec2(0,g),0).w),ab=fija<.1?.085:mix(.06,.075*smoothstep(.35,.6,u)*(1.-smoothstep(.78,.92,u)),at);vec4 B=VP*vec4(p+normalize(cC-p)*ab,1.);A.z=B.z/B.w*A.w;}gl_Position=A;}`,          // lo suelto, por encima del abrigo aunque el tramo recto lo roce; lo recogido, solo la bolsa de la nuca
  COM + FELLA + `in vec3 p;in float la;in float s_;in float br;uniform vec2 px;uniform float ni;out vec4 o;void main(){float a=sol*(1.-tapaC(p)),r=(.0022+.010*amb+a*.0032*s_*max(dot(normalize(p-cC),L),0.))*ni+(.0200+.26*amb*ni+a*.0150*(.4+.6*ni))*br;o=vec4(tapa(gl_FragCoord.xy*px,p,r).x,-1.,0.,la);}`];
export const pielCuello = [COM + VER + ELLA + `uniform sampler2D E;uniform vec3 lo,hi;uniform vec2 pant;layout(location=0)in uint i;layout(location=1)in vec3 a;layout(location=2)in vec3 b;layout(location=3)in vec3 c;out vec3 p;out float la;
void main(){int k=gl_VertexID>>1;float l=float(gl_VertexID&1)*2.-1.;vec3 r=texelFetch(E,ivec2(int(i)&127,int(i)>>7),0).xyz,q0=mix(lo,hi,a),q1=mix(lo,hi,b),q2=mix(lo,hi,c);p=pie+r+(k==0?q0:k==1?q1:q2);vec3 t=k==2?q2-q1:q1-q0;
  vec4 A=VP*vec4(p,1.),T=VP*vec4(p+t*.2,1.);vec2 d=normalize((T.xy/T.w-A.xy/A.w)*pant+1e-5);float an=.0009*(k==2?.2:1.)*pant.y/(cT.y*A.w),mi=max(an,1.);la=min(1.,an/mi)*(k==2?.4:1.)*step(.6,min(r.z,p.z-pie.z));A.xy+=vec2(-d.y,d.x)*l*mi/pant*A.w;gl_Position=A;}`,
  COM + FELLA + `in vec3 p;in float la;uniform vec2 px;uniform float ni;out vec4 o;void main(){o=vec4(tapa(gl_FragCoord.xy*px,p,(.004+.012*amb)*ni).x,-1.,0.,la);}`];

// ------------------------------------------------------------------ mapas de sombra, vistos desde el sol
export const siluetaC = [`${CAB}uniform vec3 oS,sH,sV,kS,va;layout(location=0)in vec3 a;void main(){vec3 q=a+va-oS;gl_Position=vec4(dot(q,sH)/kS.x,dot(q,sV)/kS.x,0.,1.);}`, `${CAB}out vec4 o;void main(){o=vec4(1.);}`];
export const siluetaE = [cuerpo[0], `${CAB}in vec3 p,m;in float he;out vec4 o;void main(){o=vec4(1.);}`];
export const siluetaM = [melena[0], `${CAB}in vec3 p;in float la;in float s_;out vec4 o;void main(){o=vec4(1.,0.,0.,la*(p.x<-1e9?s_:1.));}`];
export const mancha = [TRI, `${CAB}in vec2 u;uniform sampler2D X;uniform vec2 d;uniform float sg;out vec4 o;void main(){float s=0.,n=0.;for(int i=-8;i<=8;i++){float w=exp(-.5*float(i*i)/(sg*sg));s+=texture(X,u+d*float(i)).r*w;n+=w;}o=vec4(s/n);}`];

// ------------------------------------------------------------------ copos
export const copos = [COM + `uniform vec2 pant;uniform vec3 av3,t3;uniform float cop;layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec2 c;out vec2 q;flat out vec4 g;flat out float va;
const vec3 cx=vec3(15.,15.,7.5);
vec3 en(float av,float t){float s=a.w;vec4 fa=b*6.283;vec3 p=(a.xyz*2.-1.)*cx+(.55+.35*s)*vec3(.866,-.5,0.)*av;p.z-=(.55+.7*s)*t;
  for(int k=0;k<3;k++){float A=k==0?.55:k==1?.20:.07,w=k==0?.9:k==1?2.6:6.1;p+=A*vec3(sin(w*t*(.7+.6*s)+fa[k]),sin(w*t*(.9-.5*s)+fa[k+1]),.7*cos(w*t*(.8+.4*s)+fa[(k+2)%4]));}return p;}
float fnp(float c){return .62*hg(c,.66)+.10*min(hg(c,.93),6.)+.28*hg(c,-.12);}
void main(){vec3 ce=cC+cF*11.,p=en(av3.x,t3.x),v=en(av3.z,t3.z)-en(av3.y,t3.y);p-=round((p-ce)/(2.*cx))*2.*cx;vec3 bo=1.-abs((p-ce)/cx);float bor=clamp(min(bo.x,min(bo.y,bo.z))*7.,0.,1.);
  vec3 d=p-cC,e=d+v;float z=dot(d,cF),z2=max(dot(e,cF),.05),f=pant.y*.5/cT.y,es=pant.y/720.;vec2 s=vec2(dot(d,cR),dot(d,cU))/max(z,.05)*f,w=vec2(dot(e,cR),dot(e,cU))/z2*f-s;
  float ta=c.x,gi=c.y,tam=.0011+.0016*ta+.0065*pow(ta,9.),r=max(tam/z*f,.55*es)+(z<11.?es*(5.+9.*gi)*abs(1./z-1./11.):0.);
  float J=sol*fnp(dot(normalize(d),L))+amb*.9,fl=3.14*pow(tam/z*f,2.)*26./(es*es)*1.+.10,si=sin(t3.x*(3.+8.*gi)+40.*ta);
  float l=length(w),ar=3.14*r*r+2.*r*l;va=min(fl*es*es,34.*es*es)*(.35+.65*si*si)*1.35*J*bor*clamp((z-.5)/1.2,0.,1.)/ar*cop;
  vec2 di=l>1e-3?w/l:vec2(1.,0.),n=vec2(-di.y,di.x),k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float R=1.45*r+.8;q=di*k.x*(l*.5+R)+n*k.y*R;g=vec4(w,R,l*l+1e-6);
  if(z<.5||bor<=0.)gl_Position=vec4(2.,2.,2.,1.);else{gl_Position=vec4((s+q)/pant*2.,0.,1.);float n_=.5,F_=6000.;gl_Position.z=((F_+n_)-2.*F_*n_/z)/(F_-n_);}}`,
  `${CAB}in vec2 q;flat in vec4 g;flat in float va;out vec4 o;void main(){float t=clamp(dot(q,g.xy)/g.w,-.5,.5),d=length(q-g.xy*t),k=clamp((g.z-d)/g.z,0.,1.);k=k*k*(3.-2.*k)*(1.-1.5*t*t);o=vec4(k*va,0.,0.,0.);}`];

// ------------------------------------------------------------------ revelado
export const baja = [TRI, `${CAB}in vec2 u;uniform sampler2D X;uniform float niv,ex;out vec4 o;void main(){vec2 c=textureLod(X,u,niv).rg;c.r=min(c.r*ex,6.);o=vec4(c.r,max(c.g,0.),max(c.r-1.1,0.),max(-c.g,0.));}`];
export const difumina = [TRI, `${CAB}in vec2 u;uniform sampler2D X;uniform vec2 d;uniform float sg;out vec4 o;void main(){vec4 s=vec4(0.);float n=0.;int R=int(ceil(sg*2.6));for(int i=-R;i<=R;i++){float w=exp(-.5*float(i*i)/(sg*sg));s+=texture(X,u+d*float(i))*w;n+=w;}o=s/n;}`];
export const revela = [TRI, COM + AIRE + SALE + `in vec2 u;uniform vec4 oz[6];uniform float dz[6];uniform int nO;uniform sampler2D X,b1,b2,b3,b4;uniform float ex,gr,fg,suave;uniform vec2 pant;out vec4 o;
float curva(float x){x=max(x,0.)*1.25;x*=pow(x/(x+.035),.55);return pow(clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.),1./2.2);}
vec3 rampa(float v){const float p[8]=float[8](0.,.06,.22,.47,.735,.885,.96,1.);const vec3 c[8]=vec3[8](vec3(7,6,5),vec3(11,10,9),vec3(51),vec3(119),vec3(190,184,173),vec3(230,225,215),vec3(246,244,238),vec3(252,250,244));
  for(int i=0;i<7;i++)if(v<=p[i+1])return mix(c[i],c[i+1],(v-p[i])/(p[i+1]-p[i]))/255.;return c[7]/255.;}
float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 x=texture(X,u).rg;float ma=smoothstep(.01,.25,texture(b1,u).a);
  if(ma>0.){float s=0.,n=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){float w=exp(-float(i*i+j*j)/3.);s+=textureLod(X,u+vec2(i,j)*(suave*pant.y/720.)/pant,0.).r*w;n+=w;}x.r=mix(x.r,s/n,ma);}
  vec3 a=texture(b1,u).rgb,b=texture(b2,u).rgb,c=texture(b3,u).rgb,d=texture(b4,u).rgb;
  float az=0.,al=0.;for(int i=0;i<nO;i++){vec2 q=gl_FragCoord.xy-oz[i].xy;float D2=dot(q,q),s1=oz[i].z*oz[i].z,s2=s1*11.56,e=pant.y/720.;if(D2>s2*30.+2000.*e*e)continue;vec2 c=oz[i].xy/pant;float Tt=aire(c,dz[i]).g*ventisca(c,dz[i]).g;
    #define ga(b) (.85*s1/(s1+b)*exp(-D2*.5/(s1+b))+.11*s2/(s2+b)*exp(-D2*.5/(s2+b)))
    az+=.63*oz[i].w*sqrt(Tt)*(ga(0.)+.5*ga(4.84*e*e)+.5*ga(81.*e*e));al+=.31*oz[i].w*Tt*ga(0.);}
  float l=(x.r+al)*ex;l=l*.84+.16*(.45*a.r+.33*b.r+.22*d.r)+.10*c.b;vec2 q=u*2.-1.;l*=1.-.26*pow(clamp(q.x*q.x*.55+q.y*q.y*.5,0.,1.),1.35);
  float v=curva(l);if(gr>0.){vec2 e=gl_FragCoord.xy*720./pant.y;float n=hh(floor(e*1.6)+fg*17.)+hh(floor(e*1.6)+fg*31.+91.)-1.;v+=gr*n*1.9*(.35+1.3*sqrt(clamp(v,0.,1.))*(1.-.72*clamp(v,0.,1.)));}
  vec3 im=rampa(clamp(v,0.,1.));float k=clamp(x.g,0.,3.),g=clamp(k+.5*a.g+.5*b.g,0.,1.);const vec3 na=vec3(1.,.4902,.1098);im=im*(1.-g)+na*g+clamp(k-1.,0.,1.)*.12*(1.-na);const vec3 zu=vec3(.302,.4863,1.);az=clamp(az,0.,1.);im=im*(1.-az)+zu*az;
  o=vec4(im+(hh(gl_FragCoord.xy+fg)-.5)/255.,1.);}`];
