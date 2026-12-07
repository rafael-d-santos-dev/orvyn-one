import * as THREE from 'three';
import { createSweptCurveGeometry } from '../geometryUtils';
import type { OrvynMaterials } from '../materials';

export interface HeadbandBuildResult {
  group: THREE.Group;
  leftEndPos: THREE.Vector3;
  rightEndPos: THREE.Vector3;
  leftEndTangent: THREE.Vector3;
  rightEndTangent: THREE.Vector3;
  geometries: THREE.BufferGeometry[];
}

export function createHeadband(materials: OrvynMaterials): HeadbandBuildResult {
  const group = new THREE.Group();
  group.name = 'Headband';
  const geometries: THREE.BufferGeometry[] = [];

  // Refined flagship architectural crown silhouette (1 unit = 10 cm)
  const archPoints = [
    new THREE.Vector3(-0.748, 0.235, 0),
    new THREE.Vector3(-0.772, 0.495, 0),
    new THREE.Vector3(-0.625, 0.805, 0),
    new THREE.Vector3(-0.34, 0.998, 0),
    new THREE.Vector3(0.0, 1.052, 0),
    new THREE.Vector3(0.34, 0.998, 0),
    new THREE.Vector3(0.625, 0.805, 0),
    new THREE.Vector3(0.772, 0.495, 0),
    new THREE.Vector3(0.748, 0.235, 0),
  ];

  const archCurve = new THREE.CatmullRomCurve3(archPoints, false, 'catmullrom', 0.42);
  const initialNormal = new THREE.Vector3(-1, 0, 0);

  // 1. Matte graphite outer structural monocoque (stops cleanly at titanium temple sleeves)
  const outerPoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const t = 0.082 + (i / 28) * 0.836;
    outerPoints.push(archCurve.getPointAt(t));
  }
  const outerCurve = new THREE.CatmullRomCurve3(outerPoints);
  const oTan = outerCurve.getTangentAt(0);
  const oInitNormal = new THREE.Vector3(-oTan.y, oTan.x, 0).normalize();

  const outerGeo = createSweptCurveGeometry(
    outerCurve,
    72,
    28,
    (t, angle) => {
      const crownFactor = Math.pow(Math.sin(Math.PI * t), 0.72);
      const halfW = 0.106 + 0.056 * crownFactor;
      const topH = 0.032 + 0.014 * crownFactor;
      const bottomH = 0.011;

      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const sSin = Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.74);
      const sCos = Math.sign(cosA) * Math.pow(Math.abs(cosA), 0.86);

      // Subtle architectural shoulder bevel near front/rear edges
      const edgeDrop = cosA > 0.15 ? -0.004 * Math.pow(Math.abs(sinA), 3) : 0;
      const normalOffset = (sCos >= 0 ? sCos * topH : sCos * bottomH) + edgeDrop;
      const binormalOffset = sSin * halfW;

      return { normalOffset, binormalOffset };
    },
    oInitNormal,
    true
  );
  geometries.push(outerGeo);
  const outerMesh = new THREE.Mesh(outerGeo, materials.matteGraphite);
  outerMesh.name = 'HeadbandOuterShell';
  outerMesh.castShadow = true;
  outerMesh.receiveShadow = true;
  group.add(outerMesh);

  // 2. Exposed brushed titanium internal spring-steel chassis rail (visible reveal seam)
  const railPoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = 0.07 + (i / 24) * 0.86;
    railPoints.push(archCurve.getPointAt(t));
  }
  const railCurve = new THREE.CatmullRomCurve3(railPoints);
  const rTan = railCurve.getTangentAt(0);
  const rInitNormal = new THREE.Vector3(-rTan.y, rTan.x, 0).normalize();

  const railGeo = createSweptCurveGeometry(
    railCurve,
    56,
    18,
    (t, angle) => {
      const crownFactor = Math.pow(Math.sin(Math.PI * t), 0.72);
      const halfW = 0.104 + 0.055 * crownFactor;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      // Thin crisp titanium rail sandwiched between graphite shell and leather cushion
      const normalOffset = -0.010 + cosA * 0.0055;
      const binormalOffset = Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.78) * halfW;
      return { normalOffset, binormalOffset };
    },
    rInitNormal,
    true
  );
  geometries.push(railGeo);
  const railMesh = new THREE.Mesh(railGeo, materials.structuralMetal);
  railMesh.name = 'HeadbandTitaniumRail';
  railMesh.castShadow = true;
  group.add(railMesh);

  // 3. Recessed central brushed titanium crown inlay strip
  const spinePoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = 0.18 + (i / 16) * 0.64;
    spinePoints.push(archCurve.getPointAt(t));
  }
  const spineCurve = new THREE.CatmullRomCurve3(spinePoints);
  const sTan = spineCurve.getTangentAt(0);
  const sInitNormal = new THREE.Vector3(-sTan.y, sTan.x, 0).normalize();

  const spineGeo = createSweptCurveGeometry(
    spineCurve,
    40,
    12,
    (t, angle) => {
      const taper = Math.sin(Math.PI * t);
      const halfW = 0.008 + 0.009 * taper;
      const globalT = 0.18 + t * 0.64;
      const crownFactor = Math.pow(Math.sin(Math.PI * globalT), 0.72);
      const topSurface = 0.032 + 0.014 * crownFactor;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      return {
        normalOffset: topSurface - 0.001 + cosA * 0.003,
        binormalOffset: sinA * halfW,
      };
    },
    sInitNormal,
    true
  );
  geometries.push(spineGeo);
  const spineMesh = new THREE.Mesh(spineGeo, materials.polishedTitaniumChamfer);
  group.add(spineMesh);

  // 4. Sculpted twin-lobe soft black leather comfort cushion (central pressure-relief channel)
  const cushionPoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = 0.10 + (i / 24) * 0.80;
    cushionPoints.push(archCurve.getPointAt(t));
  }
  const cushionCurve = new THREE.CatmullRomCurve3(cushionPoints);
  const cTan = cushionCurve.getTangentAt(0);
  const cInitNormal = new THREE.Vector3(-cTan.y, cTan.x, 0).normalize();

  const cushionGeo = createSweptCurveGeometry(
    cushionCurve,
    60,
    28,
    (t, angle) => {
      const fullness = Math.pow(Math.sin(Math.PI * t), 0.85);
      const halfW = 0.088 + 0.056 * fullness;
      const depth = 0.018 + 0.062 * fullness;

      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      // Gentle ergonomic cranial relief channel along z=0 on the underside
      const reliefValley =
        cosA < -0.15 ? 0.011 * fullness * Math.exp(-Math.pow(sinA * 3.4, 2)) : 0;

      const normalOffset =
        cosA >= 0
          ? -0.012 + cosA * 0.006
          : -0.012 + cosA * depth + reliefValley;
      const binormalOffset = sinA * halfW * (cosA < 0 ? 0.97 : 0.88);
      return { normalOffset, binormalOffset };
    },
    cInitNormal,
    true
  );
  geometries.push(cushionGeo);
  const cushionMesh = new THREE.Mesh(cushionGeo, materials.softBlackLeather);
  cushionMesh.name = 'HeadbandLeatherCushion';
  cushionMesh.castShadow = true;
  cushionMesh.receiveShadow = true;
  group.add(cushionMesh);

  // 5. Tapered brushed-titanium temple sleeves sheathing both headband ends seamlessly
  const buildTempleSleeve = (tStart: number, tEnd: number, side: -1 | 1) => {
    const sleevePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = THREE.MathUtils.lerp(tStart, tEnd, i / 10);
      sleevePts.push(archCurve.getPointAt(t));
    }
    const sleeveCurve = new THREE.CatmullRomCurve3(sleevePts);
    const slTan = sleeveCurve.getTangentAt(0);
    const slInitNormal = new THREE.Vector3(-slTan.y, slTan.x, 0).normalize();

    const sleeveGeo = createSweptCurveGeometry(
      sleeveCurve,
      20,
      24,
      (t, angle) => {
        // u = 0 at outer open mouth, u = 1 where sleeve meets graphite arch
        const u = side === -1 ? t : 1 - t;
        const flare = THREE.MathUtils.lerp(0.88, 1.03, Math.pow(u, 0.7));
        const halfW = 0.104 * flare;
        const topH = 0.031 * flare;
        const bottomH = 0.024 * flare;

        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const sSin = Math.sign(sinA) * Math.pow(Math.abs(sinA), 0.72);
        const sCos = Math.sign(cosA) * Math.pow(Math.abs(cosA), 0.82);

        return {
          normalOffset: sCos >= 0 ? sCos * topH : sCos * bottomH,
          binormalOffset: sSin * halfW,
        };
      },
      slInitNormal,
      true
    );
    geometries.push(sleeveGeo);

    const sleeveMesh = new THREE.Mesh(sleeveGeo, materials.structuralMetal);
    sleeveMesh.name = side === -1 ? 'TempleSleeve_Left' : 'TempleSleeve_Right';
    sleeveMesh.castShadow = true;
    sleeveMesh.receiveShadow = true;
    group.add(sleeveMesh);

    // Recessed dark-graphite wiper collar at the lower mouth of the sleeve
    const mouthPos = archCurve.getPointAt(side === -1 ? 0 : 1);
    const mouthTan = archCurve.getTangentAt(side === -1 ? 0 : 1).normalize();
    const exitDir = side === -1 ? mouthTan.clone().negate() : mouthTan.clone();

    const wiperShape = new THREE.Shape();
    const ww = 0.076;
    const wh = 0.022;
    const wr = 0.015;
    wiperShape.moveTo(-ww + wr, -wh);
    wiperShape.lineTo(ww - wr, -wh);
    wiperShape.quadraticCurveTo(ww, -wh, ww, -wh + wr);
    wiperShape.lineTo(ww, wh - wr);
    wiperShape.quadraticCurveTo(ww, wh, ww - wr, wh);
    wiperShape.lineTo(-ww + wr, wh);
    wiperShape.quadraticCurveTo(-ww, wh, -ww, wh - wr);
    wiperShape.lineTo(-ww, -wh + wr);
    wiperShape.quadraticCurveTo(-ww, -wh, -ww + wr, -wh);

    const wiperGeo = new THREE.ExtrudeGeometry(wiperShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
      curveSegments: 10,
    });
    wiperGeo.center();
    geometries.push(wiperGeo);

    const wiperGroup = new THREE.Group();
    wiperGroup.position.copy(mouthPos).addScaledVector(exitDir, 0.004);
    wiperGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), exitDir);
    wiperGroup.rotateZ(Math.PI / 2);

    const wiperMesh = new THREE.Mesh(wiperGeo, materials.recessedDarkSurface);
    wiperGroup.add(wiperMesh);

    // Subtle crimson micro-index line recessed on outer temple collar
    const dotGeo = new THREE.BoxGeometry(0.004, 0.024, 0.006);
    geometries.push(dotGeo);
    const dotMesh = new THREE.Mesh(dotGeo, materials.emissiveRedAccent);
    dotMesh.position.set(0, -side * 0.027, -0.018);
    wiperGroup.add(dotMesh);

    group.add(wiperGroup);
  };

  buildTempleSleeve(0.0, 0.095, -1);
  buildTempleSleeve(0.905, 1.0, 1);

  const leftEndPos = archCurve.getPointAt(0);
  const rightEndPos = archCurve.getPointAt(1);
  const leftEndTangent = archCurve.getTangentAt(0).normalize();
  const rightEndTangent = archCurve.getTangentAt(1).normalize();

  return {
    group,
    leftEndPos,
    rightEndPos,
    leftEndTangent,
    rightEndTangent,
    geometries,
  };
}
