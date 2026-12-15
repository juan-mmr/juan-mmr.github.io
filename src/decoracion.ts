import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

// Un único plano para las cinco salas, por debajo de alfombras y sombras de contacto.
export function reflejoMarmol(ancho:number,largo:number) {
  const shader=Reflector.ReflectorShader;
  const plano=new Reflector(new THREE.PlaneGeometry(ancho,largo),{
    textureWidth:256,textureHeight:160,multisample:0,clipBias:.001,
    shader:{...shader,fragmentShader:`
      uniform sampler2D tDiffuse;
      varying vec4 vUv;
      void main() {
        vec2 uv=vUv.xy/vUv.w;
        vec2 d=vec2(.005,.009);
        vec3 reflejo=texture2D(tDiffuse,uv).rgb*.4;
        reflejo+=.15*(texture2D(tDiffuse,uv+d).rgb+texture2D(tDiffuse,uv-d).rgb+
                      texture2D(tDiffuse,uv+vec2(d.x,-d.y)).rgb+texture2D(tDiffuse,uv+vec2(-d.x,d.y)).rgb);
        gl_FragColor=vec4(reflejo,.115);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}
  });
  plano.rotation.x=-Math.PI/2;
  plano.material.transparent=true;
  plano.material.depthWrite=false;
  plano.renderOrder=-1;
  // El movimiento de las motas no requiere volver a dibujar el museo en el espejo.
  const renderizar=plano.onBeforeRender;
  const ultimaVista=new THREE.Matrix4();
  const vista=new THREE.Matrix4();
  plano.onBeforeRender=function(renderer,scene,camera,geometry,material,group) {
    vista.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(vista.equals(ultimaVista)) return;
    ultimaVista.copy(vista);
    renderizar.call(this,renderer,scene,camera,geometry,material,group);
  };
  return plano;
}

// Las piezas fijas de cada mueble se agrupan por acabado.
export function taller() {
  const lotes=new Map<THREE.Material,THREE.BufferGeometry[]>();
  function pieza(forma:THREE.BufferGeometry,acabado:THREE.Material,x:number,y:number,z:number,giro=0) {
    const geometria=forma.index ? forma.toNonIndexed() : forma;
    geometria.deleteAttribute('uv1');
    geometria.rotateZ(giro);
    geometria.translate(x,y,z);
    if(!lotes.has(acabado)) lotes.set(acabado,[]);
    lotes.get(acabado)!.push(geometria);
  }
  function elipse(m:THREE.Material,x:number,y:number,z:number,a:number,b:number,c:number,giro=0) {
    pieza(new THREE.SphereGeometry(1,16,12).scale(a,b,c),m,x,y,z,giro);
  }
  function torno(m:THREE.Material,perfil:number[][]) {
    pieza(new THREE.LatheGeometry(perfil.map(([r,y])=>new THREE.Vector2(r,y)),40),m,0,0,0);
  }
  function curva(m:THREE.Material,puntos:number[][],r:number) {
    const camino=new THREE.CatmullRomCurve3(puntos.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
    pieza(new THREE.TubeGeometry(camino,16,r,6,false),m,0,0,0);
  }
  function montar() {
    const grupo=new THREE.Group();
    for(const [acabado,formas] of lotes) grupo.add(new THREE.Mesh(mergeGeometries(formas),acabado));
    return grupo;
  }
  return {pieza,elipse,torno,curva,montar};
}

export function banco(nogal:THREE.Material,oro:THREE.Material) {
  const {pieza,elipse,montar}=taller();
  const terciopelo=new THREE.MeshPhysicalMaterial({color:'#135644',roughness:.92,
    sheen:1,sheenColor:'#64947d',sheenRoughness:.76});
  pieza(new RoundedBoxGeometry(.6,.12,1.48,2,.035),nogal,0,.33,0);
  pieza(new RoundedBoxGeometry(.61,.022,1.49,2,.01),oro,0,.39,0);
  pieza(new RoundedBoxGeometry(.61,.16,1.48,4,.075),terciopelo,0,.47,0);
  for(const lado of [-1,1]) {
    for(const extremo of [-1,1]) {
      const x=lado*.235,z=extremo*.63;
      pieza(new THREE.CylinderGeometry(.047,.029,.26,16),nogal,x,.16,z);
      elipse(oro,x,.051,z,.048,.04,.048);
      elipse(nogal,x,.227,z,.063,.056,.063);
    }
    const rodillo=new THREE.CylinderGeometry(.092,.092,.59,32).rotateZ(Math.PI/2);
    pieza(rodillo,terciopelo,0,.592,lado*.64);
    for(const x of [-.298,.298]) elipse(oro,x,.592,lado*.64,.009,.078,.078);
    for(let i=-3;i<=3;i++) elipse(oro,lado*.304,.336,i*.195,.009,.012,.012);
  }
  for(let i=-2;i<=2;i++) for(const x of [-.13,.13]) elipse(oro,x,.549,i*.195,.014,.006,.014);
  return montar();
}

export function velador(nogal:THREE.Material,oro:THREE.Material) {
  const {torno,montar}=taller();
  torno(nogal,[[0,.013],[.245,.013],[.25,.04],[.18,.08],[.1,.105],[.055,.16],[.09,.24],
    [.045,.35],[.04,.55],[.082,.63],[.18,.69],[.32,.71],[.32,.76],[0,.76]]);
  for(const [r,y] of [[.323,.735],[.074,.62],[.064,.16],[.245,.044]]) {
    torno(oro,[[r,y-.009],[r+.003,y],[r,y+.009]]);
  }
  const loza=new THREE.MeshStandardMaterial({color:'#f5efdd',roughness:.18});
  const cobalto=new THREE.MeshStandardMaterial({color:'#224577',roughness:.22});
  torno(loza,[[0,.76],[.105,.76],[.084,.8],[.128,.88],[.14,.96],[.125,1.02],
    [.056,1.09],[.052,1.17],[.084,1.21],[.073,1.215],[.041,1.17],[0,1.09]]);
  for(const [r,y] of [[.103,.77],[.138,.934],[.14,.96],[.136,.985],[.055,1.155],[.082,1.207]]) {
    torno(cobalto,[[r,y-.006],[r+.004,y],[r,y+.006]]);
  }
  return montar();
}

// Busto clásico sobre una columna estriada. El eje local +Z mira al visitante.
export function busto(marmol:THREE.Material,oro:THREE.Material) {
  const {pieza,torno,elipse,curva,montar}=taller();
  const sombra=new THREE.MeshStandardMaterial({color:'#aa9983',roughness:.8});
  const piedra=new THREE.MeshStandardMaterial({color:'#48554d',roughness:.48});
  torno(piedra,[[0,.01],[.32,.01],[.32,.08],[.285,.1],[.28,.14],[.22,.19],
    [.212,.94],[.26,.98],[.26,1.015],[.31,1.026],[.31,1.09],[0,1.09]]);
  for(let i=0;i<20;i++) {
    const t=i*Math.PI/10;
    pieza(new THREE.CylinderGeometry(.026,.029,.76,8),piedra,.208*Math.sin(t),.563,.208*Math.cos(t));
  }
  for(const [r,y] of [[.285,.11],[.265,.99],[.313,1.063]]) torno(oro,[[r,y-.012],[r+.003,y],[r,y+.012]]);
  torno(marmol,[[0,1.09],[.165,1.09],[.16,1.14],[.099,1.17],[.09,1.26],[0,1.26]]);
  // Anillos de sección elíptica para la silueta de los hombros y la mandíbula.
  function volumen(anillos:number[][],rostro=false) {
    if(rostro) {
      const perfil=new THREE.CatmullRomCurve3(anillos.map(([y,x,r])=>new THREE.Vector3(x,y,r)));
      const centro=new THREE.CatmullRomCurve3(anillos.map(([y,,,z])=>new THREE.Vector3(z,y,0)));
      anillos=perfil.getPoints(68).map(({x,y,z},i)=>[y,x,z,centro.getPoint(i/68).x]);
    }
    const vertices:number[]=[],uv:number[]=[],indices:number[]=[];
    for(const [j,[y,rx,rz,z]] of anillos.entries()) {
      for(let i=0;i<=40;i++) {
        const a=i*Math.PI/20;
        const x=rx*Math.sin(a);
        let profundidad=z+rz*Math.cos(a);
        if(rostro && Math.cos(a)>0) {
          // Pómulos, cuencas de los ojos, mentón y transición a la nariz.
          const relieve=(u:number,v:number,w:number,h:number)=>
            Math.exp(-(((Math.abs(x)-u)/w)**2+((y-v)/h)**2));
          profundidad+=.016*relieve(.079,1.701,.041,.032)-.011*relieve(.057,1.746,.038,.021)
            +.01*relieve(0,1.59,.045,.02)+.016*relieve(0,1.72,.024,.056);
        }
        vertices.push(x,y,profundidad);
        uv.push(i/40,j/(anillos.length-1));
        if(i && j) {
          const k=j*41+i;
          indices.push(k-42,k-41,k,k-42,k,k-1);
        }
      }
    }
    const forma=new THREE.BufferGeometry();
    forma.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    forma.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    forma.setIndex(indices);
    forma.computeVertexNormals();
    pieza(forma,marmol,0,0,0);
  }
  volumen([[1.18,.06,.06,0],[1.23,.19,.132,0],[1.34,.34,.169,0],[1.405,.345,.155,-.008],
    [1.46,.26,.13,-.014],[1.51,.153,.102,-.019],[1.57,.097,.092,-.018],[1.7,.1,.1,-.016]]);
  for(let i=0;i<5;i++) {
    curva(marmol,[[-.31+i*.023,1.36+i*.027,.06],[-.17+i*.017,1.29+i*.028,.134],
      [.015,1.25+i*.032,.147],[.19,1.34+i*.028,.137],[.29-i*.025,1.438+i*.015,.055]],.022);
  }
  volumen([[1.552,.015,.025,.113],[1.565,.058,.066,.094],[1.604,.099,.111,.047],
    [1.657,.123,.135,.021],[1.711,.14,.15,.007],[1.747,.139,.147,0],
    [1.796,.148,.168,0],[1.868,.142,.159,-.008],[1.94,.104,.125,-.023],[1.975,0,0,-.02]],true);
  for(const lado of [-1,1]) {
    elipse(marmol,lado*.142,1.707,-.001,.029,.052,.026,-lado*.13);
    curva(marmol,[[lado*.151,1.679,.015],[lado*.167,1.724,.012],[lado*.153,1.747,.008]],.006);
    curva(marmol,[[lado*.026,1.741,.15],[lado*.054,1.734,.153],[lado*.085,1.744,.139]],.003);
    curva(marmol,[[lado*.086,1.65,-.012],[lado*.059,1.529,.063],[lado*.026,1.466,.109]],.012);
    elipse(sombra,lado*.019,1.68,.172,.006,.003,.004);
    elipse(marmol,lado*.057,1.744,.139,.036,.014,.013);
    curva(marmol,[[lado*.016,1.773,.164],[lado*.053,1.783,.156],[lado*.092,1.774,.125]],.011);
    curva(sombra,[[lado*.026,1.742,.15],[lado*.055,1.75,.152],[lado*.085,1.744,.14]],.0025);
    elipse(marmol,lado*.018,1.685,.159,.014,.009,.017);
  }
  elipse(marmol,0,1.723,.166,.018,.056,.021);
  elipse(marmol,0,1.689,.18,.019,.016,.019);
  elipse(marmol,0,1.641,.157,.041,.009,.009);
  elipse(marmol,0,1.626,.158,.031,.009,.008);
  curva(sombra,[[-.036,1.636,.159],[0,1.634,.166],[.036,1.636,.159]],.002);
  elipse(marmol,0,1.878,-.038,.169,.145,.176);
  for(let i=0;i<36;i++) {
    const a=i*2.4,r=Math.sqrt(i/36);
    elipse(marmol,.145*r*Math.sin(a),2.006-.143*r*r,-.026+.167*r*Math.cos(a),
      .047,.034,.052,a);
  }
  for(const lado of [-1,1]) for(let i=0;i<6;i++) {
    const r=.024*i;
    curva(marmol,[[lado*r,1.905-r*.32,.126],[lado*(r+.018),1.887-r*.32,.154-r*.25],
      [lado*(r+.016),1.857-r*.32,.149-r*.32],[lado*r,1.849-r*.32,.14-r*.32]],.011);
    elipse(marmol,lado*(.126+i*.006),1.847-i*.028,.071-i*.042,.036,.05,.05,lado*.45);
  }
  return montar();
}
