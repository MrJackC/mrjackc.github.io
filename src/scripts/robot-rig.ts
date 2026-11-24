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

/** One articulated sculptural robot character with dual-pass world-Y hologram scan shader. */
export function createRobotRig(
	host: HTMLElement,
	resources: RobotResources,
	surfaces: RobotSurfaces,
) {
	// Outer placement group controlled by workstation-scene (desk perch <-> center pedestal)
	const object = new THREE.Group();
	// Inner local motion group (bobbing, leaning, spinning, jumping)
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

	// === 1. Articulated Legs & Futuristic Boots (y: 0.00 -> 0.72) ===
	const legs: THREE.Group[] = [];
	for (const side of [-1, 1]) {
		const leg = new THREE.Group();
		leg.position.set(side * 0.23, 0.7, 0);
		root.add(leg);
		// Hip joint
		sphere(0.11, surfaces.graphite, leg, [0, -0.02, 0]);
		// Upper leg + knee ring + lower shin
		cylinder(0.11, 0.095, 0.26, surfaces.shell, leg, [0, -0.19, 0]);
		cylinder(0.108, 0.108, 0.055, surfaces.mint, leg, [0, -0.34, 0]);
		cylinder(0.095, 0.11, 0.2, surfaces.graphite, leg, [0, -0.46, 0]);
		// Chunky rounded boot (bottom sits cleanly at local y = 0.0)
		box(0.27, 0.18, 0.39, 0.08, surfaces.shell, leg, [0, -0.59, 0.05]);
		box(0.28, 0.045, 0.4, 0.02, surfaces.graphite, leg, [0, -0.678, 0.05]);
		box(0.25, 0.026, 0.36, 0.012, surfaces.glow, leg, [0, -0.648, 0.055]);
		legs.push(leg);
	}

	// === 2. Sculpted Pelvis & Torso Core (y: 0.68 -> 1.44) ===
	const torso = new THREE.Group();
	torso.position.set(0, 1.07, 0);
	root.add(torso);
	// Waist band
	box(0.68, 0.18, 0.56, 0.08, surfaces.graphite, torso, [0, -0.34, 0]);
	// Main rounded chest chassis
	box(0.88, 0.68, 0.68, 0.2, surfaces.shell, torso, [0, 0.03, 0]);
	// Collar neck ring
	cylinder(0.2, 0.24, 0.13, surfaces.graphite, torso, [0, 0.39, 0]);
	// Recessed chest core telemetry plate
	box(0.36, 0.19, 0.04, 0.04, surfaces.graphite, torso, [0, 0.08, 0.342]);
	for (let i = 0; i < 3; i++) {
		box(0.045, 0.075, 0.03, 0.01, surfaces.glow, torso, [-0.085 + i * 0.085, 0.08, 0.365]);
	}
	// Rear thruster pack (great detail during orbit/spin)
	box(0.54, 0.44, 0.22, 0.09, surfaces.lavender, torso, [0, 0.04, -0.37]);
	for (const side of [-1, 1]) {
		cylinder(0.085, 0.105, 0.16, surfaces.graphite, torso, [side * 0.15, -0.17, -0.38]);
		cylinder(0.068, 0.068, 0.025, surfaces.glow, torso, [side * 0.15, -0.255, -0.38]);
	}

	// === 3. Articulated Arms & Hologram Emitter Hands ===
	const arms: THREE.Group[] = [];
	const hands: THREE.Group[] = [];
	for (const side of [-1, 1]) {
		const arm = new THREE.Group();
		arm.position.set(side * 0.54, 1.24, 0);
		root.add(arm);
		// Shoulder ball + guard cap
		sphere(0.145, surfaces.graphite, arm, [0, 0, 0]);
		box(0.21, 0.26, 0.25, 0.085, surfaces.mint, arm, [side * 0.05, -0.18, 0.01]);
		cylinder(0.095, 0.085, 0.18, surfaces.graphite, arm, [side * 0.06, -0.36, 0.02]);
		const hand = new THREE.Group();
		hand.position.set(side * 0.065, -0.5, 0.025);
		arm.add(hand);
		box(0.22, 0.17, 0.23, 0.075, surfaces.shell, hand, [0, 0, 0]);
		box(0.11, 0.028, 0.12, 0.01, surfaces.glow, hand, [0, 0.09, 0]);
		arms.push(arm);
		hands.push(hand);
	}

	// === 4. Iconic Expressive Helmet Head (y: 1.50 -> 2.48) ===
	const head = new THREE.Group();
	head.position.set(0, 1.78, 0);
	root.add(head);
	// Helmet shell
	box(1.06, 0.78, 0.78, 0.22, surfaces.lavender, head, [0, 0, 0]);
	// Subtle visor brow trim
	box(0.95, 0.065, 0.08, 0.025, surfaces.shell, head, [0, 0.31, 0.37]);
	// Glossy obsidian face screen
	box(0.88, 0.48, 0.07, 0.14, surfaces.darkRubber, head, [0, -0.02, 0.388]);
	// Twin ear-pods with glowing status rings
	for (const side of [-1, 1]) {
		const pod = cylinder(0.16, 0.16, 0.1, surfaces.graphite, head, [side * 0.56, 0.02, 0]);
		pod.rotation.z = Math.PI / 2;
		const trim = cylinder(0.11, 0.11, 0.115, surfaces.mint, head, [side * 0.57, 0.02, 0]);
		trim.rotation.z = Math.PI / 2;
	}
	// Expressive LED pill eyes + glowing smile
	const eyes = [-0.21, 0.21].map((x) =>
		box(0.115, 0.195, 0.028, 0.048, surfaces.glow, head, [x, 0.03, 0.432]),
	);
	const smile = mesh(
		new THREE.TorusGeometry(0.098, 0.016, 8, 16, Math.PI),
		surfaces.glow,
		head,
		[0, -0.085, 0.436],
	);
	smile.rotation.z = Math.PI;
	// Crown antenna + pulsing orb
	cylinder(0.032, 0.042, 0.25, surfaces.graphite, head, [0.22, 0.5, 0]);
	sphere(0.1, surfaces.glow, head, [0.22, 0.67, 0]);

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

	const reticleBarGeo = new THREE.BoxGeometry(0.28, 0.018, 0.018);
	const reticleSideGeo = new THREE.BoxGeometry(0.018, 0.018, 0.28);
	resources.geometries.add(reticleBarGeo);
	resources.geometries.add(reticleSideGeo);

	for (const sx of [-1, 1]) {
		for (const sz of [-1, 1]) {
			const corner = new THREE.Group();
			corner.position.set(sx * 0.78, 0, sz * 0.64);
			const b1 = new THREE.Mesh(reticleBarGeo, reticleMat);
			b1.position.x = -sx * 0.14;
			const b2 = new THREE.Mesh(reticleSideGeo, reticleMat);
			b2.position.z = -sz * 0.14;
			corner.add(b1, b2);
			scanReticle.add(corner);
		}
	}
	const scanRingMesh = new THREE.Mesh(
		new THREE.TorusGeometry(0.76, 0.01, 6, 64),
		reticleMat,
	);
	resources.geometries.add(scanRingMesh.geometry);
	scanRingMesh.rotation.x = Math.PI / 2;
	scanReticle.add(scanRingMesh);

	// === 6. Charge Action Energy Rings & Particles ===
	const energy = new THREE.Group();
	energy.userData.ignorePicking = true;
	energy.position.y = 1.05;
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
			new THREE.TorusGeometry(0.74 + index * 0.17, 0.013, 6, 48),
			energyMaterial,
			energy,
			[0, -0.35 + index * 0.35, 0],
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

	const particleCount = host.clientWidth < 500 ? 18 : 28;
	const particlePositions = new Float32Array(particleCount * 3);
	const particleGeometry = new THREE.BufferGeometry();
	particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
	resources.geometries.add(particleGeometry);
	const particleMaterial = new THREE.PointsMaterial({
		color: 0xacfbdc,
		size: 0.055,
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
	const handPosition = new THREE.Vector3();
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
		} else {
			hologramUniforms.uBaseColor.value.set(0x1bb8b0);
			hologramUniforms.uRimColor.value.set(accentHex || "#8bf6c9");
			hologramUniforms.uCutColor.value.set(0xe4fff5);
			reticleMat.color.set(accentHex || "#8bf6c9");
		}
	};

	let idle = 0;
	let sleeping = false;
	let lookX = 0;
	let lookY = 0;
	const desired = new THREE.Vector2();
	const durations: Record<RobotCommand, number> = {
		wave: 2.3,
		"high-five": 2,
		spin: 2.8,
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
		anchorHead.set(-0.74, 1.88, 0.1).applyMatrix4(root.matrixWorld);
		anchorTorso.set(-0.62, 0.88, 0.1).applyMatrix4(root.matrixWorld);
		anchorArm.set(0.95, 1.02, 0.1).applyMatrix4(root.matrixWorld);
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

		// Articulated idle + pointer attention
		const canTrack = moving && !sleeping && !action;
		const damping = delta > 0 ? 1 - Math.exp(-delta * 7) : 1;
		const motionScale = calm ? 0.55 : 1;
		lookX = THREE.MathUtils.lerp(lookX, canTrack ? desired.x * motionScale : 0, damping);
		lookY = THREE.MathUtils.lerp(lookY, canTrack ? desired.y * motionScale : 0, damping);

		const bobAmp = (sleeping ? 0.025 : stageMix > 0.4 ? 0.065 : 0.095) * motionScale;
		root.position.set(
			0,
			Math.sin(time * (sleeping ? 0.9 : 1.95)) * bobAmp - (sleeping ? 0.06 : 0) + stageMix * 0.05,
			0,
		);
		root.rotation.set(
			0,
			Math.sin(time * 0.72) * (0.065 - stageMix * 0.025),
			sleeping ? -0.05 : 0,
		);

		head.rotation.set(
			sleeping ? 0.24 : -lookY * 0.18,
			lookX * 0.36,
			sleeping ? -0.1 : -lookX * 0.06,
		);

		const blinkPhase = time % 4.7;
		const blink = sleeping
			? 0.11
			: blinkPhase > 4.45
				? Math.max(0.1, Math.abs(blinkPhase - 4.575) / 0.125)
				: 1;
		for (const [index, eye] of eyes.entries()) {
			eye.scale.set(1, blink, 1);
			eye.position.x = (index === 0 ? -0.21 : 0.21) + lookX * 0.042;
			eye.position.y = 0.03 + lookY * 0.032;
		}
		smile.scale.setScalar(sleeping ? 0.65 : 1);

		// Legs & arms resting pose (gentle breathing sway)
		for (const [index, leg] of legs.entries()) {
			const sign = index === 0 ? -1 : 1;
			leg.rotation.set(
				Math.sin(time * 1.4 + index * Math.PI) * 0.03 * (1 - stageMix * 0.6),
				0,
				sign * (0.03 + stageMix * 0.025),
			);
		}
		for (const [index, arm] of arms.entries()) {
			const sign = index === 0 ? -1 : 1;
			arm.rotation.set(
				Math.sin(time * 1.5 + index) * 0.04,
				0,
				sign * (0.16 + Math.sin(time * 1.8) * 0.03),
			);
		}

		energy.visible = false;
		releaseRing.visible = false;

		// Hand-held tech hologram shows in Act 1 (at workstation) OR when full/active in Act 2/3
		const showHandHolo = Boolean(technology) && !action && !sleeping;
		hologram.visible = showHandHolo;
		if (showHandHolo) {
			arms[1].rotation.set(-0.22, 0, 1.24);
			arms[1].updateMatrix();
			handPosition.copy(hands[1].position).applyMatrix4(arms[1].matrix);
			hologram.position.copy(handPosition);
			hologram.position.y += 0.54 + stageMix * 0.16;
			hologram.position.x += stageMix * 0.04;
			hologram.scale.setScalar(1 - stageMix * 0.16);
			hologram.rotation.y = 0.28 + Math.sin(time * 0.65) * 0.1;
			hologramRings[0].rotation.z = time * 0.7;
			hologramRings[1].rotation.z = -time * 0.45;
			scan.position.y = -0.1 + ((time * 0.22) % 1) * 0.45;
		}

		// Finite command actions (wave, high-five, spin, charge)
		if (action) {
			const nextPhase = moving ? "running" : "paused";
			if (phase !== nextPhase) {
				phase = nextPhase;
				reportRobotPhase(host, phase, commandSequence);
			}
			if (moving) actionTime += delta;
			const progress = Math.min(1, actionTime / durations[action]);
			const weight =
				progress < 0.18
					? Math.sin(((progress / 0.18) * Math.PI) / 2)
					: progress > 0.8
						? Math.sin((((1 - progress) / 0.2) * Math.PI) / 2)
						: 1;
			head.rotation.set(-0.08 * weight, 0.12 * weight, -0.07 * weight);
			smile.scale.set(1.25, 1.12, 1);
			if ((action === "wave" || action === "high-five") && progress > 0.37 && progress < 0.55) {
				eyes[1].scale.y = 0.12;
				eyes[0].scale.y = 1.14;
			}
			switch (action) {
				case "wave":
					arms[1].rotation.z = 0.22 + weight * (2.15 + Math.sin(progress * Math.PI * 10) * 0.34);
					arms[1].rotation.x = -0.15 * weight;
					root.rotation.z = Math.sin(progress * Math.PI * 4) * 0.06 * weight;
					break;
				case "high-five":
					arms[1].rotation.set(-1.35 * weight, 0, 1.55 * weight + 0.22);
					root.position.z = Math.sin(progress * Math.PI) * 0.18;
					root.position.y += Math.sin(progress * Math.PI) * 0.16;
					legs[0].rotation.x = -0.18 * weight;
					legs[1].rotation.x = 0.18 * weight;
					break;
				case "spin":
					root.rotation.y += progress * progress * (3 - 2 * progress) * Math.PI * 2;
					root.position.y += Math.sin(progress * Math.PI) * 0.38;
					arms[0].rotation.z -= weight * 0.85;
					arms[1].rotation.z += weight * 0.85;
					legs[0].rotation.x = -0.22 * weight;
					legs[1].rotation.x = -0.22 * weight;
					break;
				case "charge":
					energy.visible = true;
					if (progress > 0.7) {
						const release = (progress - 0.7) / 0.3;
						releaseRing.visible = true;
						releaseRing.scale.setScalar(0.8 + release * 1.45);
						releaseMaterial.opacity = (1 - release) * 0.82;
					}
					root.position.y += weight * 0.32;
					head.rotation.x = 0.14 * weight;
					arms[0].rotation.z -= weight * 1.0;
					arms[1].rotation.z += weight * 1.0;
					legs[0].rotation.z = -0.14 * weight;
					legs[1].rotation.z = 0.14 * weight;
					energyMaterial.opacity = (0.35 + Math.sin(progress * Math.PI * 12) * 0.15) * weight;
					particleMaterial.opacity = 0.85 * weight;
					for (const [index, ring] of chargeRings.entries()) {
						ring.scale.setScalar(1 + Math.sin(progress * Math.PI * 8 + index) * 0.1);
						ring.position.y = -0.35 + index * 0.35 + Math.sin(progress * Math.PI * 4) * 0.12;
					}
					for (let i = 0; i < particleCount; i++) {
						const travel = (i / particleCount + progress * 2.4) % 1;
						const angle = i * 2.399 + progress * 3;
						const radius = (1 - travel) * 0.98 + 0.15;
						particlePositions[i * 3] = Math.cos(angle) * radius;
						particlePositions[i * 3 + 1] = -0.5 + travel * 1.6;
						particlePositions[i * 3 + 2] = Math.sin(angle) * radius;
					}
					particleGeometry.attributes.position.needsUpdate = true;
					break;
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
