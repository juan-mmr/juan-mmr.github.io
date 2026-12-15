import * as THREE from 'three';

export function tejido() {
  const size=128, datos=new Uint8Array(size*size*4);
  for(let i=0;i<size*size;i++) {
    const x=i%size,y=Math.floor(i/size);
    const fibra=126+45*Math.cos(Math.PI*x/2)+27*Math.sin(Math.PI*y/2)+14*Math.sin(i*17);
    datos.set([fibra,fibra,fibra,255],4*i);
  }
  const mapa=new THREE.DataTexture(datos,size,size);
  mapa.wrapS=mapa.wrapT=THREE.RepeatWrapping;
  mapa.generateMipmaps=true;
  mapa.minFilter=THREE.LinearMipmapLinearFilter;
  mapa.magFilter=THREE.LinearFilter;
  mapa.repeat.set(4,8);
  mapa.needsUpdate=true;
  return mapa;
}

export function cortinaje(largo:number,color:string,oro:THREE.Material,trama:THREE.Texture) {
  const grupo=new THREE.Group();
  const pana=new THREE.MeshPhysicalMaterial({color,sheen:.65,sheenColor:'#b99a7c',sheenRoughness:.83,
    roughness:.92,bumpMap:trama,bumpScale:.0018,side:THREE.DoubleSide});
  const pliegues=new THREE.PlaneGeometry(1,1,52,36);
  const pos=pliegues.getAttribute('position');
  for(let i=0;i<pos.count;i++) {
    const u=pos.getX(i)+.5,v=.5-pos.getY(i);
    const nudo=Math.exp(-((v-.67)**2)/.008);
    const ancho=.31+.23*(1-v)**3-.18*nudo;
    pos.setXYZ(i,.06+u*ancho+.045*Math.sin(v*Math.PI*2),
      3.235-v*2.88+.045*v**6*Math.cos(8*Math.PI*u),
      .098+(.052-.032*nudo)*Math.sin(10*Math.PI*u)+.11*Math.sin(v*Math.PI*1.6)**2);
  }
  pliegues.computeVertexNormals();
  for(const lado of [-1,1]) {
    const tela=new THREE.Mesh(pliegues,pana);
    tela.scale.x=-lado;
    tela.position.x=lado*largo/2;
    grupo.add(tela);
    const cinta=new THREE.Mesh(new THREE.TorusGeometry(.098,.015,8,24),oro);
    cinta.rotation.x=Math.PI/2;
    cinta.position.set(lado*(largo/2-.09),1.305,.11);
    grupo.add(cinta);
    const borla=new THREE.Mesh(new THREE.CylinderGeometry(.017,.044,.135,12),oro);
    borla.position.set(cinta.position.x-lado*.045,1.22,.202);
    grupo.add(borla);
  }
  const barra=new THREE.Mesh(new THREE.CylinderGeometry(.019,.019,largo,12),oro);
  barra.rotation.z=Math.PI/2;
  barra.position.set(0,3.246,.112);
  grupo.add(barra);
  // Guirnalda superior recogida en cada montante, por encima de los marcos.
  const dosel=new THREE.PlaneGeometry(1,1,180,10);
  const p=dosel.getAttribute('position');
  for(let i=0;i<p.count;i++) {
    const u=p.getX(i)+.5,v=.5-p.getY(i),caida=Math.sin(u*Math.PI*5)**2;
    p.setXYZ(i,(u-.5)*largo,3.23-v*(.062+.17*caida),.1+.025*Math.cos(16*v+9*caida));
  }
  dosel.computeVertexNormals();
  grupo.add(new THREE.Mesh(dosel,pana));
  return grupo;
}

// Dos hileras de árboles a distinta distancia del muro para generar paralaje.
export function jardinExterior(largo:number,azar:()=>number) {
  const jardin=new THREE.Group();
  const cantidad=Math.ceil(largo*1.6);
  const troncos=new THREE.InstancedMesh(new THREE.CylinderGeometry(.033,.073,1,7),
    new THREE.MeshStandardMaterial({color:'#69543d'}),cantidad);
  const hojas=new THREE.IcosahedronGeometry(1,1);
  const vertices=hojas.getAttribute('position');
  for(let i=0;i<vertices.count;i++) {
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
    const r=1+.13*Math.cos(x*13+y*23+z*16);
    vertices.setXYZ(i,x*r,y*r,z*r);
  }
  const copas=new THREE.InstancedMesh(hojas,
    new THREE.MeshStandardMaterial({roughness:1,emissive:'#1c2712'}),cantidad*14);
  const molde=new THREE.Object3D();
  const colores=['#537942','#678b47','#92a85b','#385f3b','#b0bc6c'];
  for(let i=0;i<cantidad;i++) {
    const z=(i+.25+azar()*.5)*largo/cantidad-largo/2;
    const cipres=i%3===0;
    const x=.95+azar()*.46+(i%2)*1.25;
    const alto=2.57+azar()*.76+(cipres ? .43:0)+x*.45;
    molde.position.set(x,alto*.405,z);
    molde.scale.set(1,alto*.81,1);
    molde.updateMatrix();
    troncos.setMatrixAt(i,molde.matrix);
    for(let k=0;k<14;k++) {
      const t=k/14,a=k*2.4,r=cipres ? .1:.42*Math.sqrt(1-t);
      molde.position.set(x+r*Math.cos(a),alto-(1-t)*(cipres?1.9:.77),z+r*Math.sin(a));
      const b=cipres ? .085+.19*(1-t):.21+azar()*.19;
      molde.scale.set(b,cipres ? .42:b,b);
      molde.updateMatrix();
      copas.setMatrixAt(i*14+k,molde.matrix);
      copas.setColorAt(i*14+k,new THREE.Color(colores[cipres?3:Math.floor(azar()*5)]).multiplyScalar(.7+t*.62));
    }
  }
  jardin.add(troncos,copas);
  return jardin;
}

// Fresnel y brillo de los ventanales sobre las caras del vidrio.
export function vidrio() {
  return new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 vista;
      varying vec3 normalMundo;
      void main(){
        vec4 mundo=modelMatrix*vec4(position,1.);
        vista=cameraPosition-mundo.xyz;
        normalMundo=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*mundo;
      }`,
    fragmentShader:`
      varying vec3 vista;
      varying vec3 normalMundo;
      void main(){
        vec3 v=normalize(vista),n=normalize(normalMundo);
        float f=pow(1.-abs(dot(v,n)),3.);
        vec3 r=reflect(-v,n);
        float ventana=smoothstep(.15,.55,r.y)*(1.-smoothstep(.62,.85,r.y));
        float luz=ventana*smoothstep(.06,.12,abs(sin(13.*atan(r.x,r.z))));
        gl_FragColor=vec4(vec3(.71,.89,1.),.036+.22*f+.135*luz);
        #include <colorspace_fragment>
      }`
  });
}

