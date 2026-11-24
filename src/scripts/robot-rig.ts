import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { RobotCommand } from "../data/robot";
import type { TechStackItem } from "../data/personal";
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

/** One articulated character. Pose evaluation is driven only by the workstation RAF. */
export function createRobotRig(
	host: HTMLElement,
	resources: RobotResources,
	surfaces: RobotSurfaces,
) {
	const object = new THREE.Group();
	object.position.set(1.67, 1.04, -0.13);
	object.rotation.y = -0.23;
	const bodySurfaceSet = new Set<THREE.Material>(Object.values(surfaces));
	const bodyMeshes: THREE.Mesh[] = [];
	const mesh = (
		geometry: THREE.BufferGeometry,
		material: THREE.Material,
		parent: THREE.Object3D,
		position: [number, number, number],
	) => {
		resources.geometries.add(geometry);
		const result = new THREE.Mesh(geometry, material);
		result.position.set(...position);
		result.castShadow = true;
		result.receiveShadow = true;
		parent.add(result);
		if (bodySurfaceSet.has(material)) bodyMeshes.push(result);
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
	) => mesh(new THREE.SphereGeometry(radius, 16, 12), material, parent, position);
	box(0.84, 0.69, 0.69, 0.19, surfaces.shell, object, [0, 0.03, 0]);
	const head = new THREE.Group();
	head.position.y = 0.69;
	object.add(head);
	box(1.03, 0.77, 0.76, 0.2, surfaces.lavender, head, [0, 0, 0]);
	box(0.88, 0.49, 0.065, 0.14, surfaces.darkRubber, head, [0, -0.01, 0.39]);
	const eyes = [-0.21, 0.21].map((x) =>
		box(0.115, 0.19, 0.027, 0.045, surfaces.glow, head, [x, 0.03, 0.431]),
	);
	const smile = mesh(
		new THREE.TorusGeometry(0.095, 0.015, 6, 14, Math.PI),
		surfaces.glow,
		head,
		[0, -0.08, 0.435],
	);
	smile.rotation.z = Math.PI;
	mesh(
		new THREE.CylinderGeometry(0.035, 0.035, 0.25, 16),
		surfaces.graphite,
		head,
		[0.22, 0.49, 0],
	);
	sphere(0.095, surfaces.glow, head, [0.22, 0.66, 0]);
	const arms: THREE.Group[] = [];
	const hands: THREE.Group[] = [];
	for (const side of [-1, 1]) {
		const arm = new THREE.Group();
		arm.position.set(side * 0.5, 0.15, 0);
		object.add(arm);
		sphere(0.13, surfaces.graphite, arm, [0, 0, 0]).scale.y = 1.2;
		box(0.18, 0.41, 0.24, 0.08, surfaces.mint, arm, [side * 0.06, -0.2, 0.02]);
		const hand = new THREE.Group();
		hand.position.set(side * 0.07, -0.42, 0.025);
		arm.add(hand);
		box(0.23, 0.15, 0.25, 0.07, surfaces.shell, hand, [0, 0, 0]);
		box(0.11, 0.025, 0.12, 0.01, surfaces.glow, hand, [0, 0.08, 0]);
		arms.push(arm);
		hands.push(hand);
		box(0.24, 0.13, 0.34, 0.06, surfaces.graphite, object, [side * 0.23, -0.38, 0.05]);
	}
	box(0.27, 0.14, 0.02, 0.025, surfaces.graphite, object, [0, 0.07, 0.355]);
	for (let i = 0; i < 3; i++)
		box(0.035, 0.05, 0.025, 0.007, surfaces.glow, object, [-0.07 + i * 0.07, 0.07, 0.374]);
	const hologramColor = new THREE.Color(0x65f3dc);
	const hologramWireframe = new THREE.MeshBasicMaterial({
		color: 0x6ff7df,
		transparent: true,
		opacity: 0,
		depthWrite: false,
		depthTest: true,
		toneMapped: false,
		blending: THREE.NormalBlending,
	});
	resources.materials.add(hologramWireframe);
	type PhysicalSurface = {
		part: THREE.Mesh;
		castShadow: boolean;
		material: THREE.MeshStandardMaterial;
		color: THREE.Color;
		emissive: THREE.Color;
		emissiveIntensity: number;
		roughness: number;
		metalness: number;
	};
	const physicalSurfaces: PhysicalSurface[] = [];
	const hologramOutlines: THREE.LineSegments[] = [];
	for (const part of bodyMeshes) {
		if (!(part.material instanceof THREE.MeshStandardMaterial)) continue;
		const original = part.material;
		const surface = original.clone();
		surface.transparent = true;
		resources.materials.add(surface);
		part.material = surface;
		physicalSurfaces.push({
			part,
			castShadow: part.castShadow,
			material: surface,
			color: surface.color.clone(),
			emissive: surface.emissive.clone(),
			emissiveIntensity: surface.emissiveIntensity,
			roughness: surface.roughness,
			metalness: surface.metalness,
		});
		const outlineGeometry = new THREE.EdgesGeometry(part.geometry, 32);
		resources.geometries.add(outlineGeometry);
		const outline = new THREE.LineSegments(outlineGeometry, hologramWireframe);
		outline.userData.ignorePicking = true;
		outline.renderOrder = 3;
		outline.frustumCulled = false;
		outline.visible = false;
		part.add(outline);
		hologramOutlines.push(outline);
	}
	const storyEffects = new THREE.Group();
	storyEffects.userData.ignorePicking = true;
	object.add(storyEffects);
	const storyVolumeMaterial = new THREE.MeshBasicMaterial({
		color: hologramColor,
		transparent: true,
		opacity: 0,
		depthWrite: false,
		toneMapped: false,
		side: THREE.DoubleSide,
	});
	const storyRingMaterial = new THREE.MeshBasicMaterial({
		color: hologramColor,
		transparent: true,
		opacity: 0,
		depthWrite: false,
		toneMapped: false,
	});
	const storyScanMaterial = new THREE.MeshBasicMaterial({
		color: 0xb0fff1,
		transparent: true,
		opacity: 0,
		depthWrite: false,
		toneMapped: false,
		side: THREE.DoubleSide,
	});
	resources.materials.add(storyVolumeMaterial);
	resources.materials.add(storyRingMaterial);
	resources.materials.add(storyScanMaterial);
	const storyVolume = mesh(
		new THREE.CylinderGeometry(0.66, 0.48, 1.68, 32, 1, true),
		storyVolumeMaterial,
		storyEffects,
		[0, 0.4, 0],
	);
	storyVolume.castShadow = false;
	storyVolume.receiveShadow = false;
	const storyRings = [0, 1].map((index) => {
		const ring = mesh(
			new THREE.TorusGeometry(index ? 0.78 : 0.63, 0.009, 6, 64),
			storyRingMaterial,
			storyEffects,
			[0, index ? 0.82 : 0.14, 0],
		);
		ring.rotation.x = Math.PI / 2;
		ring.castShadow = false;
		ring.receiveShadow = false;
		return ring;
	});
	const storyScan = mesh(
		new THREE.PlaneGeometry(1.36, 0.022),
		storyScanMaterial,
		storyEffects,
		[0, -0.5, 0.47],
	);
	storyScan.castShadow = false;
	storyScan.receiveShadow = false;
	storyEffects.visible = false;
	const energy = new THREE.Group();
	energy.userData.ignorePicking = true;
	object.add(energy);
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
			new THREE.TorusGeometry(0.66 + index * 0.15, 0.012, 6, 48),
			energyMaterial,
			energy,
			[0, -0.28 + index * 0.3, 0],
		);
		ring.rotation.x = Math.PI / 2;
		return ring;
	});
	const releaseMaterial = energyMaterial.clone();
	resources.materials.add(releaseMaterial);
	const releaseRing = mesh(chargeRings[1].geometry, releaseMaterial, energy, [0, 0.12, 0]);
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
	const hologram = new THREE.Group();
	hologram.userData.ignorePicking = true;
	object.add(hologram);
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
	mesh(new THREE.PlaneGeometry(0.64, 0.64), hologramMaterial, hologram, [0, 0.15, 0]);
	mesh(
		new THREE.CylinderGeometry(0.34, 0.055, 0.5, 24, 1, true),
		hologramVolume,
		hologram,
		[0, -0.18, 0],
	);
	const hologramRings = [0, 1].map((index) => {
		const ring = mesh(
			new THREE.TorusGeometry(index ? 0.34 : 0.19, 0.009, 6, 48, Math.PI * 1.7),
			hologramLine,
			hologram,
			[0, index ? 0.19 : -0.29, 0],
		);
		ring.rotation.x = Math.PI / 2;
		return ring;
	});
	const scan = mesh(new THREE.PlaneGeometry(0.62, 0.012), hologramLine, hologram, [0, 0, 0.025]);
	for (const decoration of [hologram, energy])
		decoration.traverse((part) => {
			part.castShadow = false;
			part.receiveShadow = false;
		});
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
	let presentationProgress = 0;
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
	const update = (delta: number, time: number, moving: boolean, reduced: boolean) => {
		if (moving && !action) {
			idle += delta;
			if (idle > 16) setSleeping(true);
		}
		const requestedProgress = reduced
			? 0
			: THREE.MathUtils.clamp(Number(host.dataset.robotStoryProgress) || 0, 0, 1);
		if (reduced) presentationProgress = 0;
		else if (moving && !action && delta > 0)
			presentationProgress = THREE.MathUtils.lerp(
				presentationProgress,
				requestedProgress,
				1 - Math.exp(-delta * 4.2),
			);
		const hologramMix = THREE.MathUtils.smoothstep(presentationProgress, 0.56, 0.96);
		for (const physical of physicalSurfaces) {
			physical.part.castShadow = hologramMix < 0.42 && physical.castShadow;
			physical.material.color.copy(physical.color).lerp(hologramColor, hologramMix * 0.86);
			physical.material.emissive.copy(physical.emissive).lerp(hologramColor, hologramMix);
			physical.material.emissiveIntensity = physical.emissiveIntensity + hologramMix * 0.3;
			physical.material.roughness = THREE.MathUtils.lerp(physical.roughness, 0.23, hologramMix);
			physical.material.metalness = THREE.MathUtils.lerp(physical.metalness, 0.62, hologramMix);
			physical.material.opacity = 1 - hologramMix * 0.26;
			physical.material.depthWrite = hologramMix < 0.08;
		}
		for (const outline of hologramOutlines) outline.visible = hologramMix > 0.025;
		hologramWireframe.opacity = hologramMix * 0.34;
		storyEffects.visible = hologramMix > 0.015;
		storyVolumeMaterial.opacity = hologramMix * 0.055;
		storyRingMaterial.opacity = hologramMix * 0.52;
		storyScanMaterial.opacity = hologramMix * 0.7;
		if (moving && !reduced) {
			storyRings[0].rotation.z = time * 0.28;
			storyRings[1].rotation.z = -time * 0.2;
			storyScan.position.y = -0.44 + ((time * 0.32) % 1) * 1.68;
			storyScan.rotation.z = Math.sin(time * 0.42) * 0.022;
		}
		const nextPresentation =
			hologramMix < 0.035 ? "physical" : hologramMix > 0.965 ? "hologram" : "scan";
		if (presentationState !== nextPresentation) {
			presentationState = nextPresentation;
			host.dataset.robotStoryPresentation = presentationState;
		}
		const canTrack = moving && !reduced && !sleeping && !action;
		const damping = delta > 0 ? 1 - Math.exp(-delta * 7) : 1;
		lookX = THREE.MathUtils.lerp(lookX, canTrack ? desired.x : 0, damping);
		lookY = THREE.MathUtils.lerp(lookY, canTrack ? desired.y : 0, damping);
		object.position.y =
			1.04 +
			Math.sin(time * (sleeping ? 0.9 : 2.05)) * (sleeping ? 0.04 : 0.15) -
			(sleeping ? 0.12 : 0) +
			hologramMix * 0.12;
		object.position.z = -0.13;
		object.rotation.set(
			0,
			-0.23 + Math.sin(time * 0.8) * 0.08 + hologramMix * 0.1,
			sleeping ? -0.06 : -hologramMix * 0.025,
		);
		head.rotation.set(
			sleeping ? 0.22 : -lookY * 0.18 - hologramMix * 0.06,
			lookX * 0.36,
			sleeping ? -0.12 : -lookX * 0.07,
		);
		const blinkPhase = time % 4.7;
		const blink = sleeping
			? 0.11
			: blinkPhase > 4.45
				? Math.max(0.1, Math.abs(blinkPhase - 4.575) / 0.125)
				: 1;
		for (const [index, eye] of eyes.entries()) {
			eye.scale.set(1, blink, 1);
			eye.position.x = (index === 0 ? -0.21 : 0.21) + lookX * 0.045;
			eye.position.y = 0.03 + lookY * 0.035;
		}
		smile.scale.setScalar(sleeping ? 0.65 : 1);
		for (const [index, arm] of arms.entries())
			arm.rotation.set(
				index === 1 ? -hologramMix * 0.16 : hologramMix * 0.08,
				0,
				(index === 0 ? -1 : 1) * (0.28 + hologramMix * (index === 1 ? 0.54 : 0.12)),
			);
		energy.visible = false;
		releaseRing.visible = false;
		hologram.visible = Boolean(technology) && !action && !sleeping;
		if (hologram.visible) {
			arms[1].rotation.set(-0.2, 0, 1.35);
			arms[1].updateMatrix();
			handPosition.copy(hands[1].position).applyMatrix4(arms[1].matrix);
			hologram.position.copy(handPosition);
			hologram.position.y += 0.47;
			hologram.rotation.y = 0.48 + Math.sin(time * 0.65) * 0.1;
			hologramRings[0].rotation.z = time * 0.7;
			hologramRings[1].rotation.z = -time * 0.45;
			scan.position.y = -0.1 + ((time * 0.22) % 1) * 0.45;
		}
		if (!action) return;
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
		smile.scale.set(1.25, 1.1, 1);
		if ((action === "wave" || action === "high-five") && progress > 0.37 && progress < 0.55) {
			eyes[1].scale.y = 0.12;
			eyes[0].scale.y = 1.13;
		}
		switch (action) {
			case "wave":
				arms[1].rotation.z = 0.28 + weight * (2.05 + Math.sin(progress * Math.PI * 10) * 0.36);
				arms[1].rotation.x = -0.15 * weight;
				object.rotation.z = Math.sin(progress * Math.PI * 4) * 0.07 * weight;
				break;
			case "high-five":
				arms[1].rotation.set(-1.3 * weight, 0, 1.6 * weight + 0.28);
				object.position.z = -0.13 + Math.sin(progress * Math.PI) * 0.18;
				object.position.y += Math.sin(progress * Math.PI) * 0.12;
				break;
			case "spin":
				object.rotation.y += progress * progress * (3 - 2 * progress) * Math.PI * 2;
				object.position.y += Math.sin(progress * Math.PI) * 0.35;
				arms[0].rotation.z -= weight * 0.7;
				arms[1].rotation.z += weight * 0.7;
				break;
			case "charge":
				energy.visible = true;
				if (progress > 0.7) {
					const release = (progress - 0.7) / 0.3;
					releaseRing.visible = true;
					releaseRing.scale.setScalar(0.8 + release * 1.35);
					releaseMaterial.opacity = (1 - release) * 0.8;
				}
				object.position.y += weight * 0.3;
				head.rotation.x = 0.13 * weight;
				arms[0].rotation.z -= weight * 0.95;
				arms[1].rotation.z += weight * 0.95;
				energyMaterial.opacity = (0.35 + Math.sin(progress * Math.PI * 12) * 0.15) * weight;
				particleMaterial.opacity = 0.85 * weight;
				for (const [index, ring] of chargeRings.entries()) {
					ring.scale.setScalar(1 + Math.sin(progress * Math.PI * 8 + index) * 0.1);
					ring.position.y = -0.28 + index * 0.3 + Math.sin(progress * Math.PI * 4) * 0.12;
				}
				for (let i = 0; i < particleCount; i++) {
					const travel = (i / particleCount + progress * 2.4) % 1;
					const angle = i * 2.399 + progress * 3;
					const radius = (1 - travel) * 0.95 + 0.13;
					particlePositions[i * 3] = Math.cos(angle) * radius;
					particlePositions[i * 3 + 1] = -0.3 + travel * 1.4;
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
	};
	setSleeping(false);
	update(0, 0, false, false);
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
	};
}
