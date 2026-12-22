// Tausta: valokuva, sen takana ajelehtivat pilvet ja sadelasi-varjostin (pisarat taittavat kuvaa).
const City = (() => {
  // Kohina-apufunktiot
  const GLSL = `
  float h1(float n){return fract(sin(n*91.345)*47453.5453);}
  float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  `;

  const frag = `
  precision highp float;
  uniform sampler2D city,sky,mask,reed;uniform vec2 res;uniform float t,night,flash,shift,scroll,chroma,hz,facade,skx,wetK,veil,aurora,river;uniform vec4 fit,rip[8];uniform vec3 pal[6],dim;uniform vec3 lo,hi,win;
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
  // Vaaleansininen taivas, jonka sävyt elävät pehmeinä revontuliverhoina.
  vec3 glow(float x,float y){
    vec3 c=mix(pal[0],pal[1],smoothstep(-.05,1.05,y+.07*sin(x*.8+t*.09)));
    for(int i=0;i<4;i++){float k=float(i);
      float w=vn(vec2(x*.75+k*7.3-t*.035,t*.07+k*3.)),yc=.02+k*.21+.13*sin(x*(.7+k*.17)+t*(.10+k*.025)+k*2.1)+.24*(w-.5)+.045*sin(x*(3.1+k*.6)+t*.21+k*4.)+.02*sin(x*7.3-t*.17+k),d=y-yc;
      float band=smoothstep(-.06,.04,d)*exp(-max(d,0.)*(2.9+k*.4));
      float fx=x+d*.12*sin(t*.07+k),ray=.12+1.25*smoothstep(.12,.9,vn(vec2(fx*5.5+k*9.+w*2.,t*.16+k)))*(.45+.95*vn(vec2(fx*19.+w*4.,t*.12+k*5.)));
      float pulse=.7+.3*sin(t*.23+k*1.9+x*.4);
      vec3 q=i==0?pal[2]:i==1?pal[3]:i==2?pal[4]:pal[5];
      c=mix(c,q,min(1.,band*ray*pulse*1.15));}
    return c+(h2(gl_FragCoord.xy)-.5)/160.;}
  // Joen vesi: leveitä sumeita väripilviä, jotka ajelehtivat koko ajan samaan tahtiin; ei raitoja eikä sykettä.
  float sn(vec2 p){return vn(p)*.62+vn(p*1.9+vec2(5.2,1.7))*.26+vn(p*3.7+vec2(2.1,8.4))*.12;}
  // Renkaat: jokaisesta loiskeesta leviää rauhallinen, pehmeä aaltorengas. Palauttaa (siirtymä, korkeus).
  vec3 rings(vec2 c){
    vec3 o=vec3(0.);
    for(int i=0;i<8;i++){float a=t-rip[i].z;if(rip[i].w<=0.||a<0.||a>6.5)continue;
      // Vesi nähdään vinosti, joten rengas on litteä. Virta vie sitä vasemmalle, venyttää sen pitkittäiseksi ja repii vähitellen vaakasuoriksi hunnuiksi.
      float k=a/6.5;vec2 d=(c-rip[i].xy+vec2(.020*a,0.))*vec2(1.7778/(1.+.8*k),2.5+.4*k);
      d+=k*vec2(.10,.065)*(vec2(vn(c*vec2(5.,13.)+vec2(t*.10,3.)),vn(c*vec2(4.,9.)+vec2(t*.08,17.)))-.5);
      float r=length(d),R=.015+.088*a,wd=.052+.017*a,x=(r-R)/wd,vl=mix(1.,smoothstep(.15,.85,vn(vec2(c.x*3.5+t*.09,c.y*24.))*.6+vn(vec2(c.x*8.+t*.13,c.y*41.))*.4)*1.5,.75*smoothstep(.2,.85,k));
      float h=cos(x*1.9)*exp(-x*x*.65)*smoothstep(0.,.7,a)*pow(1.-k,1.2)*vl*rip[i].w;
      o+=vec3(d/max(r,.001)*h,h);}
    return o;}
  vec3 water(vec2 p){
    vec2 q=p+.55*vec2(sn(p*.8+vec2(t*.021,3.)),sn(p*.8+vec2(7.,-t*.018)));
    float a=sn(q*vec2(1.1,1.3)+vec2(t*.030,0.)),b=sn(q*vec2(.9,1.2)+vec2(t*.024,11.)),c=sn(q*vec2(1.3,1.6)+vec2(t*.018,23.));
    vec3 w=mix(pal[2],pal[1],smoothstep(.22,.74,a));w=mix(w,pal[4],.6*smoothstep(.3,.78,b));w=mix(w,pal[3],.42*smoothstep(.4,.85,c));
    return w*.92+(h2(gl_FragCoord.xy)-.5)/128.;}
  void main(){
    float asp=res.x/res.y;if(aurora>.5){gl_FragColor=vec4(glow((v.x-.5)*asp+scroll*2.2,v.y)+flash*.25,1.);return;}
    if(river>.5){ // ranta ja metsä sellaisinaan; joen kohdalla kuvasta jää 20 % ja alla virtaa elävä vesi
      vec2 c=vec2((v.x-.5)*fit.x+.5+fit.z,.5-((v.y-.5)*fit.y-fit.w));vec2 p=vec2(c.x,1.-c.y);
      vec3 g=texture2D(city,p).rgb;vec3 mk=texture2D(mask,p).rgb;float m=mk.r,d=clamp((1.-c.y)/(1.-hz),0.,1.);
      vec3 rg=m>.01?rings(c):vec3(0.);vec3 w=water(vec2(c.x*3.2,c.y*3.6)+rg.xy*.34);w=mix(w,pal[3],clamp(rg.z,0.,1.)*.34)*(1.+.15*rg.z);
      float ry=floor(pow(d,.7)*70.);vec2 i=vec2(floor(c.x*150.+t*(1.5+3.*h1(ry+2.))),ry); // jokaisella rivillä vakionopeus, etteivät aallot veny vinoiksi ajan myötä
     float s=h2(vec2(floor(i.x/4.),i.y));
      w+=(river-1.)*step(.955,s)*(.5+.5*sin(t*2.2+s*900.))*.2;
      vec3 r3=mix(g,mix(w,g,.2),m);
      if(river<1.5){ // kaislikko rantaviivan päällä: varjo vedessä ja latvat huojuvat tuulessa
        r3*=1.-.38*mk.b;float sw=mk.g*mk.g*(sin(t*1.25+c.x*34.)+.5*sin(t*2.3+c.x*91.))*.0021;vec4 rd=texture2D(reed,p+vec2(sw,0.));r3=mix(r3,rd.rgb*.96,rd.a);}
      gl_FragColor=vec4(r3*dim+flash*.25,1.);return;}vec2 uv=vec2((v.x-.5)*asp,v.y);
    vec3 a,b,e=beads(uv+5.,15.),k=beads(uv+1.7,34.);
    a=run(vec2(uv.x+7.,uv.y),9.,.022,.026);b=run(vec2(uv.x+3.3,uv.y),17.,.012,.034);
    vec2 o=a.xy+b.xy+e.xy+k.xy;float wet=clamp(a.z+b.z+e.z+k.z,0.,1.);o*=wetK;wet*=wetK;
    // Kuvaa lasketaan hieman, jotta taivasta (E) näkyy enemmän; HZ = maski- ja taivasalueen korkeus kuvassa.
    const float E=.10;float HZ=hz;float ta=1672./941.;
    vec2 f=asp>ta?vec2(1.,ta/asp):vec2(asp/ta,1.);
    vec2 cu=vec2((v.x-.5)*f.x*.97+.5+shift*.01+scroll+(1.-f.x)*-.12,(1.-v.y)*f.y+(1.-f.y)*.12)+vec2(o.x,-o.y)*.5;
    if(facade>.5)cu=vec2((v.x-.5)*fit.x+.5+fit.z,.5-((v.y-.5)*fit.y-fit.w)); // kuva kohdistuu tarkasti pelimaailmaan
    float ex=E*(1.-facade),py=cu.y-ex,bias=mix(.5-facade,-.7,wet);
    float m=py<0.?1.:py>HZ-.003?0.:texture2D(mask,vec2(cu.x,1.-py/HZ)).r;
    vec3 g3=texture2D(city,vec2(cu.x,1.-max(py,0.)),bias).rgb;
    // Pilvet: taivas liukuu hitaasti vaakasuunnassa, ja päällä kulkee ohut nopeampi harso.
    float sy=clamp(cu.y/(HZ+ex),0.,1.),up=facade*max(0.,-cu.y);// up = talon kuvan yläpuolella
    vec3 s3=texture2D(sky,vec2(cu.x*skx+t*.0052*(1.+facade*.7),1.-sy*.97-.01)).rgb;
    vec2 q=vec2(cu.x*4.2+t*.034,sy*7.);
    float ve=vn(q)*.5+vn(q*vec2(2.1,2.3)+4.)*.3+vn(q*vec2(4.3,4.9)+9.)*.2;
    s3+=(smoothstep(.35,.8,ve)-.35)*mix(.2,.17,chroma)*veil*smoothstep(1.,.55,sy);
    // Metsän yllä ajelehtii ohuita usvalauttoja lähellä horisonttia.
    float my=(py-HZ)/.42,mist=smoothstep(.45,.8,vn(vec2(cu.x*5.+t*.02,my*9.))*.6+vn(vec2(cu.x*11.-t*.015,my*17.))*.4)*smoothstep(-.12,.08,my)*smoothstep(1.,.1,my);
    g3=mix(g3,vec3(.80,.85,.90),mist*.5*chroma*(1.-facade));
    g3=mix(g3,s3,m);float g=g3.r;
    vec3 col=mix(lo,hi,smoothstep(0.,1.,g))*(g*1.12+.015);col=mix(col,g3*1.02,chroma);
    if(up>0.){vec2 cq=vec2(cu.x*2.2+t*.012,up*2.6);float cl=vn(cq)*.55+vn(cq*vec2(2.3,2.6)+3.)*.3+vn(cq*vec2(5.1,5.7)+8.)*.15; // valokuvan taivas vaihtuu pehmeästi pilvihattaroihin
      col=mix(col,mix(vec3(.45,.55,.76),vec3(.62,.58,.80),smoothstep(0.,1.8,up))+vec3(.42,.34,.30)*smoothstep(.5,.82,cl),smoothstep(0.,.35,up));
      float al=smoothstep(.3,4.2,up);vec2 sg=vec2((v.x-.5)*fit.x*fit.y/fit.x*asp,cu.y)*46.,si=floor(sg);float sh=h2(si); // korkealla ilta tummuu ja tähdet syttyvät
      col=mix(col,col*vec3(.34,.30,.62)+vec3(.03,.02,.10),al);vec2 sd=fract(sg)-.5;col+=al*step(.965,sh)*step(max(abs(sd.x),abs(sd.y)),.07+.05*fract(sh*91.))*(.55+.45*sin(t*1.7+sh*700.));}
    float lit=smoothstep(.52,.9,g)*(1.-m)*(1.-chroma);
    col+=lit*win*(.22+night*.5);
    col+=wet*.055+smoothstep(.0,.02,o.y)*wet*.22*(1.-night*.6);
    col*=dim;col+=flash*vec3(.5,.55,.7);
    col*=1.-.32*pow(length((v-.5)*vec2(1.05,1.)),2.4)*2.;
    gl_FragColor=vec4(col,1.);}
  `;

  function backdrop(renderer) {
    const tex = (src, mip) => { const x = new THREE.Texture(), i = new Image(); x.wrapS = THREE.MirroredRepeatWrapping; x.generateMipmaps = !!mip; x.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; i.onload = () => { x.image = i; x.needsUpdate = true; }; i.src = src; return x; };
    const SETS = { city: PHOTO, forest: FOREST, house: HOUSE, row: ROWHOUSE }, HZ = { city: 180 / 941, forest: 190 / 756, house: 680 / 1125, row: 62.5 / 756 };
    for (const k in SETS) { const p = SETS[k]; SETS[k] = { city: tex(p.city, 1), sky: tex(p.sky), mask: tex(p.mask) }; }
    SETS.river = { city: tex(RAPIDS.city, 1), mask: tex(RAPIDS.mask), reed: tex(RAPIDS.reed, 1) }; // ladataan heti, jotta tausta on valmis tason alkaessa
    const u = { city: { value: null }, sky: { value: null }, mask: { value: null }, reed: { value: null }, scroll: { value: 0 }, chroma: { value: 0 }, hz: { value: 0 }, facade: { value: 0 }, skx: { value: .92 }, wetK: { value: 1 }, veil: { value: 1 }, aurora: { value: 0 }, river: { value: 0 }, dim: { value: new THREE.Color(1, 1, 1) }, pal: { value: Array.from({ length: 6 }, () => new THREE.Color()) }, fit: { value: new THREE.Vector4(1, 1, 0, 0) }, rip: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)) }, res: { value: new THREE.Vector2(1, 1) }, t: { value: 0 }, night: { value: 0 }, flash: { value: 0 }, shift: { value: 0 }, lo: { value: new THREE.Color() }, hi: { value: new THREE.Color() }, win: { value: new THREE.Color() } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: frag }));
    m.frustumCulled = false; m.renderOrder = -10;
    const use = k => { u.aurora.value = +(k === 'aurora'); u.river.value = k === 'river' ? 1 : k === 'pixel' ? 2 : 0; if (k === 'aurora') return;
      if (k === 'river') { const s = SETS.river; u.city.value = s.city; u.mask.value = s.mask; u.reed.value = s.reed; return; }
      if (k === 'pixel') { const s = SETS.pixel || (SETS.pixel = River.scene()); u.city.value = s.city; u.mask.value = s.mask; u.hz.value = River.TOP; return; } for (const n in SETS[k]) u[n].value = SETS[k][n]; u.hz.value = HZ[k]; u.chroma.value = +(k !== 'city'); const h = k === 'house', row = k === 'row'; u.facade.value = +(h || row); u.wetK.value = +!h; u.veil.value = +!row; u.skx.value = h ? 2000 / HOUSE.skyWidth : row ? 1 : .92; };
    use('city'); return { mesh: m, u, use, sets: SETS };
  }
  return { backdrop };
})();
