import * as THREE from 'three';

// Agrupar por tramos cortos mantiene el descarte por campo de visión.
function agruparCajas(escena: THREE.Scene) {
  const lotes = new Map<string, THREE.Mesh<THREE.BoxGeometry, THREE.Material>[]>();
  for (const pieza of escena.children) {
    if (!(pieza instanceof THREE.Mesh) || pieza.isInstancedMesh || pieza.children.length ||
        !(pieza.geometry instanceof THREE.BoxGeometry) || Array.isArray(pieza.material) ||
        pieza.material.transparent || pieza.material.map) continue;
    const clave = [pieza.material.id, pieza.castShadow, pieza.receiveShadow,
      Math.floor(pieza.position.z / 3), Math.sign(pieza.position.x)].join('/');
    if (!lotes.has(clave)) lotes.set(clave, []);
    lotes.get(clave)!.push(pieza);
  }
  const unidad = new THREE.BoxGeometry();
  for (const piezas of lotes.values()) {
    if (piezas.length < 3) continue;
    const [primera] = piezas;
    const lote = new THREE.InstancedMesh(unidad, primera.material, piezas.length);
    lote.castShadow = primera.castShadow;
    lote.receiveShadow = primera.receiveShadow;
    piezas.forEach((pieza, i) => {
      const {width, height, depth} = pieza.geometry.parameters;
      pieza.updateMatrix();
      lote.setMatrixAt(i, pieza.matrix.scale(new THREE.Vector3(width, height, depth)));
      escena.remove(pieza);
    });
    escena.add(lote);
  }
}

// Mantener constante el número de luces evita recompilar materiales al cruzar puertas.
function lucesCercanas(luces: THREE.Light[], cantidad: number) {
  return (z: number) => {
    luces.sort((a,b) => Math.abs(a.position.z-z) - Math.abs(b.position.z-z));
    luces.forEach((luz,i) => { luz.visible = i < cantidad; });
  };
}

export function prepararGaleria(escena: THREE.Scene, sol: THREE.DirectionalLight, piso: number,
                                moviles: THREE.Object3D[]) {
  agruparCajas(escena);
  const focos = lucesCercanas(escena.children.filter(o => o instanceof THREE.SpotLight), 5);
  const puntos = lucesCercanas(escena.children.filter(o => o instanceof THREE.PointLight), 3);
  escena.updateMatrixWorld(true);
  const bloques: {objeto: THREE.Object3D; min: number; max: number}[] = [];
  for (const objeto of escena.children) {
    if (moviles.includes(objeto) || objeto instanceof THREE.Light || objeto === sol.target) continue;
    const caja = new THREE.Box3().setFromObject(objeto);
    if (caja.isEmpty()) continue;
    objeto.traverse(pieza => { pieza.matrixAutoUpdate = false; });
    // Conservar la arquitectura al fondo de la sucesión de arcos.
    if (caja.min.x <= 1.45 && caja.max.x >= -1.45) continue;
    bloques.push({objeto, min: caja.min.z, max: caja.max.z});
  }

  // La fuente mantiene la misma dirección. La sombra solo cambia al desplazar
  // su área de cobertura, con margen suficiente para la sala que se está viendo.
  sol.shadow.autoUpdate = false;
  let centro = Infinity;
  return (z: number) => {
    focos(z);
    puntos(z);
    if (Math.abs(z-centro) < 2.5) return;
    centro = Math.round(z / 4) * 4;
    for (const {objeto,min,max} of bloques) {
      objeto.visible = min <= centro+10 && max >= centro-10;
    }
    sol.position.set(5,10,centro+3.4);
    sol.target.position.set(0,piso,centro);
    sol.shadow.needsUpdate = true;
  };
}
