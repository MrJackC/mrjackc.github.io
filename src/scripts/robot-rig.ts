import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { TechStackItem } from "../data/personal";
import type { RobotCommand } from "../data/robot";
import { cancelRobotCommand, readRobotCommand, reportRobotPhase } from "./workstation-actions";

interface RobotResources {
	geometries: Set<THREE.BufferGeometry>;
	materials: Set<THREE.Material>;
	textures: Set<THREE.Texture>;
}

interface RobotSurfaces {
	shell: THREE.Material;
	lavender: THREE.Material;
	graphite: THREE.Material;
	darkRubber: THREE.Material;
	mint: THREE.Material;
	glow: THREE.Material;
}

const HOLOGRAM_VERTEX = /* glsl */ `
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

void main() {
	vec4 wp = modelMatrix * vec4(position, 1.0);
	vWorldPos = wp.xyz;
	vWorldNormal = normalize(mat3(modelMatrix) * normal);
	vViewDir = normalize(cameraPosition - wp.xyz);
	gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const HOLOGRAM_FRAGMENT = /* glsl */ `
uniform float uScanY;
uniform float uTime;
uniform float uActive;
uniform vec3 uBaseColor;
uniform vec3 uRimColor;
uniform vec3 uCutColor;
uniform float uLightMode;

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

void main() {
	if (uActive <= 0.005 || vWorldPos.y > uScanY + 0.035) discard;

	vec3 n = normalize(vWorldNormal);
	vec3 v = normalize(vViewDir);
	float ndv = clamp(abs(dot(n, v)), 0.0, 1.0);
	float fresnel = pow(1.0 - ndv, 2.05);

	float fineScan = 0.56 + 0.44 * sin(vWorldPos.y * 68.0 - uTime * 5.2);
	float sweepBand = smoothstep(0.65, 1.0, sin(vWorldPos.y * 5.5 - uTime * 2.1) * 0.5 + 0.5);

	float distToCut = abs(vWorldPos.y - uScanY);
	float cutLine = exp(-distToCut * 28.0);

	float flicker = 0.94 + 0.06 * sin(uTime * 17.0 + vWorldPos.y * 9.0);

	vec3 col = mix(uBaseColor, uRimColor, clamp(fresnel * 1.15 + sweepBand * 0.25, 0.0, 1.0));
	col = mix(col, uCutColor, clamp(cutLine * 1.1, 0.0, 1.0));

	float baseAlpha = mix(0.18, 0.26, uLightMode);
	float alpha = (baseAlpha + fresnel * 0.72 + sweepBand * 0.14) * fineScan * flicker + cutLine * 0.92;
	gl_FragColor = vec4(col, clamp(alpha * uActive, 0.0, 0.96));
}
`;

/** Articulated two-bone sculptural robot with expressive face, thruster flames, antenna physics and hologram scan shader. */
export function createRobotRig(
	host: HTMLElement,
	resources: RobotResources,
	surfaces: RobotSurfaces,
) {
	// Outer placement group controlled by workstation-scene (desk perch <-> center pedestal)
	const object = new THREE.Group();
	// Inner local motion group (hover buoyancy, hop crouch, spin, lean)
	const root = new THREE.Group();
	object.add(root);

	const physicalClipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 999);
	const hologramUniforms = {
		uScanY: { value: -10 },
		uTime: { value: 0 },
		uActive: { value: 0 },
		uBaseColor: { value: new THREE.Color(0x22c7b8) },
		uRimColor: { value: new THREE.Color(0x94ffe0) },
		uCutColor: { value: new THREE.Color(0xe6fff7) },
		uLightMode: { value: 0 },
	};
	const hologramShader = new THREE.ShaderMaterial({
		vertexShader: HOLOGRAM_VERTEX,
		fragmentShader: HOLOGRAM_FRAGMENT,
		uniforms: hologramUniforms,
		transparent: true,
		depthWrite: false,
		side: THREE.FrontSide,
	});
	resources.materials.add(hologramShader);

	// Warm rose-coral blush LED material for happy expressions (wave / high-five)
	const cheekMaterial = new THREE.MeshStandardMaterial({
		color: 0xff8fb1,
		emissive: 0xff6b9d,
		emissiveIntensity: 0,
		roughness: 0.35,
		transparent: true,
		opacity: 0,
		clippingPlanes: [physicalClipPlane],
	});
	resources.materials.add(cheekMaterial);

	// Thruster plasma flame material (flares during hop, hover, spin & charge)
	const flameMaterial = new THREE.MeshBasicMaterial({
		color: 0x7fffe0,
		transparent: true,
		opacity: 0.35,
		depthWrite: false,
		toneMapped: false,
	});
	resources.materials.add(flameMaterial);

	const clonedMaterials = new Map<THREE.Material, THREE.MeshStandardMaterial>();
	const getPhysicalSurface = (source: THREE.Material): THREE.Material => {
		if (!(source instanceof THREE.MeshStandardMaterial)) return source;
		let cloned = clonedMaterials.get(source);
		if (!cloned) {
			cloned = source.clone();
			cloned.clippingPlanes = [physicalClipPlane];
			cloned.clipShadows = true;
			resources.materials.add(cloned);
			clonedMaterials.set(source, cloned);
		}
		return cloned;
	};

	const physicalParts: { mesh: THREE.Mesh; castShadow: boolean }[] = [];
	const hologramTwins: THREE.Mesh[] = [];

	const mesh = (
		geometry: THREE.BufferGeometry,
		material: THREE.Material,
		parent: THREE.Object3D,
		position: [number, number, number],
		withHologram = true,
	) => {
		resources.geometries.add(geometry);
		const surface = withHologram ? getPhysicalSurface(material) : material;
		const result = new THREE.Mesh(geometry, surface);
		result.position.set(...position);
		result.castShadow = true;
		result.receiveShadow = true;
		parent.add(result);
		if (withHologram) {
			physicalParts.push({ mesh: result, castShadow: true });
			const twin = new THREE.Mesh(geometry, hologramShader);
			twin.scale.setScalar(1.006);
			twin.castShadow = false;
			twin.receiveShadow = false;
			twin.userData.ignorePicking = true;
			twin.renderOrder = 4;
			twin.visible = false;
			result.add(twin);
			hologramTwins.push(twin);
		}
		return result;
	};

	const box = (
		w: number,
		h: number,
		d: number,
		r: number,
		material: THREE.Material,
		parent: THREE.Object3D,
		position: [number, number, number],
	) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), material, parent, position);

	const sphere = (
		radius: number,
		material: THREE.Material,
		parent: THREE.Object3D,
		position: [number, number, number],
	) => mesh(new THREE.SphereGeometry(radius, 18, 14), material, parent, position);

	const cylinder = (
		top: number,
		bottom: number,
		height: number,
		material: THREE.Material,
		parent: THREE.Object3D,
		position: [number, number, number],
	) => mesh(new THREE.CylinderGeometry(top, bottom, height, 20), material, parent, position);

	// === 1. Two-Bone Articulated Legs, Knees, Ankles & Sculpted Futuristic Boots ===
	const legs: THREE.Group[] = [];
	const calves: THREE.Group[] = [];
	const boots: THREE.Group[] = [];
	const bootFlames: THREE.Mesh[] = [];

	for (const side of [-1, 1]) {
		const leg = new THREE.Group();
		leg.position.set(side * 0.24, 0.72, 0);
		root.add(leg);

		// Ball hip socket + lateral servo cap
		sphere(0.115, surfaces.graphite, leg, [0, 0, 0]);
		const hipCap = cylinder(0.055, 0.055, 0.06, surfaces.mint, leg, [side * 0.11, 0, 0]);
		hipCap.rotation.z = Math.PI / 2;

		// Sculpted armored thigh
		box(0.21, 0.27, 0.22, 0.075, surfaces.shell, leg, [0, -0.17, 0.01]);
		box(0.09, 0.17, 0.04, 0.015, surfaces.lavender, leg, [side * 0.09, -0.17, 0.01]);

		// Articulated knee pivot!
		const calf = new THREE.Group();
		calf.position.set(0, -0.34, 0);
		leg.add(calf);

		// Knee joint drum + glowing knee-pad accent
		const kneeDrum = cylinder(0.092, 0.092, 0.19, surfaces.graphite, calf, [0, 0, 0]);
		kneeDrum.rotation.z = Math.PI / 2;
		box(0.14, 0.11, 0.075, 0.032, surfaces.mint, calf, [0, 0.01, 0.09]);

		// Contoured shin greave + rear calf piston
		box(0.22, 0.23, 0.23, 0.075, surfaces.shell, calf, [0, -0.15, 0.015]);
		cylinder(0.038, 0.038, 0.22, surfaces.graphite, calf, [0, -0.14, -0.1]);

		// Articulated ankle pivot & sculpted sneaker-mecha boot (sole sits at local y = 0.0)
		const boot = new THREE.Group();
		boot.position.set(0, -0.29, 0.02);
		calf.add(boot);

		sphere(0.078, surfaces.graphite, boot, [0, 0.01, 0]);
		// Boot collar + sculpted toe cap + heel stabilizer
		box(0.26, 0.14, 0.34, 0.065, surfaces.shell, boot, [0, -0.045, 0.05]);
		box(0.24, 0.1, 0.16, 0.048, surfaces.lavender, boot, [0, -0.062, 0.165]);
		box(0.22, 0.09, 0.09, 0.035, surfaces.graphite, boot, [0, -0.055, -0.125]);
		// Glowing mid-sole trim + dark tread rubber
		box(0.275, 0.028, 0.41, 0.014, surfaces.glow, boot, [0, -0.1, 0.06]);
		box(0.285, 0.04, 0.42, 0.018, surfaces.graphite, boot, [0, -0.122, 0.06]);

		// Boot sole micro hover-thruster glow cone
		const bootFlame = mesh(
			new THREE.ConeGeometry(0.085, 0.22, 12, 1, true),
			flameMaterial,
			boot,
			[0, -0.22, 0.05],
			false,
		);
		bootFlame.rotation.x = Math.PI;
		bootFlame.castShadow = false;
		bootFlame.receiveShadow = false;
		bootFlame.userData.ignorePicking = true;
		bootFlames.push(bootFlame);

		legs.push(leg);
		calves.push(calf);
		boots.push(boot);
	}

	// === 2. Sculpted Pelvis, Articulated Spine & Detailed Torso Core ===
	const pelvis = new THREE.Group();
	pelvis.position.set(0, 0.74, 0);
	root.add(pelvis);
	box(0.66, 0.19, 0.54, 0.085, surfaces.graphite, pelvis, [0, 0, 0]);
	box(0.22, 0.14, 0.58, 0.05, surfaces.shell, pelvis, [0, -0.02, 0.02]);
	for (const side of [-1, 1]) {
		box(0.08, 0.13, 0.24, 0.03, surfaces.mint, pelvis, [side * 0.34, 0.02, 0]);
	}

	// Upper torso group (independently breathes, leans, twists!)
	const upperBody = new THREE.Group();
	upperBody.position.set(0, 0.85, 0);
	root.add(upperBody);

	// Tapered waist hydraulic core
	cylinder(0.26, 0.22, 0.18, surfaces.graphite, upperBody, [0, 0.02, 0]);
	// Main sculpted chest shell + shoulder collar yoke
	box(0.92, 0.64, 0.68, 0.21, surfaces.shell, upperBody, [0, 0.34, 0]);
	box(0.96, 0.14, 0.54, 0.065, surfaces.lavender, upperBody, [0, 0.58, -0.02]);
	// Sculpted chest breastplate + recessed core monitor
	box(0.54, 0.32, 0.1, 0.055, surfaces.graphite, upperBody, [0, 0.36, 0.31]);
	box(0.46, 0.24, 0.05, 0.038, surfaces.darkRubber, upperBody, [0, 0.36, 0.35]);
	// Animated 3-bar chest telemetry equalizer
	const chestBars: THREE.Mesh[] = [];
	for (let i = 0; i < 3; i++) {
		const bar = box(
			0.052,
			0.11,
			0.032,
			0.014,
			surfaces.glow,
			upperBody,
			[-0.1 + i * 0.1, 0.36, 0.376],
		);
		chestBars.push(bar);
	}
	// Chest micro-status indicator dot + side vents
	sphere(0.024, surfaces.mint, upperBody, [0.18, 0.43, 0.375]);
	for (const side of [-1, 1]) {
		for (let v = 0; v < 2; v++) {
			box(0.03, 0.04, 0.18, 0.01, surfaces.graphite, upperBody, [
				side * 0.465,
				0.24 + v * 0.09,
				0.02,
			]);
		}
	}

	// Neck gimbal collar + twin micro neck struts
	cylinder(0.18, 0.24, 0.14, surfaces.graphite, upperBody, [0, 0.7, 0]);
	for (const side of [-1, 1]) {
		const strut = cylinder(0.024, 0.024, 0.15, surfaces.mint, upperBody, [side * 0.16, 0.69, 0.06]);
		strut.rotation.z = side * 0.22;
	}

	// Sculpted rear jetpack + twin thruster nozzles + dynamic plasma cones
	box(0.56, 0.46, 0.24, 0.095, surfaces.lavender, upperBody, [0, 0.35, -0.39]);
	box(0.32, 0.22, 0.07, 0.03, surfaces.graphite, upperBody, [0, 0.38, -0.5]);
	box(0.22, 0.045, 0.03, 0.012, surfaces.glow, upperBody, [0, 0.38, -0.53]);
	const jetFlames: THREE.Mesh[] = [];
	for (const side of [-1, 1]) {
		cylinder(0.088, 0.118, 0.18, surfaces.graphite, upperBody, [side * 0.165, 0.1, -0.4]);
		const nozzleRim = mesh(
			new THREE.TorusGeometry(0.095, 0.016, 8, 24),
			surfaces.glow,
			upperBody,
			[side * 0.165, 0.012, -0.4],
		);
		nozzleRim.rotation.x = Math.PI / 2;

		const flame = mesh(
			new THREE.ConeGeometry(0.095, 0.38, 14, 1, true),
			flameMaterial,
			upperBody,
			[side * 0.165, -0.18, -0.4],
			false,
		);
		flame.rotation.x = Math.PI;
		flame.castShadow = false;
		flame.receiveShadow = false;
		flame.userData.ignorePicking = true;
		jetFlames.push(flame);
	}

	// === 3. Two-Bone Articulated Arms (Shoulder -> Elbow -> Wrist -> Thumb & Fingers) ===
	const arms: THREE.Group[] = [];
	const forearms: THREE.Group[] = [];
	const hands: THREE.Group[] = [];
	const handFingers: THREE.Group[] = [];

	for (const side of [-1, 1]) {
		const arm = new THREE.Group();
		arm.position.set(side * 0.56, 0.5, 0);
		upperBody.add(arm);

		// Shoulder ball + layered armor pauldron cap
		sphere(0.14, surfaces.graphite, arm, [0, 0, 0]);
		const pauldron = box(0.23, 0.14, 0.27, 0.065, surfaces.lavender, arm, [
			side * 0.055,
			0.055,
			0,
		]);
		pauldron.rotation.z = -side * 0.24;
		// Upper arm bicep sleeve
		box(0.19, 0.24, 0.21, 0.075, surfaces.mint, arm, [side * 0.04, -0.16, 0]);

		// Articulated elbow pivot!
		const forearm = new THREE.Group();
		forearm.position.set(side * 0.045, -0.31, 0);
		arm.add(forearm);

		// Elbow ball joint + sculpted ceramic gauntlet cuff
		sphere(0.092, surfaces.graphite, forearm, [0, 0, 0]);
		box(0.2, 0.23, 0.21, 0.072, surfaces.shell, forearm, [0, -0.14, 0.01]);
		cylinder(0.108, 0.108, 0.036, surfaces.mint, forearm, [0, -0.25, 0.01]);

		// Articulated wrist & expressive sculpted hand (palm + emitter ring + thumb + fingers)
		const hand = new THREE.Group();
		hand.position.set(0, -0.32, 0.015);
		forearm.add(hand);

		sphere(0.068, surfaces.graphite, hand, [0, 0.025, 0]);
		box(0.18, 0.14, 0.17, 0.055, surfaces.shell, hand, [0, -0.045, 0]);
		// Glowing dorsal / palm emitter ring
		const palmRing = mesh(
			new THREE.TorusGeometry(0.058, 0.012, 8, 20),
			surfaces.glow,
			hand,
			[0, 0.032, 0],
		);
		palmRing.rotation.x = Math.PI / 2;
		// Articulated opposing thumb
		const thumb = box(0.058, 0.095, 0.06, 0.024, surfaces.graphite, hand, [
			-side * 0.1,
			-0.065,
			0.055,
		]);
		thumb.rotation.z = side * 0.42;
		thumb.rotation.x = -0.2;
		// Articulated 3-finger cluster group (curls during charge, spreads on wave/high-five!)
		const fingers = new THREE.Group();
		fingers.position.set(0, -0.11, 0.02);
		hand.add(fingers);
		for (let f = 0; f < 3; f++) {
			const fx = (f - 1) * 0.052;
			const flen = f === 1 ? 0.1 : 0.088;
			box(0.042, flen, 0.048, 0.018, surfaces.graphite, fingers, [fx, -flen * 0.42, 0]);
		}

		arms.push(arm);
		forearms.push(forearm);
		hands.push(hand);
		handFingers.push(fingers);
	}

	// === 4. Sculpted Helmet Head, Expressive LED Face, Blush & Spring Antenna ===
	const head = new THREE.Group();
	head.position.set(0, 1.05, 0);
	upperBody.add(head);

	// Contoured helmet shell + forehead visor brow + crown ridge
	box(1.1, 0.8, 0.8, 0.23, surfaces.lavender, head, [0, 0, 0]);
	box(0.96, 0.075, 0.1, 0.032, surfaces.shell, head, [0, 0.315, 0.365]);
	box(0.32, 0.06, 0.56, 0.025, surfaces.shell, head, [0, 0.405, -0.02]);
	// Glossy obsidian recessed visor face
	box(0.91, 0.5, 0.075, 0.15, surfaces.darkRubber, head, [0, -0.02, 0.388]);

	// Detailed studio headphone ear-pods with outer bezel & glowing inner ring
	for (const side of [-1, 1]) {
		const pod = cylinder(0.18, 0.18, 0.11, surfaces.graphite, head, [side * 0.575, 0.01, 0]);
		pod.rotation.z = Math.PI / 2;
		const rim = mesh(
			new THREE.TorusGeometry(0.135, 0.018, 8, 28),
			surfaces.glow,
			head,
			[side * 0.632, 0.01, 0],
		);
		rim.rotation.y = Math.PI / 2;
		const cap = cylinder(0.095, 0.095, 0.05, surfaces.shell, head, [side * 0.635, 0.01, 0]);
		cap.rotation.z = Math.PI / 2;
	}

	// Expressive pill eyes + subtle highlight catchlight dots + animated happy cheek blush
	const eyes: THREE.Group[] = [];
	const eyeMeshes: THREE.Mesh[] = [];
	for (const side of [-1, 1]) {
		const eyeGroup = new THREE.Group();
		eyeGroup.position.set(side * 0.22, 0.035, 0.432);
		head.add(eyeGroup);
		const eyeBox = box(0.12, 0.205, 0.028, 0.052, surfaces.glow, eyeGroup, [0, 0, 0]);
		eyes.push(eyeGroup);
		eyeMeshes.push(eyeBox);

		// LED blush cheek pill
		const cheek = mesh(
			new RoundedBoxGeometry(0.1, 0.042, 0.02, 2, 0.018),
			cheekMaterial,
			head,
			[side * 0.31, -0.1, 0.43],
			false,
		);
		cheek.castShadow = false;
	}

	const smile = mesh(
		new THREE.TorusGeometry(0.1, 0.017, 8, 18, Math.PI),
		surfaces.glow,
		head,
		[0, -0.088, 0.436],
	);
	smile.rotation.z = Math.PI;

	// Spring-flex crown antenna pivot (physically sways with velocity/inertia!)
	const antennaPivot = new THREE.Group();
	antennaPivot.position.set(0.22, 0.39, 0);
	head.add(antennaPivot);
	cylinder(0.058, 0.072, 0.06, surfaces.graphite, antennaPivot, [0, 0.02, 0]);
	cylinder(0.026, 0.038, 0.25, surfaces.graphite, antennaPivot, [0, 0.16, 0]);
	const antennaRing = mesh(
		new THREE.TorusGeometry(0.055, 0.011, 6, 20),
		surfaces.mint,
		antennaPivot,
		[0, 0.2, 0],
	);
	antennaRing.rotation.x = Math.PI / 2;
	const antennaOrb = sphere(0.105, surfaces.glow, antennaPivot, [0, 0.33, 0]);

	// === 5. Floating Laser Scan Reticle Brackets ([   ]) ===
	const scanReticle = new THREE.Group();
	scanReticle.userData.ignorePicking = true;
	scanReticle.visible = false;
	root.add(scanReticle);

	const reticleMat = new THREE.MeshBasicMaterial({
		color: 0x9effe2,
		transparent: true,
		opacity: 0,
		depthWrite: false,
		toneMapped: false,
	});
	resources.materials.add(reticleMat);

	const reticleBarGeo = new THREE.BoxGeometry(0.3, 0.018, 0.018);
	const reticleSideGeo = new THREE.BoxGeometry(0.018, 0.018, 0.3);
	resources.geometries.add(reticleBarGeo);
	resources.geometries.add(reticleSideGeo);

	for (const sx of [-1, 1]) {
		for (const sz of [-1, 1]) {
			const corner = new THREE.Group();
			corner.position.set(sx * 0.82, 0, sz * 0.66);
			const b1 = new THREE.Mesh(reticleBarGeo, reticleMat);
			b1.position.x = -sx * 0.15;
			const b2 = new THREE.Mesh(reticleSideGeo, reticleMat);
			b2.position.z = -sz * 0.15;
			corner.add(b1, b2);
			scanReticle.add(corner);
		}
	}
	const scanRingMesh = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.01, 6, 64), reticleMat);
	resources.geometries.add(scanRingMesh.geometry);
	scanRingMesh.rotation.x = Math.PI / 2;
	scanReticle.add(scanRingMesh);

	// === 6. Charge Action Energy Rings & Particles ===
	const energy = new THREE.Group();
	energy.userData.ignorePicking = true;
	energy.position.y = 1.15;
	root.add(energy);

	const energyMaterial = new THREE.MeshBasicMaterial({
		color: 0x94f8da,
		transparent: true,
		opacity: 0.6,
		depthWrite: false,
		toneMapped: false,
	});
	resources.materials.add(energyMaterial);

	const chargeRings = [0, 1].map((index) => {
		const ring = mesh(
			new THREE.TorusGeometry(0.78 + index * 0.19, 0.014, 6, 48),
			energyMaterial,
			energy,
			[0, -0.35 + index * 0.36, 0],
			false,
		);
		ring.rotation.x = Math.PI / 2;
		return ring;
	});
	const releaseMaterial = energyMaterial.clone();
	resources.materials.add(releaseMaterial);
	const releaseRing = mesh(chargeRings[1].geometry, releaseMaterial, energy, [0, 0.12, 0], false);
	releaseRing.rotation.x = Math.PI / 2;
	releaseRing.visible = false;

	const particleCount = host.clientWidth < 500 ? 18 : 30;
	const particlePositions = new Float32Array(particleCount * 3);
	const particleGeometry = new THREE.BufferGeometry();
	particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
	resources.geometries.add(particleGeometry);
	const particleMaterial = new THREE.PointsMaterial({
		color: 0xacfbdc,
		size: 0.056,
		transparent: true,
		opacity: 0.8,
		depthWrite: false,
		toneMapped: false,
	});
	resources.materials.add(particleMaterial);
	const particles = new THREE.Points(particleGeometry, particleMaterial);
	particles.frustumCulled = false;
	energy.add(particles);
	energy.visible = false;

	// === 7. Hand-Held Technology Hologram Projection ===
	const hologram = new THREE.Group();
	hologram.userData.ignorePicking = true;
	root.add(hologram);

	const hologramCanvas = document.createElement("canvas");
	hologramCanvas.width = 256;
	hologramCanvas.height = 256;
	const hologramContext = hologramCanvas.getContext("2d");
	const hologramTexture = new THREE.CanvasTexture(hologramCanvas);
	hologramTexture.colorSpace = THREE.SRGBColorSpace;
	resources.textures.add(hologramTexture);

	const hologramMaterial = new THREE.MeshBasicMaterial({
		map: hologramTexture,
		transparent: true,
		opacity: 0.94,
		depthWrite: false,
		toneMapped: false,
		side: THREE.DoubleSide,
	});
	const hologramLine = new THREE.MeshBasicMaterial({
		color: 0x8bf6c9,
		transparent: true,
		opacity: 0.65,
		depthWrite: false,
		toneMapped: false,
		side: THREE.DoubleSide,
	});
	const hologramVolume = new THREE.MeshBasicMaterial({
		color: 0x8bf6c9,
		transparent: true,
		opacity: 0.07,
		depthWrite: false,
		toneMapped: false,
		side: THREE.DoubleSide,
	});
	resources.materials.add(hologramMaterial);
	resources.materials.add(hologramLine);
	resources.materials.add(hologramVolume);

	mesh(new THREE.PlaneGeometry(0.66, 0.66), hologramMaterial, hologram, [0, 0.16, 0], false);
	mesh(
		new THREE.CylinderGeometry(0.35, 0.055, 0.5, 24, 1, true),
		hologramVolume,
		hologram,
		[0, -0.18, 0],
		false,
	);
	const hologramRings = [0, 1].map((index) => {
		const ring = mesh(
			new THREE.TorusGeometry(index ? 0.35 : 0.19, 0.009, 6, 48, Math.PI * 1.7),
			hologramLine,
			hologram,
			[0, index ? 0.2 : -0.29, 0],
			false,
		);
		ring.rotation.x = Math.PI / 2;
		return ring;
	});
	const scan = mesh(
		new THREE.PlaneGeometry(0.64, 0.012),
		hologramLine,
		hologram,
		[0, 0, 0.025],
		false,
	);
	for (const decoration of [hologram, energy, scanReticle]) {
		decoration.traverse((part) => {
			part.castShadow = false;
			part.receiveShadow = false;
		});
	}

	let technology: TechStackItem | undefined;
	const handWorldPos = new THREE.Vector3();
	const rootInvMatrix = new THREE.Matrix4();

	const setTechnology = (tech: TechStackItem | undefined, image?: HTMLImageElement) => {
		technology = tech;
		hologram.visible = Boolean(tech);
		host.dataset.robotProjection = tech?.id || "";
		if (!tech || !hologramContext) return;
		hologramLine.color.set(tech.color);
		hologramVolume.color.set(tech.color);
		hologramContext.clearRect(0, 0, 256, 256);
		hologramContext.fillStyle = "#0e2428dd";
		hologramContext.beginPath();
		hologramContext.roundRect(16, 12, 224, 228, 25);
		hologramContext.fill();
		hologramContext.strokeStyle = tech.color;
		hologramContext.lineWidth = 3;
		hologramContext.stroke();
		if (image) hologramContext.drawImage(image, 64, 39, 128, 128);
		else {
			hologramContext.fillStyle = tech.color;
			hologramContext.font = "bold 60px sans-serif";
			hologramContext.textAlign = "center";
			hologramContext.fillText(tech.short, 128, 132, 190);
		}
		hologramContext.fillStyle = "#e4fff4";
		hologramContext.textAlign = "center";
		hologramContext.font = "22px monospace";
		hologramContext.fillText(tech.name.toUpperCase(), 128, 207, 198);
		hologramTexture.needsUpdate = true;
	};

	const setTheme = (light: boolean, accentHex?: string) => {
		hologramUniforms.uLightMode.value = light ? 1 : 0;
		if (light) {
			hologramUniforms.uBaseColor.value.set(0x0b8562);
			hologramUniforms.uRimColor.value.set(0x13b685);
			hologramUniforms.uCutColor.value.set(0x075c43);
			reticleMat.color.set(0x0e9d72);
			flameMaterial.color.set(0x12b382);
		} else {
			hologramUniforms.uBaseColor.value.set(0x1bb8b0);
			hologramUniforms.uRimColor.value.set(accentHex || "#8bf6c9");
			hologramUniforms.uCutColor.value.set(0xe4fff5);
			reticleMat.color.set(accentHex || "#8bf6c9");
			flameMaterial.color.set(0x7fffe0);
		}
	};

	let idle = 0;
	let sleeping = false;
	let lookX = 0;
	let lookY = 0;
	let antennaSwayX = 0;
	let antennaSwayZ = 0;
	let prevHeadY = 0;
	let prevRootY = 0;
	const desired = new THREE.Vector2();
	const durations: Record<RobotCommand, number> = {
		wave: 2.35,
		"high-five": 2.05,
		spin: 2.75,
		charge: 3.4,
	};
	let action: RobotCommand | undefined;
	let actionTime = 0;
	let presentationState = "";
	let commandSequence = 0;
	let phase: "running" | "paused" | "complete" = "complete";

	const setSleeping = (value: boolean) => {
		if (sleeping === value && host.dataset.robotMood) return;
		sleeping = value;
		host.dataset.robotMood = value ? "sleeping" : "awake";
		const label = document.querySelector<HTMLElement>("[data-robot-mood-label]");
		if (label) label.textContent = value ? "休息中 · 轻触唤醒" : "在线 · 随时一起探索";
	};
	const wake = () => {
		idle = 0;
		setSleeping(false);
	};
	const attention = (x: number, y: number) => {
		wake();
		desired.set(THREE.MathUtils.clamp(x, -1, 1), THREE.MathUtils.clamp(y, -1, 1));
	};
	const clearAttention = () => desired.set(0, 0);

	const syncCommand = (moving: boolean) => {
		const intent = readRobotCommand(host);
		if (!intent || intent.sequence === commandSequence) return;
		commandSequence = intent.sequence;
		if (host.dataset.robotPhase === "complete" || host.dataset.robotPhase === "cancelled") return;
		action = intent.id;
		actionTime = moving ? 0 : durations[action] * 0.45;
		wake();
		clearAttention();
		phase = moving ? "running" : "paused";
		reportRobotPhase(host, phase, commandSequence);
	};
	const cancelAction = () => {
		action = undefined;
		actionTime = 0;
		commandSequence = Number(host.dataset.robotCommandSequence || 0);
		phase = "complete";
		energy.visible = false;
		releaseRing.visible = false;
		host.dataset.robotPose = "idle";
		clearAttention();
		cancelRobotCommand(host);
	};
	const setMotion = (moving: boolean) => {
		if (!action) return;
		phase = moving ? "running" : "paused";
		reportRobotPhase(host, phase, commandSequence);
	};

	const scanProbe = new THREE.Vector3();
	const anchorHead = new THREE.Vector3();
	const anchorTorso = new THREE.Vector3();
	const anchorArm = new THREE.Vector3();

	const getAnchorWorldPositions = () => {
		object.updateWorldMatrix(true, false);
		root.updateWorldMatrix(true, false);
		anchorHead.set(-0.78, 1.94, 0.1).applyMatrix4(root.matrixWorld);
		anchorTorso.set(-0.64, 0.94, 0.1).applyMatrix4(root.matrixWorld);
		anchorArm.set(0.98, 1.06, 0.1).applyMatrix4(root.matrixWorld);
		return { head: anchorHead, torso: anchorTorso, arm: anchorArm };
	};

	const update = (
		delta: number,
		time: number,
		moving: boolean,
		calm: boolean,
		scanProgress = 0,
		stageMix = 0,
	) => {
		if (moving && !action) {
			idle += delta;
			if (idle > 16) setSleeping(true);
		}

		const effectiveScan = THREE.MathUtils.clamp(scanProgress, 0, 1);
		const isScanning = effectiveScan > 0.008;

		// Keep hologram shader uniforms & clip plane tightly synced in world space
		hologramUniforms.uTime.value = time;
		hologramUniforms.uActive.value = isScanning ? 1 : 0;

		const nextPresentation =
			effectiveScan < 0.03 ? "physical" : effectiveScan > 0.96 ? "hologram" : "scan";
		if (presentationState !== nextPresentation) {
			presentationState = nextPresentation;
			host.dataset.robotStoryPresentation = presentationState;
		}

		// Articulated idle + pointer attention + secondary motion
		const canTrack = moving && !sleeping && !action;
		const damping = delta > 0 ? 1 - Math.exp(-delta * 7.5) : 1;
		const motionScale = calm ? 0.55 : 1;
		lookX = THREE.MathUtils.lerp(lookX, canTrack ? desired.x * motionScale : 0, damping);
		lookY = THREE.MathUtils.lerp(lookY, canTrack ? desired.y * motionScale : 0, damping);

		// Hop intensity while gliding from desk -> pedestal (peaks around stageMix = 0.5)
		const hopFlight = Math.sin(THREE.MathUtils.clamp(stageMix, 0, 1) * Math.PI);
		const activeScanSweep =
			effectiveScan > 0.04 && effectiveScan < 0.96
				? Math.sin(effectiveScan * Math.PI)
				: 0;

		// Soft organic hover buoyancy + subtle breathing expansion
		const breath = Math.sin(time * (sleeping ? 1.15 : 2.15));
		const bobAmp = (sleeping ? 0.025 : stageMix > 0.4 ? 0.072 : 0.092) * motionScale;
		const baseY =
			breath * bobAmp -
			(sleeping ? 0.05 : 0) +
			stageMix * 0.065;

		root.position.set(0, baseY, 0);
		root.rotation.set(
			hopFlight * 0.14,
			Math.sin(time * 0.72) * (0.075 - stageMix * 0.03) * motionScale,
			sleeping ? -0.045 : Math.sin(time * 1.05) * 0.022 * motionScale,
		);

		// Breathing spine / torso micro-motion
		upperBody.position.y = 0.85 + breath * 0.012 * motionScale;
		upperBody.rotation.set(
			(sleeping ? 0.1 : -0.025 + breath * 0.022) + hopFlight * 0.1,
			lookX * 0.14 + Math.sin(time * 0.85) * 0.035 * motionScale,
			-lookX * 0.035,
		);
		upperBody.scale.set(
			1 + breath * 0.008 * motionScale,
			1 - breath * 0.006 * motionScale,
			1 + breath * 0.01 * motionScale,
		);

		// Chest 3-bar audio/telemetry equalizer animation
		for (let i = 0; i < chestBars.length; i++) {
			const wave = sleeping
				? 0.28
				: 0.48 + 0.52 * Math.abs(Math.sin(time * (2.6 + i * 0.85) + i * 1.3));
			chestBars[i].scale.y = wave;
		}

		// Curious glance toward the passing laser scan plane while scanning
		const scanLookY = activeScanSweep * (effectiveScan - 0.45) * 0.24;
		head.rotation.set(
			sleeping ? 0.26 : -lookY * 0.2 - scanLookY + breath * 0.025,
			lookX * 0.36 + Math.sin(time * 0.52) * 0.045 * motionScale,
			sleeping ? -0.12 : -lookX * 0.08 + Math.sin(time * 0.9) * 0.025 * motionScale,
		);

		// Natural double-blink cadence + expressive eye micro-tracking
		const blinkCycle = time % 5.2;
		const singleBlink =
			blinkCycle > 4.6 && blinkCycle < 4.78
				? Math.max(0.08, Math.abs(blinkCycle - 4.69) / 0.09)
				: 1;
		const doubleBlink =
			blinkCycle > 4.86 && blinkCycle < 5.02
				? Math.max(0.08, Math.abs(blinkCycle - 4.94) / 0.08)
				: 1;
		const blink = sleeping ? 0.1 : Math.min(singleBlink, doubleBlink);

		for (const [index, eyeGroup] of eyes.entries()) {
			eyeGroup.scale.set(1, blink, 1);
			eyeGroup.rotation.z = 0;
			eyeGroup.position.x = (index === 0 ? -0.22 : 0.22) + lookX * 0.044;
			eyeGroup.position.y = 0.035 + lookY * 0.032 - scanLookY * 0.05;
			eyeMeshes[index].scale.set(1, 1, 1);
		}
		smile.scale.set(sleeping ? 0.62 : 1, sleeping ? 0.62 : 1, 1);
		cheekMaterial.opacity = 0;
		cheekMaterial.emissiveIntensity = 0;

		// Two-bone leg resting & mid-air hover tuck posture
		for (const [index, leg] of legs.entries()) {
			const sign = index === 0 ? -1 : 1;
			const phaseOffset = index * Math.PI;
			const hoverLift = stageMix * 0.1 + hopFlight * 0.38;
			const swing = Math.sin(time * 1.55 + phaseOffset) * 0.045 * motionScale;
			leg.rotation.set(
				-hoverLift + swing - (sleeping ? 0.06 : 0),
				sign * 0.06,
				sign * (0.045 + stageMix * 0.03 + hopFlight * 0.06),
			);
			// Knee bends naturally backward during hover/flight!
			calves[index].rotation.set(
				hoverLift * 1.45 + Math.max(0, -swing * 0.8),
				0,
				0,
			);
			// Ankle points gently downward in hover
			boots[index].rotation.set(
				hoverLift * 0.45 + Math.sin(time * 1.8 + phaseOffset) * 0.03 * motionScale,
				0,
				0,
			);
		}

		// Two-bone arm & forearm & finger relaxed natural posture
		for (const [index, arm] of arms.entries()) {
			const sign = index === 0 ? -1 : 1;
			const sway = Math.sin(time * 1.6 + index * 1.4) * 0.05 * motionScale;
			arm.rotation.set(
				sway - hopFlight * 0.22,
				0,
				sign * (0.14 + Math.sin(time * 1.95) * 0.035 * motionScale + hopFlight * 0.46 + activeScanSweep * 0.12),
			);
			// Natural slight elbow curl + wrist poise
			forearms[index].rotation.set(-0.26 - sway * 0.6 - activeScanSweep * 0.15, 0, sign * 0.05);
			hands[index].rotation.set(0.08, 0, 0);
			handFingers[index].rotation.x = -0.22;
		}

		// Thruster plasma flames intensity (subtle glow on pedestal hover, bright flare on hop/action)
		let thrusterPower = sleeping ? 0 : 0.18 + stageMix * 0.28 + hopFlight * 0.95;

		energy.visible = false;
		releaseRing.visible = false;

		// Hand-held technology hologram (two-bone right arm raises gracefully to present it!)
		const showHandHolo = Boolean(technology) && !action && !sleeping;
		hologram.visible = showHandHolo;
		if (showHandHolo) {
			arms[1].rotation.set(-0.18, 0, 0.86);
			forearms[1].rotation.set(-0.42, 0, 0.42);
			hands[1].rotation.set(-0.28, 0, -0.35);
			handFingers[1].rotation.x = 0.24;

			root.updateMatrixWorld(true);
			handWorldPos.set(0, 0.06, 0).applyMatrix4(hands[1].matrixWorld);
			rootInvMatrix.copy(root.matrixWorld).invert();
			handWorldPos.applyMatrix4(rootInvMatrix);

			hologram.position.copy(handWorldPos);
			hologram.position.y += 0.56 + stageMix * 0.14;
			hologram.position.x += 0.06 + stageMix * 0.05;
			hologram.scale.setScalar(1 - stageMix * 0.16);
			hologram.rotation.y = 0.26 + Math.sin(time * 0.65) * 0.1;
			hologramRings[0].rotation.z = time * 0.72;
			hologramRings[1].rotation.z = -time * 0.48;
			scan.position.y = -0.1 + ((time * 0.24) % 1) * 0.45;
		}

		// === Upgraded Finite Articulated Actions (Wave, High-Five, Spin, Charge) ===
		if (action) {
			const nextPhase = moving ? "running" : "paused";
			if (phase !== nextPhase) {
				phase = nextPhase;
				reportRobotPhase(host, phase, commandSequence);
			}
			if (moving) actionTime += delta;
			const progress = Math.min(1, actionTime / durations[action]);
			const weight =
				progress < 0.16
					? Math.sin(((progress / 0.16) * Math.PI) / 2)
					: progress > 0.82
						? Math.sin((((1 - progress) / 0.18) * Math.PI) / 2)
						: 1;

			smile.scale.set(1.26, 1.15, 1);

			switch (action) {
				case "wave": {
					// Cheerful elbow-driven wave with wrist flutter, hip rest & happy wink + cheek blush
					const waveOsc = Math.sin(progress * Math.PI * 10);
					arms[1].rotation.set(-0.22 * weight, 0, 0.18 + weight * 1.95);
					forearms[1].rotation.set(-0.18 * weight, 0, weight * (0.38 + waveOsc * 0.52));
					hands[1].rotation.set(0, 0, waveOsc * 0.26 * weight);
					handFingers[1].rotation.x = 0.28 * weight;
					// Left arm playful hip-rest pose
					arms[0].rotation.set(0.08 * weight, 0, -0.45 * weight);
					forearms[0].rotation.set(-0.2 * weight, 0, 0.65 * weight);
					// Head tilt & joyful bounce
					head.rotation.set(-0.08 * weight, 0.14 * weight, -0.14 * weight);
					upperBody.rotation.z = -0.05 * weight + Math.sin(progress * Math.PI * 5) * 0.045 * weight;
					root.position.y += Math.abs(Math.sin(progress * Math.PI * 4)) * 0.08 * weight;
					// Cheek blush & wink
					cheekMaterial.opacity = 0.82 * weight;
					cheekMaterial.emissiveIntensity = 1.25 * weight;
					if (progress > 0.34 && progress < 0.58) {
						eyes[1].scale.set(1.1, 0.16, 1);
						eyes[0].scale.set(1.06, 1.16, 1);
					}
					break;
				}
				case "high-five": {
					// Anticipation crouch (0..0.22) -> energetic jump & palm slap -> soft knee landing
					const jump = Math.sin(Math.max(0, (progress - 0.16) / 0.7) * Math.PI);
					const crouch = progress < 0.2 ? Math.sin((progress / 0.2) * Math.PI) : 0;
					root.position.y += jump * 0.34 - crouch * 0.1;
					root.position.z = jump * 0.24;
					upperBody.rotation.x = crouch * 0.18 - jump * 0.12;
					head.rotation.set(-0.12 * weight, 0.08 * weight, -0.06 * weight);

					arms[1].rotation.set(-1.35 * weight, 0, 0.2 + 1.1 * weight);
					forearms[1].rotation.set(-0.45 * (1 - jump) - 0.15 * jump, 0, 0.25 * weight);
					hands[1].rotation.set(0.35 * weight, 0, 0);
					handFingers[1].rotation.x = 0.32 * weight;
					arms[0].rotation.set(0.35 * jump, 0, -0.5 * jump);

					// Dynamic knee tuck in air + crouch bend on takeoff
					legs[0].rotation.x = -0.45 * jump - 0.32 * crouch;
					calves[0].rotation.x = 0.85 * jump + 0.6 * crouch;
					legs[1].rotation.x = 0.22 * jump - 0.32 * crouch;
					calves[1].rotation.x = 0.45 * jump + 0.6 * crouch;

					cheekMaterial.opacity = 0.85 * weight;
					cheekMaterial.emissiveIntensity = 1.3 * weight;
					thrusterPower = Math.max(thrusterPower, jump * 1.1);
					if (progress > 0.35 && progress < 0.62) {
						// Happy squinting eyes
						eyes[0].scale.set(1.15, 0.24, 1);
						eyes[1].scale.set(1.15, 0.24, 1);
					}
					break;
				}
				case "spin": {
					// Anticipation crouch -> thruster takeoff -> silky 360° pirouette -> heroic soft landing
					const air = Math.sin(progress * Math.PI);
					const easedSpin = progress * progress * (3 - 2 * progress);
					root.rotation.y += easedSpin * Math.PI * 2;
					root.position.y += air * 0.48;
					root.rotation.z = Math.sin(progress * Math.PI * 2) * 0.12;
					head.rotation.set(-0.08 * air, 0, 0);
					// Swept graceful arms + bent elbows
					arms[0].rotation.set(-0.15 * weight, 0, -0.2 - weight * 1.15);
					arms[1].rotation.set(-0.15 * weight, 0, 0.2 + weight * 1.15);
					forearms[0].rotation.set(-0.35 * weight, 0, -0.25 * weight);
					forearms[1].rotation.set(-0.35 * weight, 0, 0.25 * weight);
					// Tucked legs in mid-air
					legs[0].rotation.x = -0.38 * air;
					legs[1].rotation.x = -0.22 * air;
					calves[0].rotation.x = 0.78 * air;
					calves[1].rotation.x = 0.62 * air;
					thrusterPower = Math.max(thrusterPower, 0.35 + air * 1.25);
					break;
				}
				case "charge": {
					// Deep focus gather (0..0.7) -> explosive arms-wide shockwave release (0.7..1.0)
					energy.visible = true;
					const isRelease = progress > 0.7;
					const release = isRelease ? (progress - 0.7) / 0.3 : 0;
					const gather = isRelease ? 1 - release : Math.min(1, progress / 0.68);
					if (isRelease) {
						releaseRing.visible = true;
						releaseRing.scale.setScalar(0.8 + release * 1.65);
						releaseMaterial.opacity = (1 - release) * 0.88;
					}
					root.position.y += weight * (0.16 + gather * 0.11);
					upperBody.rotation.x = gather * 0.14 - release * 0.24;
					head.rotation.set(gather * 0.18 - release * 0.26, 0, 0);

					// Gather: fists clenched near chest -> Release: arms flung wide!
					const armSpread = isRelease ? 1.45 * (1 - release * 0.3) : 0.48 + gather * 0.35;
					arms[0].rotation.set(-0.35 * gather, 0, -armSpread);
					arms[1].rotation.set(-0.35 * gather, 0, armSpread);
					forearms[0].rotation.set(-0.95 * gather - 0.15 * release, 0, -0.2 * gather);
					forearms[1].rotation.set(-0.95 * gather - 0.15 * release, 0, 0.2 * gather);
					handFingers[0].rotation.x = isRelease ? 0.35 : -0.85;
					handFingers[1].rotation.x = isRelease ? 0.35 : -0.85;

					// Levitation power stance
					legs[0].rotation.set(-0.2 * weight, 0, -0.18 * weight);
					legs[1].rotation.set(-0.2 * weight, 0, 0.18 * weight);
					calves[0].rotation.x = 0.36 * weight;
					calves[1].rotation.x = 0.36 * weight;

					// Focused energized eyes
					eyes[0].scale.set(1.12, 0.65 + release * 0.5, 1);
					eyes[1].scale.set(1.12, 0.65 + release * 0.5, 1);
					eyes[0].rotation.z = -0.12 * gather;
					eyes[1].rotation.z = 0.12 * gather;

					thrusterPower = Math.max(thrusterPower, 0.7 + gather * 0.9 + (isRelease ? 1.1 : 0));
					energyMaterial.opacity = (0.38 + Math.sin(progress * Math.PI * 12) * 0.16) * weight;
					particleMaterial.opacity = 0.9 * weight;
					for (const [index, ring] of chargeRings.entries()) {
						ring.scale.setScalar(1 + Math.sin(progress * Math.PI * 8 + index) * 0.12);
						ring.position.y = -0.35 + index * 0.36 + Math.sin(progress * Math.PI * 4) * 0.14;
					}
					for (let i = 0; i < particleCount; i++) {
						const travel = (i / particleCount + progress * 2.5) % 1;
						const angle = i * 2.399 + progress * 3.4;
						const radius = (1 - travel) * 1.02 + 0.15;
						particlePositions[i * 3] = Math.cos(angle) * radius;
						particlePositions[i * 3 + 1] = -0.5 + travel * 1.65;
						particlePositions[i * 3 + 2] = Math.sin(angle) * radius;
					}
					particleGeometry.attributes.position.needsUpdate = true;
					break;
				}
			}
			host.dataset.robotPose = action;
			if (moving && progress >= 1) {
				action = undefined;
				energy.visible = false;
				phase = "complete";
				wake();
				host.dataset.robotPose = "idle";
				reportRobotPhase(host, "complete", commandSequence);
			}
		}

		// Secondary spring-lag physics for crown antenna + orb pulse
		const headVelY = delta > 0 ? (head.rotation.y - prevHeadY) / delta : 0;
		const rootVelY = delta > 0 ? (root.position.y - prevRootY) / delta : 0;
		prevHeadY = head.rotation.y;
		prevRootY = root.position.y;
		const targetAntZ = THREE.MathUtils.clamp(
			-headVelY * 0.08 - root.rotation.z * 1.2 + Math.sin(time * 2.3) * 0.045 * motionScale,
			-0.38,
			0.38,
		);
		const targetAntX = THREE.MathUtils.clamp(
			-rootVelY * 0.16 + Math.cos(time * 1.9) * 0.04 * motionScale,
			-0.32,
			0.32,
		);
		const antDamp = delta > 0 ? 1 - Math.exp(-delta * 9) : 1;
		antennaSwayZ = THREE.MathUtils.lerp(antennaSwayZ, targetAntZ, antDamp);
		antennaSwayX = THREE.MathUtils.lerp(antennaSwayX, targetAntX, antDamp);
		antennaPivot.rotation.set(antennaSwayX, 0, antennaSwayZ);
		antennaOrb.scale.setScalar(1 + Math.sin(time * 3.2) * 0.065 * motionScale);

		// Animate jetpack & boot thruster plasma cones
		const flameVisible = thrusterPower > 0.08 && effectiveScan < 0.85;
		const flameFlicker = 0.86 + 0.24 * Math.sin(time * 28.0);
		flameMaterial.opacity = Math.min(0.62, thrusterPower * 0.36);
		for (const flame of jetFlames) {
			flame.visible = flameVisible;
			flame.scale.set(
				0.75 + thrusterPower * 0.28,
				(0.35 + thrusterPower * 0.85) * flameFlicker,
				0.75 + thrusterPower * 0.28,
			);
		}
		for (const flame of bootFlames) {
			flame.visible = flameVisible && thrusterPower > 0.3;
			flame.scale.set(
				0.7 + thrusterPower * 0.2,
				(0.25 + thrusterPower * 0.72) * flameFlicker,
				0.7 + thrusterPower * 0.2,
			);
		}

		// Sync world-space clipping plane and floating scan reticle after pose transforms
		object.updateWorldMatrix(true, false);
		root.updateWorldMatrix(true, false);
		const scanLocalY = -0.06 + effectiveScan * 2.66;
		if (isScanning) {
			scanProbe.set(0, scanLocalY, 0).applyMatrix4(root.matrixWorld);
			physicalClipPlane.constant = -scanProbe.y;
			hologramUniforms.uScanY.value = scanProbe.y;
		} else {
			physicalClipPlane.constant = 999;
			hologramUniforms.uScanY.value = -999;
		}

		for (const twin of hologramTwins) twin.visible = isScanning;
		const allowShadow = effectiveScan < 0.72;
		for (const item of physicalParts) item.mesh.castShadow = allowShadow && item.castShadow;

		const showReticle = effectiveScan > 0.02 && effectiveScan < 0.98;
		scanReticle.visible = showReticle;
		if (showReticle) {
			scanReticle.position.y = scanLocalY;
			scanReticle.rotation.y = time * 0.35;
			const edgeFade =
				THREE.MathUtils.smoothstep(effectiveScan, 0.02, 0.09) *
				(1 - THREE.MathUtils.smoothstep(effectiveScan, 0.91, 0.98));
			reticleMat.opacity = 0.85 * edgeFade;
		}
	};

	setSleeping(false);
	setTheme(false);
	update(0, 0, false, false, 0, 0);

	return {
		object,
		head,
		arms,
		hands,
		update,
		wake,
		attention,
		clearAttention,
		syncCommand,
		cancelAction,
		setMotion,
		setTechnology,
		setTheme,
		getAnchorWorldPositions,
	};
}
