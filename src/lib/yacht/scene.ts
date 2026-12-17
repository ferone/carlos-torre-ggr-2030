import type { BrandImage, Surface } from './surface';
import * as THREE from 'three';
import {
  buildComplexYacht,
  createGenoaBrandingTexture,
  createHullBrandingTexture,
  createSailBrandingTexture,
  createTwilightEnvTexture,
  type LogoRenderOptions,
  type YachtModelId,
} from '../yachtGeometry';
import { BoatMotion } from './boatMotion';
import {
  OceanWaveField,
  SEA_MOODS,
  cloneSeaMood,
  createOceanSurface,
  createNoiseLattice,
  createSkyDome,
  lerpSeaMood,
  type SeaMoodId,
} from './ocean';
import { SprayParticles } from './spray';
import { designs } from './lines';
import { linesPlan, smooth } from './film';
import { RUN_TIME, type Orbit } from './timeline';

export interface Paint {
  name: string;
  logo: BrandImage | null;
  genoa: BrandImage | null;
  options: LogoRenderOptions;
  swatch: { hex: string; cove: string };
  basque: boolean;
}

const SUN = {
  dawn: new THREE.Vector3(-0.84, 0.124, -0.55).normalize(),
  daylight: new THREE.Vector3(-0.52, 0.83, 0.37).normalize(),
  sunset: new THREE.Vector3(-0.09, 0.076, -0.99).normalize(),
  storm: new THREE.Vector3(0.58, 0.29, -0.68).normalize(),
  drydock: new THREE.Vector3(0.48, 0.82, 0.39).normalize(),
};

export interface View {
  orbit: Orbit;
  progress: number;
  explode: number;
  cut: number;
  mood: SeaMoodId;
  time: number;
  delta: number;
  snap?: boolean;
}

export function createScene(
  canvas: Surface,
  model: YachtModelId,
  paint: Paint,
  highQuality: boolean,
  film = false,
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: highQuality,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = highQuality;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setClearColor(0x0d2435);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.065, 4000);
  const fog = new THREE.FogExp2(0x0d2435, 0.013);
  scene.fog = fog;
  const env = createTwilightEnvTexture(renderer);
  scene.environment = env;
  scene.environmentIntensity = 0.76;
  const hemi = new THREE.HemisphereLight(0xfffaff, 0x59748b, 1.3);
  const sun = new THREE.DirectionalLight(0xffebc8, 3);
  sun.castShadow = highQuality;
  sun.shadow.mapSize.setScalar(Math.min(film ? 3072 : 2048, renderer.capabilities.maxTextureSize));
  // Hull, mast and deck move together. On lightweight profiles sample moving
  // shadows at a lower rate, and reveal camera movements at the full frame rate.
  renderer.shadowMap.autoUpdate = false;
  let lastShadow = -Infinity,
    lastProgress = -1;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 15, bottom: -5, near: 1, far: 65 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0002;
  sun.shadow.normalBias = 0.018;
  const fill = new THREE.DirectionalLight(0xfff5df, 1.4);
  fill.position.set(6, 9, 13);
  const rim = new THREE.DirectionalLight(0xbde3ff, 1.25);
  rim.position.set(-8, 6, -9);
  const interiorFill = new THREE.PointLight(0xffe6c1, 2.1, 14);
  interiorFill.position.set(0.4, 2.8, 0.3);
  scene.add(hemi, sun, fill, rim, interiorFill);

  const label = paint.basque ? 'EUSKADI' : 'CARLOS TORRE';
  const subtitle = paint.basque ? 'EUSKADI · 2030' : 'GGR · 2030';
  const activeJib = (p: Paint) => (p.options.layout === 'concept' ? p.genoa : null);
  const detail = highQuality && renderer.capabilities.maxTextureSize >= 4096;
  const built = buildComplexYacht(
    model,
    paint.name,
    paint.swatch.hex,
    paint.swatch.cove,
    paint.logo,
    paint.options,
    activeJib(paint),
    { defaultLabel: label, sailSubtitle: subtitle },
    detail,
  );
  const yacht = new THREE.Group();
  yacht.rotation.order = 'YZX';
  yacht.add(
    built.hullGroup,
    built.interiorLinerGroup,
    built.deckGroup,
    built.hardwareGroup,
    built.steeringGroup,
    built.rigGroup,
    built.sailsGroup,
  );
  scene.add(yacht);
  const plan = linesPlan(model);
  const grid = new THREE.GridHelper(80, 80, 0xe06f49, 0x477089);
  grid.position.y = built.keelBottomY - 0.055;
  grid.material.transparent = true;
  const gridFine = new THREE.GridHelper(26, 104, 0x4d7180, 0x345169);
  gridFine.position.y = grid.position.y - 0.005;
  gridFine.material.transparent = true;
  scene.add(plan.lines, grid, gridFine);
  let spraySeed = 20;
  const rndSpray = () => (spraySeed = (spraySeed * 16807) % 2147483647) / 2147483647;
  const field = new OceanWaveField();
  const noise = createNoiseLattice();
  const ocean = createOceanSurface(field, built.waterline, designs[model], noise);
  const hullPaint = new THREE.Color(paint.swatch.hex);
  const sky = createSkyDome(noise);
  const spray = new SprayParticles(highQuality ? 700 : 260, rndSpray);
  scene.add(sky.mesh, ocean.mesh, spray.points);
  const motion = new BoatMotion(built.waterHalfLength, built.waterHalfBeam);
  const mood = cloneSeaMood(SEA_MOODS[film ? 'dawn' : 'daylight']);
  const sunDir = SUN[film ? 'dawn' : 'daylight'].clone();
  const { underwater, tiller, vane } = built.steeringParts;
  const tillerBase = tiller.position.clone(),
    vaneX = vane.position.x;
  const fitOut = built.interiorLinerGroup.getObjectByName('fit-out')!;
  const starboardBerth = fitOut.getObjectByName('starboard-quarter')!;
  const skins = built.hullGroup.children.slice(0, 2) as THREE.Mesh[];
  const lookCenter = new THREE.Vector3();
  const origin = new THREE.Vector3(),
    velocity = new THREE.Vector3(),
    wind = new THREE.Vector3();
  const sunPosition = new THREE.Vector3();
  let travel = 0,
    dock = 0,
    lastCut = false;
  let seed = 330;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const maps = [
    built.hullExteriorMat,
    built.mainSailStbdMat,
    built.mainSailPortMat,
    built.genoaStbdMat,
    built.genoaPortMat,
  ];
  let appliedPaint = paint;
  function repaint(next: Paint) {
    const { name, options, swatch, logo } = next;
    const prior = appliedPaint;
    hullPaint.set(swatch.hex);
    const replace = (n: number, map: THREE.Texture) => {
      const old = maps[n].map!;
      const index = built.disposables.textures.indexOf(old);
      if (index !== -1) built.disposables.textures[index] = map;
      else built.disposables.textures.push(map);
      maps[n].map = map;
      old.dispose();
    };
    const newScale = options.scale !== prior.options.scale;
    const layout = options.layout !== prior.options.layout;
    const logoChanged = !!logo || !!prior.logo;
    const artChange =
      logoChanged ||
      layout ||
      name !== prior.name ||
      options.showNameWithLogo !== prior.options.showNameWithLogo;
    const trim = swatch.cove !== prior.swatch.cove;
    if (artChange || trim || swatch.hex !== prior.swatch.hex || newScale)
      replace(
        0,
        createHullBrandingTexture(
          name,
          swatch.hex,
          swatch.cove,
          logo,
          options,
          label,
          undefined,
          undefined,
          detail,
        ),
      );
    if (artChange || (trim && options.layout === 'concept') || newScale)
      [built.mainSailMeta.stbdTri, built.mainSailMeta.portTri].forEach((uv, i) =>
        replace(
          1 + i,
          createSailBrandingTexture(name, swatch.cove, uv, logo, options, subtitle, label, detail),
        ),
      );
    if (trim || activeJib(next) || activeJib(prior))
      [built.genoaMeta.stbdTri, built.genoaMeta.portTri].forEach((uv, i) =>
        replace(3 + i, createGenoaBrandingTexture(swatch.cove, uv, activeJib(next), options.scale, detail)),
      );
    built.lowPower.refresh();
    appliedPaint = next;
  }

  let economy = false,
    basic = false;
  function resize(w: number, h: number) {
    basic = !film && Math.max(w, h) <= 960;
    economy = !film && Math.max(w, h) <= 1280;
    const lite = !film && Math.max(w, h) <= 640;
    built.lowPower.toggle(lite);
    ocean.economy(economy, lite);
    sky.economy(economy);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function render(view: View) {
    const { time, delta: dt, progress: p, explode, cut, orbit } = view;
    const s = p * RUN_TIME;
    const ease = view.snap ? 1 : 1 - Math.exp(-dt * 3);
    const target = SEA_MOODS[view.mood];
    lerpSeaMood(mood, target, ease);
    dock += ((view.mood === 'drydock' ? 1 : 0) - dock) * ease;
    const deck = smooth(s, 11.1, 14.95);
    const hardware = smooth(s, 14.95, 16.9);
    const steering = smooth(s, 17.1, 19.5);
    const rig = smooth(s, 20.1, 23.5);
    const sails = smooth(s, 23.6, 27.55);
    const water = smooth(s, 27.85, 29.8) * (1 - explode) * (1 - cut) * (1 - dock);
    const reef = water * smooth(mood.seaState, 1.08, 1.9);
    plan.update(p);
    const shell = smooth(s, 2.85, 5.1);
    built.hullGroup.visible = shell > 0.001;
    for (const mesh of skins) {
      const triangles = mesh.geometry.index!.count / 3;
      mesh.geometry.setDrawRange(0, 3 * Math.floor(triangles * shell));
    }
    built.hullGroup.children[2].visible = shell > 0.95;
    const open = cut > 0.04 || (s >= 5.12 && s < 10.95);
    // Slide the near shell into place after the interior is installed.
    skins[0].position.z = s >= 10.95 && s < 12.5 ? (1 - smooth(s, 10.95, 12.5)) * 2.45 : 0;
    if (open !== lastCut) {
      built.setCutaway(open);
      lastCut = open;
    }
    built.interiorLinerGroup.visible = s >= 5.12 && (deck < 1 || explode > 0.01 || open);
    fitOut.visible = s > 6.05;
    starboardBerth.visible = !open;
    fitOut.position.y = (1 - smooth(s, 6.05, 8.35)) * 3.25;
    built.deckGroup.visible = deck > 0.001;
    built.deckGroup.position.y = (1 - deck) * 6.8 + explode * 2.35;
    built.hardwareGroup.visible = hardware > 0.001 && cut < 0.55;
    built.hardwareGroup.position.y = (1 - hardware) * 5.85 + explode * 4.05 + cut * 2.2;
    built.steeringGroup.visible = steering > 0.001;
    underwater.position.set(-explode * 1.8, -(1 - steering) * 3.2, 0);
    tiller.position.copy(tillerBase);
    tiller.position.y += (1 - steering) * 3.9 + explode * 2.2;
    tiller.position.x -= explode * 1.2;
    vane.position.x = vaneX - (1 - steering) * 4.8 - explode * 2.6;
    built.rigGroup.visible = rig > 0.001 && cut < 0.55;
    built.rigGroup.position.y = (1 - rig) * 9.6 + explode * 5.2 + cut * 3.2;
    built.sailsGroup.visible = sails > 0.001 && cut < 0.35;
    built.sailsGroup.position.set(0, explode * 5.2 + cut * 3.2, explode * 2.4);
    grid.visible = gridFine.visible = water < 0.999;
    grid.material.opacity = 0.38 * (1 - water);
    gridFine.material.opacity = 0.2 * (1 - water);

    // Keep the key light, sky disc and water highlights on the same vector.
    sunPosition.copy(SUN.drydock).lerp(SUN[view.mood], water).normalize();
    sunDir.lerp(sunPosition, ease).normalize();
    sun.position.copy(sunDir).multiplyScalar(27);
    sun.color.copy(mood.sun);
    built.lowPower.light(sunDir, mood.sun);
    // Subdue hard light and warm reflections beneath the storm front.
    const overcast = water * smooth(mood.cloud, 0.53, 0.85);
    scene.environmentIntensity = 0.76 - 0.28 * overcast;
    sun.intensity = 3.6 - water * mood.cloud * 1.96 - 0.95 * overcast;
    hemi.color.set(0xfffaff).lerp(mood.skyHorizon, 0.35 * water);
    hemi.intensity = 1.6 - 0.42 * water;
    rim.intensity = 1.45 - water * 1.15;
    fill.intensity = 1.04 + water * (1.15 - mood.cloud) - 0.55 * overcast;
    fill.color.set(0xfff5df).lerp(mood.skyHorizon, 0.5 * water);
    interiorFill.intensity = (1 - water) * 2.1 + cut * 2.9;
    fog.color.set(0x0d2435).lerp(mood.skyHorizon, water);
    fog.density = THREE.MathUtils.lerp(0.013, mood.fogDensity, water);
    const speed = mood.speed * water;
    travel += speed * dt;
    field.update(time, travel, mood.seaState * water);
    const st = motion.update(dt, time, field, mood.heelDeg, mood.gust);
    yacht.position.y = water * (built.floatOffset + st.heave - 0.07);
    yacht.rotation.set((st.roll - st.heel) * water, st.yaw * water, st.pitch * water);
    if (built.rigGroup.visible || built.steeringGroup.visible)
      built.animate({
        time,
        travel,
        trim: 0.28 + 0.04 * Math.sin(time * 0.21),
        jibTrim: 0.22,
        twist: 0.13 + 0.08 * (st.gust - 1),
        flutter: (0.12 + mood.flutter * water) * (0.6 + 0.4 * st.gust),
        luff: Math.max(0, 0.95 - st.gust) * 2.2 * water,
        power: (0.56 + 0.44 * water) * (0.92 + 0.08 * st.gust),
        hoist: sails,
        reef,
        lee: -1,
        rudder: THREE.MathUtils.clamp(-st.yawRate * 3.5, -0.35, 0.35) * water,
        apparentWind: -0.8 + 0.06 * Math.sin(time * 0.7),
        gust: st.gust,
        showSheets: explode < 0.05 && cut < 0.05,
      });
    ocean.mesh.visible = water > 0.001;
    ocean.mesh.position.y = (1 - water) * (built.keelBottomY - 0.6);
    yacht.updateMatrix();
    ocean.update(field, {
      vessel: yacht.matrix,
      hullPaint,
      reef,
      time,
      travel,
      opacity: water,
      boatYaw: st.yaw * water,
      wakeStrength: water * (0.75 + 0.25 * st.gust),
      mood,
      sunDir,
    });
    if (water > 0.68 && dt > 0) {
      // Finer windblown droplets in the wide shots. Keep a reduced budget
      // on Lite and Eco where a splash occupies only a few screen pixels.
      const flux = (economy ? 64 : 168) + st.bowImpact * (economy ? 1120 : 2100) * mood.seaState;
      const count = Math.floor(dt * flux + rnd());
      for (let k = 0; k < count; k++) {
        const side = rnd() < 0.5 ? -1 : 1;
        const x = built.waterline.xMax - 0.16 - rnd() * 0.8;
        origin.set(x, -0.1, side * (built.waterline.halfBreadths[21] + 0.16)).applyMatrix4(yacht.matrix);
        const surfaceY = field.heightAt(origin.x, origin.z);
        // Emit at the bow-wave contact, never from a stem clear of the water.
        if (origin.y - surfaceY > 0.38) continue;
        origin.y = surfaceY + 0.07;
        velocity.set(0.12 + rnd(), 0.64 + rnd() * 1.7 + 2.6 * st.bowImpact, side * (0.83 + rnd() * 2.2));
        spray.emit(origin, velocity, 0.63);
      }
    }
    wind.set(-speed - 3.2 * st.gust, 0, -2.6 * st.gust);
    spray.update(dt, wind, -1.7);
    const { theta, phi, targetX, targetY, targetZ } = orbit;
    const radius = orbit.radius * Math.max(1, 0.95 / camera.aspect);
    const lift = water * (built.floatOffset + st.heave * 0.48);
    lookCenter.set(targetX, targetY + lift, targetZ);
    camera.position.setFromSphericalCoords(radius, phi, theta).add(lookCenter);
    camera.lookAt(lookCenter);
    sky.update({ time, opacity: water, mood, sunDir, cameraPosition: camera.position });
    if (
      film ||
      dt === 0 ||
      time - lastShadow >= (basic ? 0.34 : economy ? 0.105 : 0.034) ||
      p !== lastProgress ||
      explode > 0 ||
      cut > 0
    ) {
      renderer.shadowMap.needsUpdate = true;
      lastShadow = time;
      lastProgress = p;
    }
    renderer.render(scene, camera);
    return {
      lift,
      speed: speed * 1.944 * (0.93 + 0.07 * st.gust),
      heel: Math.abs(THREE.MathUtils.radToDeg(yacht.rotation.x)),
    };
  }

  /** Render the print plate in a single buffer. The detail cameras track the
   * actual UV positions after the boat heels or the main is reefed. They
   * do not magnify or reposition sponsor artwork on the yacht itself. */
  function renderProposal(view: View) {
    const { x: width, y: height } = renderer.getSize(new THREE.Vector2());
    const gap = Math.round(width * 0.009);
    const left = Math.round(width * 0.646);
    const right = width - left - gap;
    const half = Math.floor((height - gap) / 2);
    const clear = renderer.getClearColor(new THREE.Color());
    const aspect = camera.aspect;
    function windowAt(x: number, y: number, w: number, h: number) {
      renderer.setViewport(x, y, w, h);
      renderer.setScissor(x, y, w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    function detailAt(mesh: THREE.Mesh, u: number, v: number, offset: THREE.Vector3, y: number) {
      const { uv, position } = mesh.geometry.attributes;
      let nearest = 0,
        min = Infinity;
      for (let i = 0; i < uv.count; i++) {
        const d = (uv.getX(i) - u) ** 2 + (uv.getY(i) - v) ** 2;
        if (d < min) {
          nearest = i;
          min = d;
        }
      }
      const target = mesh.localToWorld(new THREE.Vector3().fromBufferAttribute(position, nearest));
      windowAt(left + gap, y, right, half);
      camera.position.copy(offset).applyQuaternion(yacht.quaternion).add(target);
      camera.lookAt(target);
      sky.mesh.position.copy(camera.position);
      renderer.render(scene, camera);
    }
    renderer.setClearColor(0xffffff);
    renderer.clear();
    renderer.setClearColor(clear);
    renderer.setScissorTest(true);
    try {
      windowAt(0, 0, left, height);
      render(view);
      const race = appliedPaint.options.layout === 'race';
      const main = built.sailsGroup.children.find(
        (obj) => obj instanceof THREE.Mesh && obj.material === built.mainSailStbdMat,
      ) as THREE.Mesh;
      const { tack, clew, head } = built.mainSailMeta.stbdTri;
      const row = race ? 0.53 : 0.63;
      const u = head[0] * (1 - row) + row * (tack[0] + clew[0]) * 0.5;
      const v = head[1] * (1 - row) + row * Math.min(tack[1], clew[1]);
      detailAt(main, u, v, new THREE.Vector3(-0.84, 0.22, race ? 3.05 : 6.25), height - half);
      detailAt(skins[0], 0.5, race ? 0.96 : 0.74, new THREE.Vector3(0.13, 0.28, race ? 2 : 6.5), 0);
    } finally {
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, width, height);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
  }

  function dispose() {
    built.sailsGroup.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) obj.dispose();
    });
    built.disposables.geometries.forEach((g) => g.dispose());
    built.disposables.materials.forEach((m) => m.dispose());
    built.disposables.textures.forEach((t) => t.dispose());
    ocean.dispose();
    sky.dispose();
    noise.dispose();
    spray.dispose();
    plan.dispose();
    grid.dispose();
    gridFine.dispose();
    env.dispose();
    sun.shadow.dispose();
    // Both models share one canvas. A previous 2D logo upload can leave
    // pixel unpack flags set, which WebGL forbids for the next renderer’s
    // initial 3D textures. Three's resetState omits these two switches.
    const gl = renderer.getContext();
    if (!gl.isContextLost()) {
      renderer.resetState();
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    }
    renderer.dispose();
  }
  // The promise resolves when the GPU has linked all programs, allowing UI
  // events and the loading poster to keep painting on parallel-capable drivers.
  function prepare() {
    return renderer.compileAsync(scene, camera);
  }
  return { render, renderProposal, resize, repaint, prepare, dispose, camera, yacht, renderer };
}
