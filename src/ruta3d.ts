import * as THREE from 'three';

type Ciudad={nombre:string;lat:number;lon:number};

// El PNG guarda cotas en intervalos de 14 m. El valor cero delimita el mar.
// La proyección y el recuadro de Canarias se corresponden con la cuadrícula del PNG.
function topografia(imagen:HTMLImageElement, paso=1) {
  const w=1+(imagen.width-1)/paso, h=1+(imagen.height-1)/paso;
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d')!;
  ctx.drawImage(imagen,0,0,w,h);
  const datos=ctx.getImageData(0,0,w,h).data;
  const geometria=new THREE.PlaneGeometry(.768,.6,w-1,h-1).rotateX(-Math.PI/2);
  const vertices=geometria.getAttribute('position');
  const colores=new Float32Array(w*h*3);
  const paleta=['#719a6b','#a1b770','#cfb879','#b68450','#876448','#fff3d4'].map(c=>new THREE.Color(c));
  const color=new THREE.Color();
  for(let i=0;i<w*h;i++) {
    const cota=datos[i*4];
    if(!cota) {
      vertices.setY(i,0);
      color.set('#124759');
    } else {
      vertices.setY(i,.012+cota*.00038);
      const nivel=Math.min(4.999,(cota-1)/34);
      color.copy(paleta[Math.floor(nivel)]).lerp(paleta[Math.ceil(nivel)],nivel%1);
      if(cota%18<2) color.multiplyScalar(.85);
    }
    color.toArray(colores,3*i);
  }
  geometria.setAttribute('color',new THREE.BufferAttribute(colores,3));
  geometria.computeVertexNormals();
  return new THREE.Mesh(geometria,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72}));
}

export function crearMaqueta(ciudades:Ciudad[],inicial:number[],redibujar:()=>void) {
  const modelo=new THREE.Group();
  const oro=new THREE.MeshStandardMaterial({color:'#ffd47e',metalness:.32,roughness:.32,emissive:'#5c340c'});
  const jade=new THREE.MeshStandardMaterial({color:'#49efbf',emissive:'#096a53'});
  const puntos=ciudades.map(({lon,lat})=>new THREE.Vector3((lon+2.55)*.052,.09,(39.88-lat)*.068));
  const agua=new THREE.MeshStandardMaterial({color:'#133d4c',roughness:.32});
  const base=new THREE.Mesh(new THREE.BoxGeometry(.78,.023,.62),agua);
  base.position.y=.012;
  modelo.add(base);
  const imagen=new Image();
  imagen.onload=()=>{
    const terreno=new THREE.LOD();
    terreno.addLevel(topografia(imagen),0);
    terreno.addLevel(topografia(imagen,4),1.65,.1);
    terreno.position.y=.024;
    modelo.add(terreno);
    redibujar();
  };
  imagen.src=import.meta.env.BASE_URL+'relieve-espana.png';
  for(const [x,z,w,d] of [[0,.312,.79,.006],[0,-.312,.79,.006],[.392,0,.006,.62],[-.392,0,.006,.62],
    [-.305,.214,.16,.002],[-.223,.26,.002,.094]]) {
    const filete=new THREE.Mesh(new THREE.BoxGeometry(w,.005,d),oro);
    filete.position.set(x,.026,z);
    modelo.add(filete);
  }
  const esfera=new THREE.SphereGeometry(.012,18,12);
  const soporte=new THREE.CylinderGeometry(.0025,.0025,.067,10);
  const arco=new THREE.MeshStandardMaterial({color:'#ffbb4b',emissive:'#9d4909',roughness:.3});
  const tramos=puntos.map((p,i)=>{
    const nodo=new THREE.Mesh(esfera,i===inicial[0]?jade:oro);
    nodo.position.copy(p);
    const pie=new THREE.Mesh(soporte,oro);
    pie.position.set(p.x,.057,p.z);
    const tramo=new THREE.Mesh(new THREE.BufferGeometry(),arco);
    modelo.add(nodo,pie,tramo);
    return tramo;
  });
  const viajero=new THREE.Mesh(new THREE.SphereGeometry(.009,16,10),new THREE.MeshBasicMaterial({color:'#ffffff'}));
  modelo.add(viajero);
  let caminos:THREE.QuadraticBezierCurve3[]=[];
  let inicio:number|undefined;
  function parar() {
    inicio=undefined;
    viajero.visible=false;
  }
  function conectar(ruta:number[]) {
    parar();
    caminos=ruta.map((ciudad,i)=>{
      const a=puntos[ciudad],b=puntos[ruta[(i+1)%ruta.length]];
      const medio=a.clone().lerp(b,.5);
      medio.y+=a.distanceTo(b)*.29;
      const curva=new THREE.QuadraticBezierCurve3(a,medio,b);
      tramos[i].geometry.dispose();
      tramos[i].geometry=new THREE.TubeGeometry(curva,24,.0036,8,false);
      return curva;
    });
  }
  function recorrer() { inicio=performance.now(); viajero.visible=true; }
  function avanzar(t:number) {
    if(inicio===undefined) return;
    const paso=Math.max(0,(t-inicio)/1100);
    if(paso>=caminos.length) { parar(); return; }
    caminos[Math.floor(paso)].getPointAt(paso%1,viajero.position);
  }
  conectar(inicial);
  return {modelo,puntos,conectar,recorrer,parar,avanzar,viajero};
}
