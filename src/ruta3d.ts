import * as THREE from 'three';

type Ciudad={nombre:string;lat:number;lon:number};

// Las dos vistas usan la misma distribución. La vitrina tiene soportes más altos.
export function crearMaqueta(ciudades:Ciudad[],inicial:number[],altura=1) {
  const modelo=new THREE.Group();
  const oro=new THREE.MeshStandardMaterial({color:'#edbc69',metalness:.36,roughness:.34});
  const bronce=new THREE.MeshStandardMaterial({color:'#a38b67',metalness:.32});
  const jade=new THREE.MeshStandardMaterial({color:'#52c8ab',roughness:.28});
  const esfera=new THREE.SphereGeometry(.024,20,14);
  const varilla=new THREE.CylinderGeometry(1,1,1,10);
  const vertical=new THREE.Vector3(0,1,0);
  const puntos=ciudades.map(({lon,lat})=>new THREE.Vector3(
    (lon+3.27)*.057,altura*(.115+.042*Math.cos(lon*1.6)),(40.32-lat)*.074
  ));
  const barras=puntos.map((p,i)=>{
    const nodo=new THREE.Mesh(esfera,i===inicial[0]?jade:oro);
    nodo.position.copy(p);
    const pie=new THREE.Mesh(varilla,bronce);
    pie.position.set(p.x,p.y/2,p.z);
    pie.scale.set(.004,p.y,.004);
    const tramo=new THREE.Mesh(varilla,oro);
    modelo.add(nodo,pie,tramo);
    return tramo;
  });
  function conectar(ruta:number[]) {
    ruta.forEach((indice,i)=>{
      const a=puntos[indice],b=puntos[ruta[(i+1)%ruta.length]];
      const tramo=barras[i];
      tramo.position.lerpVectors(a,b,.5);
      tramo.scale.set(.0075,a.distanceTo(b),.0075);
      tramo.quaternion.setFromUnitVectors(vertical,b.clone().sub(a).normalize());
    });
  }
  conectar(inicial);
  return {modelo,puntos,conectar};
}

export function visorRuta(mapa:HTMLCanvasElement,ciudades:Ciudad[],inicial:number[]) {
  const ctx=mapa.getContext('2d')!;
  const render=new THREE.WebGLRenderer({antialias:true});
  const escena=new THREE.Scene();
  escena.background=new THREE.Color('#142c29');
  const luz=new THREE.DirectionalLight('#fff4d8',2.5);
  luz.position.set(-2,4,1);
  const pieza=crearMaqueta(ciudades,inicial);
  escena.add(pieza.modelo,luz,new THREE.HemisphereLight('#fffdf3','#82958e',1.45));
  const base=new THREE.Mesh(new THREE.BoxGeometry(.78,.027,.56),
    new THREE.MeshStandardMaterial({color:'#215449',roughness:.5}));
  base.position.y=-.014;
  escena.add(base);
  const camara=new THREE.OrthographicCamera(-.53,.53,.36,-.36,.01,8);
  const viajero=new THREE.Mesh(new THREE.SphereGeometry(.021,20,14),
    new THREE.MeshBasicMaterial({color:'#fffbe9'}));
  escena.add(viajero);
  let orden=inicial, fotograma=0;
  function pintar() {
    render.render(escena,camara);
    const w=mapa.width,h=mapa.height;
    ctx.drawImage(render.domElement,0,0,w,h);
    const tamano=THREE.MathUtils.clamp(Math.round(14*w/Math.max(1,mapa.clientWidth)),24,36);
    ctx.font='bold '+tamano+'px Georgia';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.lineJoin='round';
    const posiciones=pieza.puntos.map(p=>{
      const v=p.clone().project(camara);
      return {x:w*(1+v.x)/2,y:h*(1-v.y)/2};
    });
    const etiquetas:{x:number;y:number;r:number}[]=[];
    for(const [i,p] of posiciones.entries()) {
      const texto=ciudades[i].nombre;
      const r=ctx.measureText(texto).width/2+6;
      const x=THREE.MathUtils.clamp(p.x,r,w-r);
      const margen=29+tamano/2;
      let y=p.y-margen;
      for(const desplazamiento of [-margen,margen,-2*margen,2*margen,-3*margen,3*margen]) {
        const candidato=p.y+desplazamiento;
        if(candidato<tamano/2+4 || candidato>h-tamano/2-4) continue;
        if(etiquetas.some(e=>Math.abs(e.x-x)<r+e.r && Math.abs(e.y-candidato)<tamano+5)) continue;
        if(posiciones.some(q=>Math.abs(q.x-x)<r+21 && Math.abs(q.y-candidato)<margen-3)) continue;
        y=candidato;
        break;
      }
      etiquetas.push({x,y,r});
      ctx.strokeStyle='#132d29';
      ctx.lineWidth=6;
      ctx.strokeText(texto,x,y);
      ctx.fillStyle=i===orden[0]?'#82f5dc':'#fff4d8';
      ctx.fillText(texto,x,y);
    }
  }
  function girar(grados:number) {
    const t=grados*Math.PI/180;
    camara.position.set(Math.sin(t),1.45,Math.cos(t));
    camara.lookAt(0,.08,0);
    pintar();
  }
  function parar() {
    cancelAnimationFrame(fotograma);
    viajero.visible=false;
  }
  function mostrar(ruta:number[],grados:number) {
    parar();
    orden=ruta;
    pieza.conectar(orden);
    girar(grados);
  }
  function recorrer() {
    parar();
    const inicio=performance.now();
    viajero.visible=true;
    function paso(t:number) {
      const avance=Math.max(0,(t-inicio)/950);
      const i=Math.floor(avance);
      if(i>=orden.length) { parar(); pintar(); return; }
      viajero.position.lerpVectors(pieza.puntos[orden[i]],pieza.puntos[orden[(i+1)%orden.length]],avance-i);
      pintar();
      fotograma=requestAnimationFrame(paso);
    }
    fotograma=requestAnimationFrame(paso);
  }
  mapa.width=1060;
  mapa.height=720;
  render.setSize(mapa.width,mapa.height,false);
  new ResizeObserver(()=>{ if(mapa.clientWidth) pintar(); }).observe(mapa);
  return {mostrar,girar,recorrer,parar};
}
