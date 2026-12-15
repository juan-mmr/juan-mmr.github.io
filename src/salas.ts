import * as THREE from 'three';
import { taller } from './decoracion';

type Pincel=CanvasRenderingContext2D;
const dorado='#e7c47b';
function pintar(w:number,h:number,dibujar:(ctx:Pincel)=>void) {
  const lienzo=document.createElement('canvas');
  lienzo.width=w;
  lienzo.height=h;
  const ctx=lienzo.getContext('2d')!;
  dibujar(ctx);
  const mapa=new THREE.CanvasTexture(lienzo);
  mapa.colorSpace=THREE.SRGBColorSpace;
  mapa.anisotropy=4;
  return mapa;
}

function trazo(ctx:Pincel,puntos:number[][],relleno?:string) {
  ctx.beginPath();
  for(const [x,y] of puntos) ctx.lineTo(x,y);
  if(relleno) { ctx.closePath(); ctx.fillStyle=relleno; ctx.fill(); }
  ctx.stroke();
}
function circulo(ctx:Pincel,x:number,y:number,r:number) {
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.stroke();
}
function rosa(ctx:Pincel,x:number,y:number,r:number) {
  ctx.save();
  ctx.translate(x,y);
  ctx.strokeStyle='#795936';
  ctx.lineWidth=2;
  circulo(ctx,0,0,r*.72);
  for(let i=0;i<8;i++) {
    const punta=i%2 ? r*.68 : r;
    trazo(ctx,[[0,0],[-r*.11,-r*.25],[0,-punta]],'#22443f');
    trazo(ctx,[[0,0],[r*.11,-r*.25],[0,-punta]],dorado);
    ctx.rotate(Math.PI/4);
  }
  ctx.restore();
}

export function columna(marmol:THREE.Material,oro:THREE.Material) {
  const {pieza,torno,montar}=taller();
  for(const y of [.09,3.04]) pieza(new THREE.BoxGeometry(.52,.16,.52),marmol,0,y,0);
  torno(marmol,[[0,.17],[.24,.17],[.24,.21],[.2,.25],[.18,.32],[.153,2.77],
    [.195,2.82],[.2,2.89],[.24,2.93],[.24,2.97],[0,2.97]]);
  for(let i=0;i<20;i++) {
    const a=i*Math.PI/10;
    pieza(new THREE.CylinderGeometry(.017,.026,2.46,8).rotateZ(.011).translate(.171,1.545,0).rotateY(a),marmol,0,0,0);
  }
  for(const [r,y] of [[.217,.25],[.199,.32],[.18,2.755],[.209,2.85],[.25,2.95]]) {
    torno(oro,[[r-.02,y-.02],[r,y-.01],[r,y+.01],[r-.02,y+.02]]);
  }
  return montar();
}

export function estandarte(oro:THREE.Material) {
  const {pieza,elipse,montar}=taller();
  const mapa=pintar(384,768,ctx=>{
    ctx.strokeStyle=dorado;
    ctx.lineWidth=6;
    trazo(ctx,[[1,0],[383,0],[383,633],[192,764],[1,633]],'#12352e');
    ctx.lineWidth=2;
    trazo(ctx,[[17,0],[367,0],[367,624],[192,744],[17,624],[17,0]]);
    for(let i=0;i<384;i++) {
      ctx.fillStyle='rgba(0,0,0,'+(.065+.06*Math.cos(i/17))+')';
      ctx.fillRect(i,0,1,768);
    }
    ctx.lineWidth=5;
    ctx.beginPath();
    ctx.moveTo(192,174);
    ctx.quadraticCurveTo(247,219,311,217);
    ctx.bezierCurveTo(311,356,312,404,192,486);
    ctx.bezierCurveTo(72,404,73,356,73,217);
    ctx.quadraticCurveTo(137,219,192,174);
    ctx.fillStyle='#742e35';ctx.fill();ctx.stroke();
    ctx.textAlign='center';ctx.fillStyle='#f9dfa6';ctx.font='bold 104px Georgia';
    ctx.fillText('JM',192,358);
    for(const lado of [-1,1]) for(let i=0;i<10;i++) {
      const t=i*.153;
      ctx.beginPath();
      ctx.ellipse(192+lado*(24+128*Math.sin(t)),303+230*Math.cos(t),7,19,lado*(.87-t),0,Math.PI*2);
      ctx.fill();
    }
    rosa(ctx,192,609,55);
  });
  const seda=new THREE.MeshBasicMaterial({map:mapa,alphaTest:.5,side:THREE.DoubleSide});
  pieza(new THREE.PlaneGeometry(.67,1.34),seda,0,0,0);
  pieza(new THREE.CylinderGeometry(.016,.016,.85,12),oro,0,.67,0,Math.PI/2);
  for(const lado of [-1,1]) elipse(oro,lado*.43,.67,0,.038,.038,.038);
  return montar();
}

// Siluetas simplificadas para la esfera de sobremesa.
function atlas(ctx:Pincel) {
  ctx.fillStyle='#235663';ctx.fillRect(0,0,1024,512);
  ctx.strokeStyle='#f1dba576';ctx.lineWidth=1.5;
  for(let i=0;i<24;i++) {
    trazo(ctx,[[i*1024/24,0],[i*1024/24,512]]);
    trazo(ctx,[[0,i*512/12],[1024,i*512/12]]);
  }
  ctx.strokeStyle='#b68755';
  for(const costa of [
    [[-17,15],[-10,35],[10,37],[30,31],[43,12],[51,11],[41,-2],[36,-22],[20,-35],[11,-17],[9,4],[-8,4]],
    [[-9,36],[-9,44],[0,47],[10,55],[5,62],[25,71],[44,66],[90,75],[165,65],[145,48],[122,40],[108,10],[97,21],[78,7],[66,25],[50,15],[34,33],[18,43],[12,37],[4,43]],
    [[-165,66],[-140,70],[-99,68],[-56,49],[-81,29],[-98,22],[-81,9],[-106,20],[-126,50]],
    [[-81,10],[-63,11],[-35,-6],[-51,-27],[-69,-56],[-76,-8]],
    [[113,-22],[139,-12],[154,-26],[146,-39],[115,-35]]
  ]) trazo(ctx,costa.map(([lon,lat])=>[(lon+180)*1024/360,(90-lat)*512/180]),'#dcc18a');
}

export function escritorio(nogal:THREE.Material,oro:THREE.Material) {
  const {pieza,elipse,curva,montar}=taller();
  const papel=new THREE.MeshStandardMaterial({color:'#fff0cd'});
  const cuero=new THREE.MeshStandardMaterial({color:'#712f24'});
  const tinta=new THREE.MeshStandardMaterial({color:'#153533'});
  const tabla=(m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,giro=0)=>
    pieza(new THREE.BoxGeometry(w,h,d),m,x,y,z,giro);
  tabla(nogal,0,.785,0,1.65,.085,.75);
  tabla(oro,0,.764,0,1.658,.014,.756);
  tabla(nogal,0,.657,0,1.51,.18,.65);
  for(const lado of [-1,1]) {
    for(const z of [-.26,.26]) {
      pieza(new THREE.CylinderGeometry(.067,.034,.6,12),nogal,lado*.67,.312,z);
      elipse(oro,lado*.67,.075,z,.046,.048,.046);
      elipse(nogal,lado*.67,.496,z,.08,.08,.08);
    }
    tabla(nogal,lado*.37,.66,.336,.7,.14,.034);
    elipse(oro,lado*.37,.66,.369,.033,.026,.027);
  }
  // Tomo abierto, pluma y tintero.
  for(const lado of [-1,1]) {
    tabla(cuero,.106+lado*.13,.85,.115,.267,.016,.335,lado*.08);
    tabla(papel,.106+lado*.128,.874,.115,.252,.038,.31,lado*.08);
    for(let i=0;i<10;i++) tabla(tinta,.106+lado*.128,.895,.014+i*.022,.18,.001,.003,lado*.08);
  }
  elipse(tinta,.5,.884,.097,.07,.058,.07);
  curva(oro,[[.5,.9,.097],[.55,1.1,.09],[.675,1.32,.08]],.006);
  elipse(papel,.61,1.211,.085,.038,.137,.011,-.5);
  for(let i=0;i<3;i++) {
    tabla(i===1?cuero:tinta,.19,.864+i*.068,-.21,.38,.065,.185);
    tabla(oro,.19,.864+i*.068,-.116,.174,.009,.005);
  }
  // Globo sobre pie de nogal y meridiano de latón.
  pieza(new THREE.CylinderGeometry(.12,.15,.046,24),nogal,-.502,.852,0);
  pieza(new THREE.CylinderGeometry(.024,.048,.15,18),oro,-.502,.938,0);
  pieza(new THREE.TorusGeometry(.252,.012,8,48),oro,-.502,1.24,0);
  const mapa=new THREE.MeshStandardMaterial({map:pintar(1024,512,atlas)});
  pieza(new THREE.SphereGeometry(.222,40,28).rotateY(-1.5),mapa,-.502,1.24,0,-.38);
  return montar();
}

export function armilar(nogal:THREE.Material,oro:THREE.Material) {
  const {pieza,torno,elipse,montar}=taller();
  const cobre=new THREE.MeshStandardMaterial({color:'#bd6f37',roughness:.36,metalness:.3});
  torno(nogal,[[0,.01],[.265,.01],[.265,.07],[.225,.1],[.21,.86],[.255,.91],[.27,.962],[0,.962]]);
  torno(oro,[[0,.96],[.17,.96],[.11,1],[.04,1.04],[.073,1.135],[0,1.14]]);
  for(const [radio,rx,ry] of [[.346,0,0],[.31,0,1.24],[.323,1.57,0],[.282,1.05,.72],[.218,.55,-.84]]) {
    pieza(new THREE.TorusGeometry(radio,.011,8,56).rotateX(rx).rotateY(ry),oro,0,1.45,0);
  }
  pieza(new THREE.CylinderGeometry(.009,.009,.82,10),cobre,0,1.45,0,-.4);
  elipse(cobre,0,1.45,0,.097,.097,.097);
  for(const lado of [-1,1]) elipse(oro,lado*.159,1.45+lado*.377,0,.023,.023,.023);
  return montar();
}

export function premio(nogal:THREE.Material,oro:THREE.Material) {
  const {pieza,torno,curva,montar}=taller();
  const bronce=new THREE.MeshStandardMaterial({color:'#ce8341',metalness:.37,roughness:.29});
  pieza(new THREE.BoxGeometry(.78,.89,.56),nogal,0,.46,0);
  for(const y of [.062,.865]) pieza(new THREE.BoxGeometry(.8,.024,.58),oro,0,y,0);
  torno(bronce,[[0,.905],[.17,.905],[.162,.963],[.086,1],[.04,1.08],[.063,1.145],
    [.15,1.201],[.185,1.29],[.21,1.444],[.193,1.444],[.163,1.296],[.126,1.22],[0,1.18]]);
  for(const lado of [-1,1]) curva(oro,[[lado*.18,1.38,0],[lado*.305,1.415,0],
    [lado*.286,1.29,0],[lado*.142,1.205,0]],.018);
  const placa=pintar(768,320,ctx=>{
    ctx.fillStyle='#edcf90';ctx.fillRect(0,0,768,320);
    ctx.strokeStyle='#65401e';ctx.lineWidth=5;ctx.strokeRect(12,12,744,296);
    ctx.fillStyle='#382316';ctx.textAlign='center';
    ctx.font='bold 54px Georgia';ctx.fillText('DIGITAL BUILDERS',384,93);
    ctx.font='bold 70px Georgia';ctx.fillText('ERMES',384,184);
    ctx.font='48px Georgia';ctx.fillText('3.er puesto · 2026',384,263);
  });
  pieza(new THREE.PlaneGeometry(.686,.286),new THREE.MeshBasicMaterial({map:placa}),0,.565,.284);
  const grupo=montar();
  const vidrio=new THREE.Mesh(new THREE.BoxGeometry(.74,.67,.53),
    new THREE.MeshStandardMaterial({color:'#cbfaff',transparent:true,opacity:.105,depthWrite:false}));
  vidrio.position.y=1.24;
  vidrio.add(new THREE.LineSegments(new THREE.EdgesGeometry(vidrio.geometry),
    new THREE.LineBasicMaterial({color:'#ffe5ac',opacity:.58,transparent:true})));
  grupo.add(vidrio);
  return grupo;
}

function mapaEuropa(ctx:Pincel) {
  ctx.fillStyle='#8aada9';ctx.fillRect(0,0,768,960);
  ctx.strokeStyle='#e8deb580';ctx.lineWidth=2;
  for(let i=0;i<960;i+=48) {
    trazo(ctx,[[0,i],[768,i]]);trazo(ctx,[[i,0],[i,960]]);
  }
  ctx.strokeStyle='#866740';ctx.lineWidth=3;
  const xy=([lon,lat]:number[])=>[270+lon*18,808-(lat-35)*26];
  const costas=[
    [[-9.5,43],[-8,44],[-2,43.5],[-1,46],[-5,48.5],[-1,49.5],[1,50],[4,52],[8,54],[9,57],[11,56],[11,54],[15,54],[21,55],[26,60],[31,60],[31,41],[23,40],[24,37],[21,37],[18,42],[13,45],[12,44],[16,42],[18.5,40],[16,41],[16,39],[15,38],[15.5,40],[12,42],[10,44],[8,44],[5,43],[3,43],[3,41],[0,39.5],[-1,38],[-5.6,36],[-9,37],[-8.5,40]],
    [[-5.7,50],[-3,51],[-5,52],[-4,53],[-3,54.5],[-6,56],[-5,58.6],[-3,58.5],[-1.8,57],[-3.4,56],[0,53],[1.7,52],[.9,51]],
    [[-10,51.5],[-10,54],[-7.5,55],[-6,54],[-6.3,52]],
    [[5,58],[6,61],[11,65],[19,67],[24,66],[21,63],[17,60],[13,56],[12,59]],
    [[12.5,38],[15.3,38.2],[15,36.7]],[[8.3,41],[9.6,41.4],[9.4,39],[8.5,39.3]],
    [[-16,32],[-8,35],[-2,35.6],[9,37],[14,34],[26,32]]
  ];
  for(const costa of costas) trazo(ctx,costa.map(xy),'#e3ce9e');
  ctx.strokeStyle='#9c4631';ctx.lineWidth=4;ctx.setLineDash([6,7]);
  const puntos=[[-3.7,40.4],[-.12,51.5],[2.35,48.86],[11.88,45.4]].map(xy);
  trazo(ctx,puntos);ctx.setLineDash([]);
  ctx.font='bold 31px Georgia';
  for(const [i,[x,y]] of puntos.entries()) {
    circulo(ctx,x,y,8);ctx.fillStyle='#9c4631';ctx.fill();
    ctx.fillStyle='#372d21';ctx.fillText(['Madrid','Londres','París','Padua'][i],x+16,y-8);
  }
  rosa(ctx,91,468,68);
  ctx.fillStyle='#183d3b';ctx.fillRect(0,0,768,96);
  ctx.fillStyle=dorado;ctx.textAlign='center';ctx.font='45px Georgia';ctx.fillText('E U R O P A',384,62);
}

function planoTecnico(ctx:Pincel) {
  ctx.fillStyle='#173f54';ctx.fillRect(0,0,768,960);
  ctx.strokeStyle='#b8e4ed30';ctx.lineWidth=2;
  for(let i=0;i<960;i+=32) {
    trazo(ctx,[[0,i],[768,i]]);trazo(ctx,[[i,0],[i,960]]);
  }
  ctx.strokeStyle='#b8e4ed';ctx.lineWidth=3;
  ctx.strokeRect(32,32,704,896);
  ctx.save();ctx.translate(384,427);
  for(const r of [45,95,199,236,288]) circulo(ctx,0,0,r);
  for(let i=0;i<24;i++) {
    ctx.rotate(Math.PI/12);
    trazo(ctx,[[-18,236],[-18,266],[18,266],[18,236]]);
    if(i%4===0) {
      trazo(ctx,[[-17,95],[-28,197]]);trazo(ctx,[[17,95],[28,197]]);
      circulo(ctx,0,218,10);
    }
  }
  ctx.restore();
  trazo(ctx,[[32,806],[736,806]]);
  ctx.font='38px Georgia';ctx.fillStyle='#d9eef0';ctx.textAlign='center';
  ctx.fillText('M E C Á N I C A',384,882);
}

export function lamina(tipo:'mapa'|'plano',nogal:THREE.Material,oro:THREE.Material) {
  const {pieza,montar}=taller();
  const mapa=pintar(768,960,tipo==='mapa'?mapaEuropa:planoTecnico);
  pieza(new THREE.BoxGeometry(1.086,1.346,.036),nogal,0,0,0);
  pieza(new THREE.BoxGeometry(1.045,1.305,.025),oro,0,0,.019);
  pieza(new THREE.PlaneGeometry(1.02,1.275),new THREE.MeshBasicMaterial({map:mapa}),0,0,.034);
  return montar();
}
