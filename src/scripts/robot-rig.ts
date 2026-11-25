import * as THREE from "three";
import type { TechStackItem } from "../data/personal";
import type { RobotCommand } from "../data/robot";
import { cancelRobotCommand, readRobotCommand, reportRobotPhase } from "./workstation-actions";

export type TwinViewMode = "solid" | "twin" | "xray";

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
	float fresnel = pow(1.0 - ndv, 2.0);

	float fineScan = 0.56 + 0.44 * sin(vWorldPos.y * 68.0 - uTime * 5.2);
	float sweepBand = smoothstep(0.65, 1.0, sin(vWorldPos.y * 5.5 - uTime * 2.1) * 0.5 + 0.5);

	float distToCut = abs(vWorldPos.y - uScanY);
	float cutLine = exp(-distToCut * 28.0);

	float flicker = 0.95 + 0.05 * sin(uTime * 16.0 + vWorldPos.y * 8.0);

	vec3 col = mix(uBaseColor, uRimColor, clamp(fresnel * 1.15 + sweepBand * 0.25, 0.0, 1.0));
	col = mix(col, uCutColor, clamp(cutLine * 1.1, 0.0, 1.0));

	float baseAlpha = mix(0.18, 0.26, uLightMode);
	float alpha = (baseAlpha + fresnel * 0.72 + sweepBand * 0.14) * fineScan * flicker + cutLine * 0.92;
	gl_FragColor = vec4(col, clamp(alpha * uActive, 0.0, 0.96));
}
`;

const XRAY_SHELL_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uRimColor;
uniform float uOpacity;
uniform float uTime;
uniform float uMode; // 0 = twin blueprint, 1 = x-ray glass

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

void main() {
	vec3 n = normalize(vWorldNormal);
	vec3 v = normalize(vViewDir);
	float ndv = clamp(abs(dot(n, v)), 0.0, 1.0);
	float fresnel = pow(1.0 - ndv, mix(1.9, 2.45, uMode));

	float grid = 0.78 + 0.22 * sin(vWorldPos.y * 44.0 - uTime * 3.0);
	vec3 col = mix(uColor, uRimColor, clamp(fresnel * 1.25, 0.0, 1.0));
	float alpha = (uOpacity + fresnel * mix(0.58, 0.72, uMode)) * mix(grid, 1.0, uMode * 0.6);
	gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
}
`;

/** Smooth Q-version chibi pet companion with Digital Twin blueprint/X-Ray modes, internal reactor core, and laser hologram scan shader. */
export function createRobotRig(
	host: HTMLElement,
	resources: RobotResources,
	surfaces: RobotSurfaces,
) {
	const object = new THREE.Group();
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

	// Digital Twin / X-Ray translucent shell shader
	const twinShellUniforms = {
		uColor: { value: new THREE.Color(0x164a4d) },
		uRimColor: { value: new THREE.Color(0x8bf6c9) },
		uOpacity: { value: 0.1 },
		uTime: { value: 0 },
		uMode: { value: 0 },
	};
	const twinShellShader = new THREE.ShaderMaterial({
		vertexShader: HOLOGRAM_VERTEX,
		fragmentShader: XRAY_SHELL_FRAGMENT,
		uniforms: twinShellUniforms,
		transparent: true,
		depthWrite: false,
		side: THREE.FrontSide,
	});
	resources.materials.add(twinShellShader);

	const blueprintWireMat = new THREE.LineBasicMaterial({
		color: 0x7ef7cc,
		transparent: true,
		opacity: 0.42,
		depthWrite: false,
	});
	resources.materials.add(blueprintWireMat);

	// Soft vinyl-toy ceramic surfaces
	const toyMat = (
		color: number,
		roughness = 0.28,
		metalness = 0.08,
		emissive = 0x000000,
		emissiveIntensity = 0,
	) => {
		const m = new THREE.MeshStandardMaterial({
			color,
			roughness,
			metalness,
			emissive,
			emissiveIntensity,
			clippingPlanes: [physicalClipPlane],
			clipShadows: true,
		});
		resources.materials.add(m);
		return m;
	};

	const pearlShell = toyMat(0xeef8f3, 0.24, 0.06);
	const softLilac = toyMat(0xc8b8f2, 0.3, 0.08);
	const softMint = toyMat(0x88f5c8, 0.26, 0.1);
	const deepSlate = toyMat(0x233338, 0.34, 0.22);
	const visorGlass = toyMat(0x0b161b, 0.12, 0.28);
	const eyeGlow = toyMat(0x9affda, 0.18, 0.05, 0x5af2be, 1.55);
	const sparkleWhite = toyMat(0xffffff, 0.1, 0.0, 0xffffff, 1.8);
	const blushPink = new THREE.MeshStandardMaterial({
		color: 0xff9ec2,
		emissive: 0xff6e9f,
		emissiveIntensity: 0.65,
		roughness: 0.35,
		transparent: true,
		opacity: 0.72,
		clippingPlanes: [physicalClipPlane],
	});
	resources.materials.add(blushPink);

	// Internal Digital Twin X-Ray reactor/neural skeleton materials
	const coreCyanMat = new THREE.MeshBasicMaterial({
		color: 0x8bf6c9,
		transparent: true,
		opacity: 0.92,
		toneMapped: false,
	});
	const coreLilacMat = new THREE.MeshBasicMaterial({
		color: 0xc2b0ff,
		transparent: true,
		opacity: 0.88,
		toneMapped: false,
	});
	const coreHaloMat = new THREE.MeshBasicMaterial({
		color: 0x62f2d2,
		transparent: true,
		opacity: 0.35,
		depthWrite: false,
		toneMapped: false,
		side: THREE.DoubleSide,
	});
	resources.materials.add(coreCyanMat);
	resources.materials.add(coreLilacMat);
	resources.materials.add(coreHaloMat);

	const flameMaterial = new THREE.MeshBasicMaterial({
		color: 0x89ffe2,
		transparent: true,
		opacity: 0.35,
		depthWrite: false,
		toneMapped: false,
	});
	resources.materials.add(flameMaterial);

	const sharedGlowRef = surfaces.glow instanceof THREE.MeshStandardMaterial ? surfaces.glow : null;

	const physicalParts: {
		mesh: THREE.Mesh;
		solidMaterial: THREE.Material;
		castShadow: boolean;
		canTwinSwap: boolean;
	}[] = [];
	const hologramTwins: THREE.Mesh[] = [];
	const blueprintEdges: THREE.LineSegments[] = [];

	const addPart = (
		geometry: THREE.BufferGeometry,
		material: THREE.Material,
		parent: THREE.Object3D,
		position: [number, number, number] = [0, 0, 0],
		scale: [number, number, number] = [1, 1, 1],
		withHologram = true,
		withBlueprint = false,
	) => {
		resources.geometries.add(geometry);
		const result = new THREE.Mesh(geometry, material);
		result.position.set(...position);
		result.scale.set(...scale);
		result.castShadow = true;
		result.receiveShadow = true;
		parent.add(result);
		if (withHologram) {
			physicalParts.push({
				mesh: result,
				solidMaterial: material,
				castShadow: true,
				canTwinSwap: material !== eyeGlow && material !== sparkleWhite,
			});
			const twin = new THREE.Mesh(geometry, hologramShader);
			twin.scale.setScalar(1.007);
			twin.castShadow = false;
			twin.receiveShadow = false;
			twin.userData.ignorePicking = true;
			twin.renderOrder = 4;
			twin.visible = false;
			result.add(twin);
			hologramTwins.push(twin);
		}
		if (withBlueprint) {
			const edgeGeo = new THREE.EdgesGeometry(geometry, 24);
			resources.geometries.add(edgeGeo);
			const edgeLines = new THREE.LineSegments(edgeGeo, blueprintWireMat);
			edgeLines.scale.setScalar(1.012);
			edgeLines.userData.ignorePicking = true;
			edgeLines.visible = false;
			result.add(edgeLines);
			blueprintEdges.push(edgeLines);
		}
		return result;
	};

	const smoothSphere = (
		r: number,
		material: THREE.Material,
		parent: THREE.Object3D,
		pos: [number, number, number] = [0, 0, 0],
		scale: [number, number, number] = [1, 1, 1],
		withHologram = true,
		withBlueprint = false,
	) =>
		addPart(
			new THREE.SphereGeometry(r, 32, 24),
			material,
			parent,
			pos,
			scale,
			withHologram,
			withBlueprint,
		);

	const smoothCapsule = (
		r: number,
		len: number,
		material: THREE.Material,
		parent: THREE.Object3D,
		pos: [number, number, number] = [0, 0, 0],
		scale: [number, number, number] = [1, 1, 1],
		withHologram = true,
		withBlueprint = false,
	) =>
		addPart(
			new THREE.CapsuleGeometry(r, len, 12, 22),
			material,
			parent,
			pos,
			scale,
			withHologram,
			withBlueprint,
		);

	// === 1. Chubby Stubby Bean-Legs & Marshmallow Paw-Feet ===
	const legs: THREE.Group[] = [];
	const feet: THREE.Group[] = [];
	const bootFlames: THREE.Mesh[] = [];
	const internalJointNodes: THREE.Mesh[] = [];

	for (const side of [-1, 1]) {
		const leg = new THREE.Group();
		leg.position.set(side * 0.21, 0.43, 0.02);
		root.add(leg);

		smoothCapsule(0.115, 0.14, pearlShell, leg, [0, -0.11, 0], [1, 1, 1.04], true, true);
		const ankleRing = addPart(
			new THREE.TorusGeometry(0.108, 0.024, 12, 28),
			softMint,
			leg,
			[0, -0.22, 0],
		);
		ankleRing.rotation.x = Math.PI / 2;

		// Internal hip servo node (revealed in TWIN / X-RAY mode!)
		const hipNode = addPart(
			new THREE.OctahedronGeometry(0.055),
			coreLilacMat,
			leg,
			[0, -0.02, 0],
			[1, 1, 1],
			false,
		);
		hipNode.visible = false;
		hipNode.castShadow = false;
		hipNode.userData.ignorePicking = true;
		internalJointNodes.push(hipNode);

		const foot = new THREE.Group();
		foot.position.set(0, -0.27, 0.03);
		leg.add(foot);

		smoothSphere(0.165, pearlShell, foot, [0, -0.04, 0.04], [0.92, 0.66, 1.24], true, true);
		smoothSphere(0.125, softLilac, foot, [0, -0.045, 0.155], [0.94, 0.62, 0.85]);
		const soleRim = addPart(
			new THREE.TorusGeometry(0.12, 0.018, 10, 28),
			eyeGlow,
			foot,
			[0, -0.125, 0.04],
			[0.95, 1.25, 1],
		);
		soleRim.rotation.x = Math.PI / 2;
		smoothSphere(0.12, deepSlate, foot, [0, -0.125, 0.04], [0.96, 0.26, 1.22]);

		const bootFlame = addPart(
			new THREE.ConeGeometry(0.082, 0.22, 16, 1, true),
			flameMaterial,
			foot,
			[0, -0.22, 0.04],
			[1, 1, 1],
			false,
		);
		bootFlame.rotation.x = Math.PI;
		bootFlame.castShadow = false;
		bootFlame.receiveShadow = false;
		bootFlame.userData.ignorePicking = true;
		bootFlames.push(bootFlame);

		legs.push(leg);
		feet.push(foot);
	}

	// === 2. Plump Pear-Shaped Chubby Pet Body + Internal X-Ray Reactor Core ===
	const upperBody = new THREE.Group();
	upperBody.position.set(0, 0.44, 0);
	root.add(upperBody);

	const bellyPoints = [
		new THREE.Vector2(0.0, 0.0),
		new THREE.Vector2(0.24, 0.02),
		new THREE.Vector2(0.41, 0.12),
		new THREE.Vector2(0.465, 0.27),
		new THREE.Vector2(0.445, 0.44),
		new THREE.Vector2(0.37, 0.58),
		new THREE.Vector2(0.24, 0.66),
		new THREE.Vector2(0.0, 0.68),
	];
	const bellyGeo = new THREE.LatheGeometry(bellyPoints, 36);
	addPart(bellyGeo, pearlShell, upperBody, [0, -0.02, 0], [1.04, 1, 0.96], true, true);

	const collar = addPart(
		new THREE.TorusGeometry(0.31, 0.068, 16, 36),
		softLilac,
		upperBody,
		[0, 0.61, 0.01],
		[1.04, 0.96, 1],
		true,
		true,
	);
	collar.rotation.x = Math.PI / 2;

	smoothSphere(0.25, softMint, upperBody, [0, 0.28, 0.36], [1.05, 0.92, 0.36]);
	addPart(new THREE.TorusGeometry(0.115, 0.022, 12, 32), pearlShell, upperBody, [0, 0.28, 0.438]);
	const coreGem = smoothSphere(0.088, eyeGlow, upperBody, [0, 0.28, 0.435], [1, 1, 0.45]);

	smoothSphere(0.26, softLilac, upperBody, [0, 0.33, -0.34], [1.05, 0.96, 0.68], true, true);
	const tail = smoothSphere(0.105, softMint, upperBody, [0, 0.13, -0.43], [1, 0.92, 1.08]);

	// === INTERNAL DIGITAL TWIN REACTOR & NEURAL SPINE (shines through in TWIN / X-RAY mode!) ===
	const bodyInternalCore = new THREE.Group();
	bodyInternalCore.position.set(0, 0.31, 0);
	bodyInternalCore.visible = false;
	bodyInternalCore.userData.ignorePicking = true;
	upperBody.add(bodyInternalCore);

	const reactorCrystal = addPart(
		new THREE.OctahedronGeometry(0.135, 0),
		coreCyanMat,
		bodyInternalCore,
		[0, 0, 0],
		[1, 1.15, 1],
		false,
	);
	const reactorGyroA = addPart(
		new THREE.TorusGeometry(0.21, 0.014, 10, 36),
		coreLilacMat,
		bodyInternalCore,
		[0, 0, 0],
		[1, 1, 1],
		false,
	);
	const reactorGyroB = addPart(
		new THREE.TorusGeometry(0.26, 0.011, 10, 36),
		coreCyanMat,
		bodyInternalCore,
		[0, 0, 0],
		[1, 1, 1],
		false,
	);
	// Glowing vertical neural spine conduit up into the head
	addPart(
		new THREE.CylinderGeometry(0.032, 0.042, 0.56, 12),
		coreHaloMat,
		bodyInternalCore,
		[0, 0.3, -0.02],
		[1, 1, 1],
		false,
	);
	// Spine telemetry vertebrae rings
	for (let v = 0; v < 4; v++) {
		const ring = addPart(
			new THREE.TorusGeometry(0.068 - v * 0.005, 0.01, 8, 20),
			v % 2 === 0 ? coreCyanMat : coreLilacMat,
			bodyInternalCore,
			[0, 0.12 + v * 0.12, -0.02],
			[1, 1, 1],
			false,
		);
		ring.rotation.x = Math.PI / 2;
	}
	// Shoulder power conduits
	for (const side of [-1, 1]) {
		const conduit = addPart(
			new THREE.CylinderGeometry(0.018, 0.018, 0.38, 8),
			coreHaloMat,
			bodyInternalCore,
			[side * 0.22, 0.14, 0],
			[1, 1, 1],
			false,
		);
		conduit.rotation.z = side * 1.18;
	}

	const jetFlames: THREE.Mesh[] = [];
	for (const side of [-1, 1]) {
		const jetPod = smoothCapsule(0.068, 0.08, deepSlate, upperBody, [side * 0.125, 0.19, -0.42]);
		jetPod.rotation.x = 0.22;
		const jetRim = addPart(
			new THREE.TorusGeometry(0.064, 0.014, 10, 24),
			eyeGlow,
			upperBody,
			[side * 0.125, 0.125, -0.435],
		);
		jetRim.rotation.x = Math.PI / 2 + 0.22;

		const flame = addPart(
			new THREE.ConeGeometry(0.072, 0.3, 14, 1, true),
			flameMaterial,
			upperBody,
			[side * 0.125, -0.02, -0.46],
			[1, 1, 1],
			false,
		);
		flame.rotation.x = Math.PI + 0.22;
		flame.castShadow = false;
		flame.receiveShadow = false;
		flame.userData.ignorePicking = true;
		jetFlames.push(flame);
	}

	// === 3. Chubby Rounded Flipper / Marshmallow Mitten Arms ===
	const arms: THREE.Group[] = [];
	const forearms: THREE.Group[] = [];
	const hands: THREE.Group[] = [];

	for (const side of [-1, 1]) {
		const arm = new THREE.Group();
		arm.position.set(side * 0.46, 0.47, 0.02);
		upperBody.add(arm);

		smoothSphere(0.125, softMint, arm, [0, 0, 0], [1.05, 0.98, 1.05]);
		smoothCapsule(0.098, 0.12, pearlShell, arm, [side * 0.04, -0.12, 0], [1, 1, 1], true, true);

		const shoulderNode = addPart(
			new THREE.OctahedronGeometry(0.052),
			coreCyanMat,
			arm,
			[0, 0, 0],
			[1, 1, 1],
			false,
		);
		shoulderNode.visible = false;
		shoulderNode.castShadow = false;
		shoulderNode.userData.ignorePicking = true;
		internalJointNodes.push(shoulderNode);

		const forearm = new THREE.Group();
		forearm.position.set(side * 0.05, -0.22, 0);
		arm.add(forearm);

		smoothCapsule(0.102, 0.12, pearlShell, forearm, [0, -0.1, 0.01], [1.02, 1, 1.06], true, true);
		const wristBand = addPart(
			new THREE.TorusGeometry(0.098, 0.022, 10, 26),
			softLilac,
			forearm,
			[0, -0.03, 0.01],
		);
		wristBand.rotation.x = Math.PI / 2;

		const hand = new THREE.Group();
		hand.position.set(0, -0.22, 0.015);
		forearm.add(hand);

		smoothSphere(0.115, pearlShell, hand, [0, -0.02, 0], [0.96, 1.05, 0.94]);
		smoothSphere(0.052, softMint, hand, [-side * 0.09, -0.01, 0.045], [1, 1.15, 0.95]);
		smoothSphere(0.046, eyeGlow, hand, [0, 0.035, 0.075], [1, 0.8, 0.45]);

		arms.push(arm);
		forearms.push(forearm);
		hands.push(hand);
	}

	// === 4. Big Plump Q-Version Head + Wiggling Pet Ears + Internal Neural Brain Crystal ===
	const head = new THREE.Group();
	head.position.set(0, 1.05, 0.01);
	upperBody.add(head);

	smoothSphere(0.62, pearlShell, head, [0, 0.05, -0.02], [1.14, 0.92, 1.0], true, true);

	const headBand = addPart(
		new THREE.TorusGeometry(0.635, 0.055, 16, 48, Math.PI * 1.15),
		softLilac,
		head,
		[0, 0.06, -0.03],
		[1.1, 0.92, 1],
	);
	headBand.rotation.z = -Math.PI * 0.075;

	for (const side of [-1, 1]) {
		smoothSphere(0.155, softLilac, head, [side * 0.69, 0.02, -0.02], [0.55, 1.05, 1.05]);
		const earRing = addPart(
			new THREE.TorusGeometry(0.115, 0.018, 10, 28),
			eyeGlow,
			head,
			[side * 0.75, 0.02, -0.02],
		);
		earRing.rotation.y = Math.PI / 2;
	}

	const petEars: THREE.Group[] = [];
	for (const side of [-1, 1]) {
		const ear = new THREE.Group();
		ear.position.set(side * 0.42, 0.5, -0.02);
		ear.rotation.z = -side * 0.34;
		ear.rotation.x = 0.08;
		head.add(ear);

		smoothCapsule(0.145, 0.14, softLilac, ear, [0, 0.1, 0], [1.02, 1.06, 0.72], true, true);
		smoothCapsule(0.085, 0.09, softMint, ear, [0, 0.09, 0.072], [0.95, 1.0, 0.45]);
		petEars.push(ear);
	}

	// Internal Floating AI Neural Crystal inside Head (visible in TWIN / X-RAY mode!)
	const headInternalCore = new THREE.Group();
	headInternalCore.position.set(0, 0.12, -0.06);
	headInternalCore.visible = false;
	headInternalCore.userData.ignorePicking = true;
	head.add(headInternalCore);

	const brainCrystal = addPart(
		new THREE.IcosahedronGeometry(0.19, 0),
		coreLilacMat,
		headInternalCore,
		[0, 0, 0],
		[1, 1, 1],
		false,
	);
	const brainRing = addPart(
		new THREE.TorusGeometry(0.32, 0.012, 10, 40),
		coreCyanMat,
		headInternalCore,
		[0, 0, 0],
		[1, 1, 1],
		false,
	);
	brainRing.rotation.x = Math.PI / 2.4;

	for (const coreGroup of [bodyInternalCore, headInternalCore]) {
		coreGroup.traverse((part) => {
			part.castShadow = false;
			part.receiveShadow = false;
		});
	}

	// Curved glossy dark-obsidian pill visor + concentric soft-mint trim
	smoothSphere(0.566, softMint, head, [0, 0.02, 0.142], [1.04, 0.72, 0.87]);
	smoothSphere(0.555, visorGlass, head, [0, 0.02, 0.17], [1.02, 0.69, 0.88]);

	const faceAnchor = new THREE.Group();
	faceAnchor.position.set(0, 0.02, 0.625);
	head.add(faceAnchor);

	const eyes: THREE.Group[] = [];
	const happyArcs: THREE.Mesh[] = [];

	for (const side of [-1, 1]) {
		const eyeGroup = new THREE.Group();
		eyeGroup.position.set(side * 0.215, 0.045, 0.01);
		eyeGroup.rotation.y = side * 0.18;
		faceAnchor.add(eyeGroup);

		smoothSphere(0.115, eyeGlow, eyeGroup, [0, 0, 0], [0.88, 1.12, 0.32], false);
		smoothSphere(0.036, sparkleWhite, eyeGroup, [-0.028, 0.045, 0.034], [1, 1, 0.5], false);
		smoothSphere(0.018, sparkleWhite, eyeGroup, [0.032, -0.04, 0.033], [1, 1, 0.5], false);
		eyes.push(eyeGroup);

		const happyArc = addPart(
			new THREE.TorusGeometry(0.088, 0.024, 10, 22, Math.PI),
			eyeGlow,
			faceAnchor,
			[side * 0.215, 0.02, 0.02],
			[1.05, 0.92, 0.5],
			false,
		);
		happyArc.rotation.y = side * 0.18;
		happyArc.visible = false;
		happyArc.castShadow = false;
		happyArcs.push(happyArc);

		const cheek = smoothSphere(
			0.072,
			blushPink,
			faceAnchor,
			[side * 0.31, -0.095, -0.056],
			[1.22, 0.62, 0.24],
			false,
		);
		cheek.rotation.y = side * 0.3;
		cheek.castShadow = false;
	}

	const smile = addPart(
		new THREE.TorusGeometry(0.078, 0.019, 10, 22, Math.PI),
		eyeGlow,
		faceAnchor,
		[0, -0.075, 0.038],
		[1, 0.9, 0.5],
		false,
	);
	smile.rotation.z = Math.PI;
	smile.castShadow = false;

	const antennaPivot = new THREE.Group();
	antennaPivot.position.set(0, 0.59, -0.02);
	head.add(antennaPivot);
	smoothSphere(0.068, softLilac, antennaPivot, [0, 0, 0], [1.1, 0.6, 1.1]);
	const stalk = smoothCapsule(0.024, 0.15, softLilac, antennaPivot, [0.02, 0.11, 0]);
	stalk.rotation.z = -0.18;
	const antennaOrb = smoothSphere(0.088, eyeGlow, antennaPivot, [0.048, 0.23, 0], [1.05, 1.05, 1.05]);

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
			corner.position.set(sx * 0.86, 0, sz * 0.72);
			const b1 = new THREE.Mesh(reticleBarGeo, reticleMat);
			b1.position.x = -sx * 0.15;
			const b2 = new THREE.Mesh(reticleSideGeo, reticleMat);
			b2.position.z = -sz * 0.15;
			corner.add(b1, b2);
			scanReticle.add(corner);
		}
	}
	const scanRingMesh = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.01, 6, 64), reticleMat);
	resources.geometries.add(scanRingMesh.geometry);
	scanRingMesh.rotation.x = Math.PI / 2;
	scanReticle.add(scanRingMesh);

	// === 6. Charge Action Energy Rings & Particles ===
	const energy = new THREE.Group();
	energy.userData.ignorePicking = true;
	energy.position.y = 1.02;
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
		const ring = addPart(
			new THREE.TorusGeometry(0.8 + index * 0.18, 0.014, 6, 48),
			energyMaterial,
			energy,
			[0, -0.3 + index * 0.34, 0],
			[1, 1, 1],
			false,
		);
		ring.rotation.x = Math.PI / 2;
		return ring;
	});
	const releaseMaterial = energyMaterial.clone();
	resources.materials.add(releaseMaterial);
	const releaseRing = addPart(
		chargeRings[1].geometry,
		releaseMaterial,
		energy,
		[0, 0.12, 0],
		[1, 1, 1],
		false,
	);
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

	addPart(new THREE.PlaneGeometry(0.66, 0.66), hologramMaterial, hologram, [0, 0.16, 0], [1, 1, 1], false);
	addPart(
		new THREE.CylinderGeometry(0.35, 0.055, 0.5, 24, 1, true),
		hologramVolume,
		hologram,
		[0, -0.18, 0],
		[1, 1, 1],
		false,
	);
	const hologramRings = [0, 1].map((index) => {
		const ring = addPart(
			new THREE.TorusGeometry(index ? 0.35 : 0.19, 0.009, 6, 48, Math.PI * 1.7),
			hologramLine,
			hologram,
			[0, index ? 0.2 : -0.29, 0],
			[1, 1, 1],
			false,
		);
		ring.rotation.x = Math.PI / 2;
		return ring;
	});
	const scan = addPart(
		new THREE.PlaneGeometry(0.64, 0.012),
		hologramLine,
		hologram,
		[0, 0, 0.025],
		[1, 1, 1],
		false,
	);
	for (const decoration of [hologram, energy, scanReticle]) {
		decoration.traverse((part) => {
			part.castShadow = false;
			part.receiveShadow = false;
		});
	}

	let twinMode: TwinViewMode = "solid";
	const setTwinMode = (mode: TwinViewMode) => {
		twinMode = mode;
		const isSolid = mode === "solid";
		const isXray = mode === "xray";
		const isTwin = mode === "twin";

		twinShellUniforms.uMode.value = isXray ? 1 : 0;
		twinShellUniforms.uOpacity.value = isXray ? 0.08 : 0.16;

		for (const item of physicalParts) {
			if (!item.canTwinSwap) continue;
			item.mesh.material = isSolid ? item.solidMaterial : twinShellShader;
			item.mesh.castShadow = isSolid && item.castShadow;
		}
		for (const edge of blueprintEdges) {
			edge.visible = isTwin;
		}
		const showCore = !isSolid;
		bodyInternalCore.visible = showCore;
		headInternalCore.visible = showCore;
		for (const node of internalJointNodes) node.visible = showCore;
		coreCyanMat.opacity = isXray ? 0.96 : 0.62;
		coreLilacMat.opacity = isXray ? 0.92 : 0.58;
		coreHaloMat.opacity = isXray ? 0.44 : 0.24;
	};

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
			twinShellUniforms.uColor.value.set(0x0f7c5d);
			twinShellUniforms.uRimColor.value.set(0x10a479);
			blueprintWireMat.color.set(0x0d8864);
			coreCyanMat.color.set(0x0d9d73);
			coreLilacMat.color.set(0x765ec9);
			reticleMat.color.set(0x0e9d72);
			flameMaterial.color.set(0x12b382);
		} else {
			hologramUniforms.uBaseColor.value.set(0x1bb8b0);
			hologramUniforms.uRimColor.value.set(accentHex || "#8bf6c9");
			hologramUniforms.uCutColor.value.set(0xe4fff5);
			twinShellUniforms.uColor.value.set(0x164a4d);
			twinShellUniforms.uRimColor.value.set(accentHex || "#8bf6c9");
			blueprintWireMat.color.set(accentHex || "#8bf6c9");
			coreCyanMat.color.set(0x8bf6c9);
			coreLilacMat.color.set(0xc2b0ff);
			reticleMat.color.set(accentHex || "#8bf6c9");
			flameMaterial.color.set(0x89ffe2);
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
	let keyReaction = 0;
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
	const nudgeKeyboardReaction = () => {
		wake();
		keyReaction = 1;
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
		anchorHead.set(-0.84, 1.56, 0.1).applyMatrix4(root.matrixWorld);
		anchorTorso.set(-0.66, 0.78, 0.1).applyMatrix4(root.matrixWorld);
		anchorArm.set(0.92, 0.94, 0.1).applyMatrix4(root.matrixWorld);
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
		if (keyReaction > 0) keyReaction = Math.max(0, keyReaction - delta * 3.4);

		if (sharedGlowRef) {
			eyeGlow.emissiveIntensity = 1.45 + Math.sin(time * 2.4) * 0.16 + keyReaction * 0.35;
		}

		// Animate internal Digital Twin reactor gyros & brain crystal!
		twinShellUniforms.uTime.value = time;
		if (bodyInternalCore.visible) {
			reactorCrystal.rotation.y = time * 1.6;
			reactorCrystal.rotation.x = Math.sin(time * 1.1) * 0.35;
			reactorGyroA.rotation.x = time * 1.3;
			reactorGyroA.rotation.y = time * 0.8;
			reactorGyroB.rotation.z = -time * 1.05;
			reactorGyroB.rotation.x = Math.PI / 2 + Math.sin(time * 0.9) * 0.4;
			brainCrystal.rotation.y = -time * 1.2;
			brainCrystal.rotation.z = time * 0.6;
			brainRing.rotation.z = time * 1.4;
			for (const [idx, node] of internalJointNodes.entries()) {
				node.rotation.y = time * 1.5 + idx;
			}
		}

		const effectiveScan = THREE.MathUtils.clamp(scanProgress, 0, 1);
		const isScanning = effectiveScan > 0.008 && twinMode === "solid";

		hologramUniforms.uTime.value = time;
		hologramUniforms.uActive.value = isScanning ? 1 : 0;

		const nextPresentation =
			twinMode !== "solid"
				? twinMode
				: effectiveScan < 0.03
					? "physical"
					: effectiveScan > 0.96
						? "hologram"
						: "scan";
		if (presentationState !== nextPresentation) {
			presentationState = nextPresentation;
			host.dataset.robotStoryPresentation = presentationState;
		}

		const canTrack = moving && !sleeping && !action;
		const damping = delta > 0 ? 1 - Math.exp(-delta * 7.5) : 1;
		const motionScale = calm ? 0.55 : 1;
		lookX = THREE.MathUtils.lerp(lookX, canTrack ? desired.x * motionScale : 0, damping);
		lookY = THREE.MathUtils.lerp(lookY, canTrack ? desired.y * motionScale : 0, damping);

		const hopFlight = Math.sin(THREE.MathUtils.clamp(stageMix, 0, 1) * Math.PI);
		const activeScanSweep =
			effectiveScan > 0.04 && effectiveScan < 0.96 ? Math.sin(effectiveScan * Math.PI) : 0;

		const breath = Math.sin(time * (sleeping ? 1.15 : 2.3));
		const bobAmp = (sleeping ? 0.025 : stageMix > 0.4 ? 0.075 : 0.09) * motionScale;
		root.position.set(
			0,
			breath * bobAmp - (sleeping ? 0.04 : 0) + stageMix * 0.07 + keyReaction * 0.05,
			0,
		);
		root.rotation.set(
			hopFlight * 0.16,
			Math.sin(time * 0.78) * (0.08 - stageMix * 0.03) * motionScale,
			sleeping ? -0.05 : Math.sin(time * 1.15) * 0.032 * motionScale,
		);
		const squish = breath * 0.018 * motionScale - keyReaction * 0.025;
		root.scale.set(1 + squish * 0.65, 1 - squish, 1 + squish * 0.65);

		upperBody.position.y = 0.44;
		upperBody.rotation.set(
			(sleeping ? 0.1 : -0.02 + breath * 0.025) + hopFlight * 0.1,
			lookX * 0.16 + Math.sin(time * 0.9) * 0.04 * motionScale,
			-lookX * 0.04,
		);

		coreGem.scale.setScalar(1 + Math.sin(time * 3.1) * 0.08 * motionScale + keyReaction * 0.16);
		tail.position.x = Math.sin(time * 5.2) * 0.025 * motionScale;
		tail.position.y = 0.13 + Math.abs(Math.sin(time * 2.6)) * 0.015 * motionScale;

		const scanLookY = activeScanSweep * (effectiveScan - 0.45) * 0.24;
		head.rotation.set(
			sleeping ? 0.28 : -lookY * 0.22 - scanLookY + breath * 0.03 + keyReaction * 0.08,
			lookX * 0.4 + Math.sin(time * 0.56) * 0.055 * motionScale - keyReaction * 0.22 * (1 - stageMix),
			sleeping ? -0.14 : -lookX * 0.12 + Math.sin(time * 1.1) * 0.042 * motionScale,
		);

		for (const [index, ear] of petEars.entries()) {
			const sign = index === 0 ? -1 : 1;
			const earWiggle = Math.sin(time * 3.2 + index * 1.4) * 0.055 * motionScale;
			ear.rotation.z = sleeping
				? -sign * 0.72
				: -sign * (0.32 + earWiggle - Math.abs(lookX) * 0.08 - keyReaction * 0.14);
			ear.rotation.x = sleeping ? 0.26 : 0.06 + Math.sin(time * 2.4 + index) * 0.04 * motionScale;
		}

		const blinkCycle = time % 5.0;
		const singleBlink =
			blinkCycle > 4.45 && blinkCycle < 4.62
				? Math.max(0.08, Math.abs(blinkCycle - 4.535) / 0.085)
				: 1;
		const doubleBlink =
			blinkCycle > 4.72 && blinkCycle < 4.88
				? Math.max(0.08, Math.abs(blinkCycle - 4.8) / 0.08)
				: 1;
		const blink = sleeping ? 0.1 : Math.min(singleBlink, doubleBlink);

		for (const [index, eyeGroup] of eyes.entries()) {
			eyeGroup.visible = true;
			happyArcs[index].visible = false;
			eyeGroup.scale.set(1, blink, 1);
			eyeGroup.rotation.z = 0;
			eyeGroup.position.x = (index === 0 ? -0.215 : 0.215) + lookX * 0.045;
			eyeGroup.position.y = 0.045 + lookY * 0.034 - scanLookY * 0.045;
		}
		smile.scale.set(sleeping ? 0.65 : 1.05, sleeping ? 0.6 : 1, 1);
		blushPink.opacity = sleeping ? 0.45 : 0.68;
		blushPink.emissiveIntensity = sleeping ? 0.3 : 0.62;

		for (const [index, leg] of legs.entries()) {
			const sign = index === 0 ? -1 : 1;
			const phaseOffset = index * Math.PI;
			const paddle = Math.sin(time * 2.4 + phaseOffset) * 0.085 * motionScale;
			leg.rotation.set(
				-stageMix * 0.1 - hopFlight * 0.34 + paddle,
				sign * 0.1,
				sign * (0.06 + stageMix * 0.04 + hopFlight * 0.08),
			);
			feet[index].rotation.set(0.12 + stageMix * 0.16 + paddle * 0.4, 0, 0);
		}

		for (const [index, arm] of arms.entries()) {
			const sign = index === 0 ? -1 : 1;
			const sway = Math.sin(time * 1.9 + index * 1.6) * 0.07 * motionScale;
			arm.rotation.set(
				sway - hopFlight * 0.24,
				0,
				sign *
					(0.24 +
						Math.sin(time * 2.3) * 0.045 * motionScale +
						hopFlight * 0.55 +
						activeScanSweep * 0.16),
			);
			forearms[index].rotation.set(-0.24 - sway * 0.5, 0, sign * 0.06);
			hands[index].rotation.set(0.08, 0, 0);
		}

		let thrusterPower = sleeping ? 0 : 0.2 + stageMix * 0.28 + hopFlight * 0.95;

		energy.visible = false;
		releaseRing.visible = false;

		const showHandHolo = Boolean(technology) && !action && !sleeping;
		hologram.visible = showHandHolo;
		if (showHandHolo) {
			arms[1].rotation.set(-0.22, 0, 0.94);
			forearms[1].rotation.set(-0.36, 0, 0.36);
			hands[1].rotation.set(-0.24, 0, -0.25);

			root.updateMatrixWorld(true);
			handWorldPos.set(0, 0.04, 0).applyMatrix4(hands[1].matrixWorld);
			rootInvMatrix.copy(root.matrixWorld).invert();
			handWorldPos.applyMatrix4(rootInvMatrix);

			hologram.position.copy(handWorldPos);
			hologram.position.y += 0.58 + stageMix * 0.14;
			hologram.position.x += 0.16 + stageMix * 0.08;
			hologram.scale.setScalar(0.94 - stageMix * 0.14);
			hologram.rotation.y = 0.24 + Math.sin(time * 0.65) * 0.1;
			hologramRings[0].rotation.z = time * 0.72;
			hologramRings[1].rotation.z = -time * 0.48;
			scan.position.y = -0.1 + ((time * 0.24) % 1) * 0.45;
		}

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

			smile.scale.set(1.28, 1.18, 1);

			switch (action) {
				case "wave": {
					const waveOsc = Math.sin(progress * Math.PI * 10);
					const bounce = Math.abs(Math.sin(progress * Math.PI * 4));
					root.position.y += bounce * 0.12 * weight;
					root.scale.set(
						1 - bounce * 0.045 * weight,
						1 + bounce * 0.065 * weight,
						1 - bounce * 0.045 * weight,
					);
					arms[1].rotation.set(-0.24 * weight, 0, 0.28 + weight * 1.95);
					forearms[1].rotation.set(-0.18 * weight, 0, weight * (0.34 + waveOsc * 0.48));
					hands[1].rotation.set(0, 0, waveOsc * 0.25 * weight);
					arms[0].rotation.set(0.1 * weight, 0, -0.52 * weight);
					forearms[0].rotation.set(-0.24 * weight, 0, 0.45 * weight);
					head.rotation.set(-0.08 * weight, 0.12 * weight, -0.16 * weight + waveOsc * 0.04 * weight);
					petEars[0].rotation.z = 0.2 + waveOsc * 0.14 * weight;
					petEars[1].rotation.z = -0.2 - waveOsc * 0.14 * weight;
					blushPink.opacity = 0.95;
					blushPink.emissiveIntensity = 1.4;
					if (progress > 0.18 && progress < 0.84) {
						for (let i = 0; i < 2; i++) {
							eyes[i].visible = false;
							happyArcs[i].visible = true;
						}
					}
					break;
				}
				case "high-five": {
					const jump = Math.sin(Math.max(0, (progress - 0.16) / 0.7) * Math.PI);
					const crouch = progress < 0.2 ? Math.sin((progress / 0.2) * Math.PI) : 0;
					root.position.y += jump * 0.36 - crouch * 0.08;
					root.position.z = jump * 0.24;
					const stretch = jump * 0.07 - crouch * 0.09;
					root.scale.set(1 - stretch * 0.65, 1 + stretch, 1 - stretch * 0.65);
					head.rotation.set(-0.12 * weight, 0.08 * weight, -0.06 * weight);
					arms[1].rotation.set(-1.35 * weight, 0, 0.28 + 1.08 * weight);
					forearms[1].rotation.set(-0.32 * weight, 0, 0.2 * weight);
					arms[0].rotation.set(0.35 * jump, 0, -0.58 * jump);
					legs[0].rotation.x = -0.45 * jump - 0.25 * crouch;
					legs[1].rotation.x = 0.28 * jump - 0.25 * crouch;
					petEars[0].rotation.z = 0.18 + jump * 0.18;
					petEars[1].rotation.z = -0.18 - jump * 0.18;
					blushPink.opacity = 0.95;
					blushPink.emissiveIntensity = 1.45;
					thrusterPower = Math.max(thrusterPower, jump * 1.15);
					if (progress > 0.24 && progress < 0.78) {
						for (let i = 0; i < 2; i++) {
							eyes[i].visible = false;
							happyArcs[i].visible = true;
						}
					}
					break;
				}
				case "spin": {
					const air = Math.sin(progress * Math.PI);
					const easedSpin = progress * progress * (3 - 2 * progress);
					root.rotation.y += easedSpin * Math.PI * 2;
					root.position.y += air * 0.46;
					root.rotation.z = Math.sin(progress * Math.PI * 2) * 0.14;
					root.scale.set(1 - air * 0.05, 1 + air * 0.08, 1 - air * 0.05);
					arms[0].rotation.set(-0.15 * weight, 0, -0.25 - weight * 1.2);
					arms[1].rotation.set(-0.15 * weight, 0, 0.25 + weight * 1.2);
					legs[0].rotation.x = -0.35 * air;
					legs[1].rotation.x = 0.25 * air;
					petEars[0].rotation.z = 0.45 * air + 0.25;
					petEars[1].rotation.z = -0.45 * air - 0.25;
					thrusterPower = Math.max(thrusterPower, 0.35 + air * 1.25);
					if (progress > 0.2 && progress < 0.82) {
						for (let i = 0; i < 2; i++) {
							eyes[i].visible = false;
							happyArcs[i].visible = true;
						}
					}
					break;
				}
				case "charge": {
					energy.visible = true;
					const isRelease = progress > 0.7;
					const release = isRelease ? (progress - 0.7) / 0.3 : 0;
					const gather = isRelease ? 1 - release : Math.min(1, progress / 0.68);
					if (isRelease) {
						releaseRing.visible = true;
						releaseRing.scale.setScalar(0.8 + release * 1.6);
						releaseMaterial.opacity = (1 - release) * 0.88;
					}
					root.position.y += weight * (0.16 + gather * 0.1);
					const squishCharge = gather * 0.055 - release * 0.07;
					root.scale.set(1 + squishCharge * 0.6, 1 - squishCharge, 1 + squishCharge * 0.6);
					head.rotation.set(gather * 0.15 - release * 0.22, 0, 0);
					const armSpread = isRelease ? 1.48 * (1 - release * 0.25) : 0.45 + gather * 0.35;
					arms[0].rotation.set(-0.3 * gather, 0, -armSpread);
					arms[1].rotation.set(-0.3 * gather, 0, armSpread);
					forearms[0].rotation.set(-0.75 * gather, 0, 0);
					forearms[1].rotation.set(-0.75 * gather, 0, 0);
					legs[0].rotation.set(-0.18 * weight, 0, -0.18 * weight);
					legs[1].rotation.set(-0.18 * weight, 0, 0.18 * weight);
					petEars[0].rotation.z = 0.18 - release * 0.12;
					petEars[1].rotation.z = -0.18 + release * 0.12;
					eyes[0].scale.set(1.14, 0.76 + release * 0.42, 1);
					eyes[1].scale.set(1.14, 0.76 + release * 0.42, 1);
					blushPink.opacity = 0.88;
					blushPink.emissiveIntensity = 1.2;
					thrusterPower = Math.max(thrusterPower, 0.7 + gather * 0.9 + (isRelease ? 1.1 : 0));
					energyMaterial.opacity = (0.38 + Math.sin(progress * Math.PI * 12) * 0.16) * weight;
					particleMaterial.opacity = 0.9 * weight;
					for (const [index, ring] of chargeRings.entries()) {
						ring.scale.setScalar(1 + Math.sin(progress * Math.PI * 8 + index) * 0.12);
						ring.position.y = -0.3 + index * 0.34 + Math.sin(progress * Math.PI * 4) * 0.14;
					}
					for (let i = 0; i < particleCount; i++) {
						const travel = (i / particleCount + progress * 2.5) % 1;
						const angle = i * 2.399 + progress * 3.4;
						const radius = (1 - travel) * 1.02 + 0.15;
						particlePositions[i * 3] = Math.cos(angle) * radius;
						particlePositions[i * 3 + 1] = -0.45 + travel * 1.55;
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

		// Velocity-damped spring physics for crown sprout antenna
		const headVelY = delta > 0 ? (head.rotation.y - prevHeadY) / delta : 0;
		const rootVelY = delta > 0 ? (root.position.y - prevRootY) / delta : 0;
		prevHeadY = head.rotation.y;
		prevRootY = root.position.y;
		const targetAntZ = THREE.MathUtils.clamp(
			-headVelY * 0.09 - root.rotation.z * 1.3 + Math.sin(time * 2.5) * 0.06 * motionScale,
			-0.42,
			0.42,
		);
		const targetAntX = THREE.MathUtils.clamp(
			-rootVelY * 0.18 + Math.cos(time * 2.0) * 0.05 * motionScale,
			-0.34,
			0.34,
		);
		const antDamp = delta > 0 ? 1 - Math.exp(-delta * 9.5) : 1;
		antennaSwayZ = THREE.MathUtils.lerp(antennaSwayZ, targetAntZ, antDamp);
		antennaSwayX = THREE.MathUtils.lerp(antennaSwayX, targetAntX, antDamp);
		antennaPivot.rotation.set(antennaSwayX, 0, antennaSwayZ);
		antennaOrb.scale.setScalar(1 + Math.sin(time * 3.4) * 0.08 * motionScale);

		// Plasma hover flames (boot flames ignite only during jump/spin/charge flight)
		const flameVisible = thrusterPower > 0.08 && effectiveScan < 0.85 && twinMode === "solid";
		const flameFlicker = 0.86 + 0.24 * Math.sin(time * 28.0);
		flameMaterial.opacity = Math.min(0.6, thrusterPower * 0.34);
		for (const flame of jetFlames) {
			flame.visible = flameVisible;
			flame.scale.set(
				0.75 + thrusterPower * 0.25,
				(0.32 + thrusterPower * 0.8) * flameFlicker,
				0.75 + thrusterPower * 0.25,
			);
		}
		for (const flame of bootFlames) {
			flame.visible = flameVisible && thrusterPower > 0.62;
			flame.scale.set(
				0.72 + thrusterPower * 0.2,
				(0.24 + thrusterPower * 0.68) * flameFlicker,
				0.72 + thrusterPower * 0.2,
			);
		}

		// Sync world-space clipping plane and floating scan reticle
		object.updateWorldMatrix(true, false);
		root.updateWorldMatrix(true, false);
		const scanLocalY = -0.05 + effectiveScan * 2.48;
		if (isScanning) {
			scanProbe.set(0, scanLocalY, 0).applyMatrix4(root.matrixWorld);
			physicalClipPlane.constant = -scanProbe.y;
			hologramUniforms.uScanY.value = scanProbe.y;
		} else {
			physicalClipPlane.constant = 999;
			hologramUniforms.uScanY.value = -999;
		}

		for (const twin of hologramTwins) twin.visible = isScanning;
		const allowShadow = effectiveScan < 0.72 && twinMode === "solid";
		for (const item of physicalParts) item.mesh.castShadow = allowShadow && item.castShadow;

		const showReticle = isScanning && effectiveScan > 0.02 && effectiveScan < 0.98;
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
		setTwinMode,
		nudgeKeyboardReaction,
		getAnchorWorldPositions,
	};
}
