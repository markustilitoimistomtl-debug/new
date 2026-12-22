// Tausta: valokuva, sen takana ajelehtivat pilvet, sadelasi-varjostin (pisarat taittavat kuvaa) ja värirengas.
const City = (() => {
  // Levyn kannen rengas: tuhansia sateenkaarisia säikeitä. Sama funktio maalaa maaliportin.
  const GLSL = `
  float h1(float n){return fract(sin(n*91.345)*47453.5453);}
  float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  vec3 strands(vec2 p,float t){
    vec2 c=floor(p*vec2(3.,2.2)+vn(p*2.5)*1.6);
    float a=h2(c+3.)*6.283;vec2 d=vec2(cos(a),sin(a));
    float q=dot(p,d),w=dot(p,vec2(-d.y,d.x));
    float s=vn(vec2(q*34.,w*2.5+h2(c)*9.)),u=vn(p*1.3+t*.12);
    float k=h2(c+7.)*.45+s*.5+u*.6+t*.03;
    float z=fract(k*1.25)*5.;vec3 A=vec3(.10,.72,.92),B=vec3(.16,.34,.95),C=vec3(.62,.22,.88),D=vec3(.98,.25,.62),F=vec3(.22,.86,.66);
    vec3 col=z<1.?mix(A,B,z):z<2.?mix(B,C,z-1.):z<3.?mix(C,D,z-2.):z<4.?mix(D,F,smoothstep(.6,1.,z-3.)):mix(F,A,z-4.);
    return col*(.5+.9*s);}
  `;

  const frag = `
  precision highp float;
  uniform sampler2D city,sky,mask;uniform vec2 res;uniform float t,night,flash,prog,shift,glow;uniform vec3 lo,hi,win;
  varying vec2 v;${GLSL}
  float sq(vec2 d){d=abs(d);return max(d.x,d.y);} // pisarat ovat neliöitä
  // Valuvat pisarat: jokaisessa sarakkeessa yksi pisara, joka takertelee ja jättää vanan.
  vec3 run(vec2 uv,float n,float r,float sp){
    float c=floor(uv.x*n),h=h1(c+n*3.1),f=fract(t*sp*(.5+h)+h*7.);
    float y=1.15-1.45*(f-.97*sin(f*31.416)/31.416); // pysähtyy viidesti matkalla
    float cx=(c+.2+.6*h1(c+n))/n;
    vec2 d=vec2(uv.x-cx,uv.y-y);
    float rr=r*(.6+.6*h),m=smoothstep(rr,rr*.82,sq(d));
    vec2 o=-d*m*7.;
    float up=uv.y-y,tr=smoothstep(rr*.6,rr*.15,abs(d.x))*step(0.,up)*smoothstep(.42,.0,up);
    o.x-=d.x*tr*4.;
    return vec3(o,max(m,tr*.75));}
  vec3 beads(vec2 uv,float n){
    vec2 g=uv*n,i=floor(g);float h=h2(i),a=h2(i+9.);
    vec2 c=vec2(.25+.5*h,.25+.5*a),d=fract(g)-c;
    float life=smoothstep(0.,.25,fract(t*.045+h*5.))*step(.45,a),r=(.05+.11*h)*life+.0001;
    float m=smoothstep(r,r*.8,sq(d));return vec3(-d*m*.55*(12./n),m);}
  void main(){
    float asp=res.x/res.y;vec2 uv=vec2((v.x-.5)*asp,v.y);
    vec3 a,b,e=beads(uv+5.,15.),k=beads(uv+1.7,34.);
    a=run(vec2(uv.x+7.,uv.y),9.,.022,.026);b=run(vec2(uv.x+3.3,uv.y),17.,.012,.034);
    vec2 o=a.xy+b.xy+e.xy+k.xy;float wet=clamp(a.z+b.z+e.z+k.z,0.,1.);
    // Kuvaa lasketaan hieman, jotta taivasta (E) näkyy enemmän; HZ = maski- ja taivasalueen korkeus kuvassa.
    const float E=.10,HZ=180./941.;float ta=1672./941.;
    vec2 f=asp>ta?vec2(1.,ta/asp):vec2(asp/ta,1.);
    vec2 cu=vec2((v.x-.5)*f.x*.97+.5+shift*.01+(1.-f.x)*-.12,(1.-v.y)*f.y+(1.-f.y)*.12)+vec2(o.x,-o.y)*.5;
    float py=cu.y-E,bias=mix(.5,-.7,wet);
    float m=py<0.?1.:py>HZ-.003?0.:texture2D(mask,vec2(cu.x,1.-py/HZ)).r;
    float g=texture2D(city,vec2(cu.x,1.-max(py,0.)),bias).r;
    // Pilvet: taivas liukuu hitaasti vaakasuunnassa, ja päällä kulkee ohut nopeampi harso.
    float sy=clamp(cu.y/(HZ+E),0.,1.);
    float s1=texture2D(sky,vec2(cu.x*.92+t*.0052,1.-sy*.97-.01)).r;
    vec2 q=vec2(cu.x*4.2+t*.034,sy*7.);
    float ve=vn(q)*.5+vn(q*vec2(2.1,2.3)+4.)*.3+vn(q*vec2(4.3,4.9)+9.)*.2;
    s1+=(smoothstep(.35,.8,ve)-.35)*.2*smoothstep(1.,.55,sy);
    g=mix(g,s1,m);
    vec3 col=mix(lo,hi,smoothstep(0.,1.,g))*(g*1.12+.015);
    float lit=smoothstep(.52,.9,g)*(1.-m);
    col+=lit*win*(.22+night*.5);
    // Rengas syttyy vasemmalta oikealle hahmon edetessä.
    vec2 p=vec2(uv.x,v.y-.5)+o*.25;float s=min(asp,1.)*.435,r=length(p)/s,an=atan(p.y,p.x);
    float edge=.012*vn(vec2(an*40.,1.))+.018*vn(vec2(an*130.,4.));
    float band=smoothstep(.875-edge,.89-edge,r)*smoothstep(1.0+edge,.985+edge,r);
    vec3 st=strands(vec2(an*5.,r*5.5),t);
    float on=smoothstep(.03,-.03,(p.x/s*.5+.5)-prog*1.06+.03+.05*(vn(vec2(an*20.,t))-.5));
    vec3 dim=mix(col,vec3(dot(st,vec3(.33)))*.75+col*.25,.38);
    col=mix(col,mix(dim,st*(1.02+glow*.6),on),band*.94);
    float halo=exp(-abs(r-.94)*9.)*(1.-band);col+=halo*on*vec3(.12,.13,.24)*(.5+night+glow);
    col+=wet*.055+smoothstep(.0,.02,o.y)*wet*.22*(1.-night*.6);
    col+=flash*vec3(.5,.55,.7);
    col*=1.-.32*pow(length((v-.5)*vec2(1.05,1.)),2.4)*2.;
    gl_FragColor=vec4(col,1.);}
  `;

  function backdrop(renderer) {
    const tex = (src, mip) => { const x = new THREE.Texture(), i = new Image(); x.wrapS = THREE.MirroredRepeatWrapping; x.generateMipmaps = !!mip; x.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; i.onload = () => { x.image = i; x.needsUpdate = true; }; i.src = src; return x; };
    const u = { city: { value: tex(PHOTO.city, 1) }, sky: { value: tex(PHOTO.sky) }, mask: { value: tex(PHOTO.mask) }, res: { value: new THREE.Vector2(1, 1) }, t: { value: 0 }, night: { value: 0 }, flash: { value: 0 }, prog: { value: 0 }, shift: { value: 0 }, glow: { value: 0 }, lo: { value: new THREE.Color() }, hi: { value: new THREE.Color() }, win: { value: new THREE.Color() } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: frag }));
    m.frustumCulled = false; m.renderOrder = -10;
    return { mesh: m, u };
  }
  return { backdrop, GLSL };
})();
