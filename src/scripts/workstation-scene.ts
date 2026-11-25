import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { TechStackItem } from "../data/personal";
import type { Project } from "../data/projects";
import { createHologramStage } from "./hologram-stage";
import { createRobotRig, type TwinViewMode } from "./robot-rig";
import { selectWorkstation, WORKSTATION_SELECTION_EVENT } from "./tech-selection";
import {
	greetWorkstation,
	openWorkstationScreen,
	ROBOT_COMMAND_EVENT,
} from "./workstation-actions";

export const TWIN_MODE_EVENT = "workstation:twin-mode";
export const TWIN_SCAN_EVENT = "workstation:twin-scan";

interface WorkstationOptions {
	name: string;
	initials: string;
	count: number;
	techStack: TechStackItem[];
	projects: Project[];
}

interface KeycapEntry {
	mesh: THREE.Mesh;
	baseY: number;
	solidMaterial: THREE.Material;
	heat: number;
	label: string;
}

const KEY_CODE_GRID: Record<string, { row: number; col: number; label: string }> = {
	Escape: { row: 0, col: 0, label: "ESC" },
	Digit1: { row: 0, col: 1, label: "1" },
	Digit2: { row: 0, col: 2, label: "2" },
	Digit3: { row: 0, col: 3, label: "3" },
	Digit4: { row: 0, col: 4, label: "4" },
	Digit5: { row: 0, col: 5, label: "5" },
	Digit6: { row: 0, col: 6, label: "6" },
	Digit7: { row: 0, col: 7, label: "7" },
	Digit8: { row: 0, col: 8, label: "8" },
	Digit9: { row: 0, col: 9, label: "9" },
	Digit0: { row: 0, col: 10, label: "0" },
	Backspace: { row: 0, col: 11, label: "BS" },
	KeyQ: { row: 0, col: 1, label: "Q" },
	KeyW: { row: 0, col: 2, label: "W" },
	KeyE: { row: 0, col: 3, label: "E" },
	KeyR: { row: 0, col: 4, label: "R" },
	KeyT: { row: 0, col: 5, label: "T" },
	KeyY: { row: 0, col: 6, label: "Y" },
	KeyU: { row: 0, col: 7, label: "U" },
	KeyI: { row: 0, col: 8, label: "I" },
	KeyO: { row: 0, col: 9, label: "O" },
	KeyP: { row: 0, col: 10, label: "P" },
	KeyA: { row: 1, col: 1, label: "A" },
	KeyS: { row: 1, col: 2, label: "S" },
	KeyD: { row: 1, col: 3, label: "D" },
	KeyF: { row: 1, col: 4, label: "F" },
	KeyG: { row: 1, col: 5, label: "G" },
	KeyH: { row: 1, col: 6, label: "H" },
	KeyJ: { row: 1, col: 7, label: "J" },
	KeyK: { row: 1, col: 8, label: "K" },
	KeyL: { row: 1, col: 9, label: "L" },
	Semicolon: { row: 1, col: 10, label: ";" },
	Enter: { row: 1, col: 11, label: "ENT" },
	ShiftLeft: { row: 2, col: 0, label: "SHF" },
	KeyZ: { row: 2, col: 1, label: "Z" },
	KeyX: { row: 2, col: 2, label: "X" },
	KeyC: { row: 2, col: 3, label: "C" },
	KeyV: { row: 2, col: 4, label: "V" },
	KeyB: { row: 2, col: 5, label: "B" },
	KeyN: { row: 2, col: 6, label: "N" },
	KeyM: { row: 2, col: 7, label: "M" },
	Comma: { row: 2, col: 8, label: "," },
	Period: { row: 2, col: 9, label: "." },
	Slash: { row: 2, col: 10, label: "/" },
	ShiftRight: { row: 2, col: 11, label: "SHF" },
};

/** Geometry, textures and shaders are local; mirrors real keyboard, local time, camera telemetry and twin/X-ray views. */
export function createWorkstation(host: HTMLElement, options: WorkstationOptions): () => void {
	const canvas = host.querySelector<HTMLCanvasElement>(".workstation-canvas");
	const storyRoot = host.closest<HTMLElement>("[data-robot-story]");
	const pauseButton = (storyRoot || document).querySelector<HTMLButtonElement>("[data-scene-pause]");
	const resetButton = (storyRoot || document).querySelector<HTMLButtonElement>("[data-scene-reset]");
	const status = (storyRoot || host).querySelector<HTMLElement>("[data-scene-status]");
	if (!canvas || !pauseButton || !resetButton) return () => {};

	const context = canvas.getContext("webgl2", {
		alpha: true,
		antialias: true,
		powerPreference: "low-power",
	});
	if (!context) throw new Error("WebGL unavailable");

	const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
	renderer.setClearColor(0x000000, 0);
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.28;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFShadowMap;
	renderer.localClippingEnabled = true;

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 90);
	const controls = new OrbitControls(camera, canvas);
	controls.enableZoom = false;
	controls.enablePan = false;
	controls.enableDamping = false;
	controls.rotateSpeed = 0.65;
	controls.minPolarAngle = Math.PI * 0.18;
	controls.maxPolarAngle = Math.PI * 0.54;
	controls.minAzimuthAngle = -Math.PI * 0.55;
	controls.maxAzimuthAngle = Math.PI * 0.55;
	controls.touches.ONE = THREE.TOUCH.ROTATE;
	controls.touches.TWO = THREE.TOUCH.PAN;
	canvas.style.touchAction = "pan-y";

	const textures = new Set<THREE.Texture>();
	const geometries = new Set<THREE.BufferGeometry>();
	const materials = new Set<THREE.Material>();
	const pendingImages: HTMLImageElement[] = [];

	const ownTexture = <T extends THREE.Texture>(texture: T): T => {
		textures.add(texture);
		return texture;
	};
	const material = (color: number, roughness = 0.5, metalness = 0.15) => {
		const value = new THREE.MeshStandardMaterial({ color, roughness, metalness });
		materials.add(value);
		return value;
	};
	const graphite = material(0x263334, 0.34, 0.45);
	const darkRubber = material(0x0d191c, 0.82, 0.05);
	const shell = material(0xc8e3d4, 0.33, 0.2);
	const mint = material(0x80f5c2, 0.28, 0.25);
	const lavender = material(0xb9a4e6, 0.4, 0.25);
	const cream = material(0xe1e5cf, 0.55, 0.05);
	const keyDark = material(0x52756b, 0.45, 0.2);
	const glow = new THREE.MeshStandardMaterial({
		color: 0x84f7c5,
		emissive: 0x4deca9,
		emissiveIntensity: 1.6,
		roughness: 0.3,
	});
	materials.add(glow);
	const violetGlow = new THREE.MeshStandardMaterial({
		color: 0xbeb5ff,
		emissive: 0x7b68ce,
		emissiveIntensity: 0.9,
		roughness: 0.35,
	});
	materials.add(violetGlow);

	// Digital Twin materials for workstation blueprint & X-Ray view modes
	const workstationTwinMat = new THREE.MeshStandardMaterial({
		color: 0x13383c,
		emissive: 0x1e665c,
		emissiveIntensity: 0.32,
		roughness: 0.25,
		metalness: 0.35,
		transparent: true,
		opacity: 0.32,
		depthWrite: false,
	});
	const workstationXrayMat = new THREE.MeshStandardMaterial({
		color: 0x1a535a,
		emissive: 0x4adcb8,
		emissiveIntensity: 0.22,
		roughness: 0.15,
		metalness: 0.1,
		transparent: true,
		opacity: 0.15,
		depthWrite: false,
	});
	const deskWireMat = new THREE.LineBasicMaterial({
		color: 0x7ef7cc,
		transparent: true,
		opacity: 0.52,
		depthWrite: false,
	});
	const keyActiveMat = new THREE.MeshStandardMaterial({
		color: 0xb8ffe2,
		emissive: 0x62f7c1,
		emissiveIntensity: 2.0,
		roughness: 0.2,
	});
	materials.add(workstationTwinMat);
	materials.add(workstationXrayMat);
	materials.add(deskWireMat);
	materials.add(keyActiveMat);

	const workstationParts: {
		mesh: THREE.Mesh;
		solidMaterial: THREE.Material;
		castShadow: boolean;
		canSwap: boolean;
	}[] = [];
	const workstationWireframes: THREE.LineSegments[] = [];

	const mesh = (
		geometry: THREE.BufferGeometry,
		surface: THREE.Material,
		parent: THREE.Object3D,
		opts: { trackTwin?: boolean; wireframe?: boolean } = {},
	) => {
		geometries.add(geometry);
		const result = new THREE.Mesh(geometry, surface);
		result.castShadow = true;
		result.receiveShadow = true;
		parent.add(result);
		if (opts.trackTwin !== false) {
			workstationParts.push({
				mesh: result,
				solidMaterial: surface,
				castShadow: true,
				canSwap: surface !== glow && surface !== violetGlow,
			});
		}
		if (opts.wireframe) {
			const edgeGeo = new THREE.EdgesGeometry(geometry, 26);
			geometries.add(edgeGeo);
			const lines = new THREE.LineSegments(edgeGeo, deskWireMat);
			lines.scale.setScalar(1.004);
			lines.userData.ignorePicking = true;
			lines.visible = false;
			result.add(lines);
			workstationWireframes.push(lines);
		}
		return result;
	};
	const box = (
		width: number,
		height: number,
		depth: number,
		radius: number,
		surface: THREE.Material,
		parent: THREE.Object3D,
		position: [number, number, number],
		opts?: { trackTwin?: boolean; wireframe?: boolean },
	) => {
		const result = mesh(
			new RoundedBoxGeometry(width, height, depth, 3, radius),
			surface,
			parent,
			opts,
		);
		result.position.set(...position);
		return result;
	};
	const sphere = (
		radius: number,
		surface: THREE.Material,
		parent: THREE.Object3D,
		position: [number, number, number],
	) => {
		const result = mesh(new THREE.SphereGeometry(radius, 20, 14), surface, parent);
		result.position.set(...position);
		return result;
	};
	const cylinder = (
		radius: number,
		height: number,
		surface: THREE.Material,
		parent: THREE.Object3D,
		position: [number, number, number],
	) => {
		const result = mesh(new THREE.CylinderGeometry(radius, radius, height, 36), surface, parent);
		result.position.set(...position);
		return result;
	};
	const roundedRect = (
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		w: number,
		h: number,
		r: number,
		fill: string,
	) => {
		ctx.fillStyle = fill;
		ctx.beginPath();
		ctx.roundRect(x, y, w, h, r);
		ctx.fill();
	};
	const textureCanvas = (width: number, height: number) => {
		const element = document.createElement("canvas");
		element.width = width;
		element.height = height;
		const ctx = element.getContext("2d");
		if (!ctx) throw new Error("Canvas texture unavailable");
		const texture = ownTexture(new THREE.CanvasTexture(element));
		texture.colorSpace = THREE.SRGBColorSpace;
		texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
		return { ctx, texture };
	};

	try {
		let selectedTech =
			options.techStack.find((tech) => tech.id === host.dataset.selectedTech) ||
			options.techStack[0];
		let selectedProject: Project | undefined;
		let acknowledgement = 0;
		let lastSyncedKey = "";
		let lastSyncedKeyAt = 0;
		let twinMode: TwinViewMode = "solid";

		const projectImages = new Map<
			string,
			{ image: HTMLImageElement; state: "loading" | "ready" | "error" }
		>();

		type PickAction = { kind: "screen" } | { kind: "robot" } | { kind: "technology"; id: string };
		const pickTargets = new Map<THREE.Object3D, PickAction>();

		// === Act 1: Floating Geek Workstation Group ===
		const assembly = new THREE.Group();
		assembly.rotation.y = -0.13;
		scene.add(assembly);

		box(5.3, 0.28, 3.5, 0.22, graphite, assembly, [0, -0.19, 0], { wireframe: true });
		box(5.17, 0.055, 3.38, 0.2, mint, assembly, [0, -0.025, 0]);
		box(5.05, 0.1, 3.28, 0.18, darkRubber, assembly, [0, 0.04, 0], { wireframe: true });
		const frontBadge = box(0.68, 0.13, 0.055, 0.035, lavender, assembly, [-1.7, -0.19, 1.75]);
		frontBadge.rotation.z = 0.02;
		for (const x of [-2.05, 2.05])
			for (const z of [-1.1, 1.1]) {
				cylinder(0.2, 0.13, graphite, assembly, [x, -0.39, z]);
				cylinder(0.14, 0.025, glow, assembly, [x, -0.465, z]);
			}
		for (let i = 0; i < 7; i++)
			box(0.035, 0.055, 0.025, 0.01, keyDark, assembly, [0.7 + i * 0.11, -0.2, 1.755]);
		for (const x of [-2.32, 2.32])
			for (const z of [-1.38, 1.38]) cylinder(0.045, 0.012, keyDark, assembly, [x, 0.1, z]);

		// Internal glowing circuit board revealed inside floating desk in TWIN / X-RAY modes!
		const circuitCanvas = textureCanvas(512, 320);
		const drawCircuitBoard = (light: boolean) => {
			const c = circuitCanvas.ctx;
			c.clearRect(0, 0, 512, 320);
			c.strokeStyle = light ? "#0e8e6699" : "#6ff7cb88";
			c.lineWidth = 2;
			for (let x = 24; x < 512; x += 32) {
				c.beginPath();
				c.moveTo(x, 16);
				c.lineTo(x, 304);
				c.stroke();
			}
			for (let y = 24; y < 320; y += 32) {
				c.beginPath();
				c.moveTo(16, y);
				c.lineTo(496, y);
				c.stroke();
			}
			c.strokeStyle = light ? "#6e59b5cc" : "#b9a4e6cc";
			c.lineWidth = 3;
			c.strokeRect(184, 96, 144, 128);
			c.fillStyle = light ? "#12a577aa" : "#8bf6c9aa";
			for (const [cx, cy] of [
				[88, 88],
				[424, 88],
				[88, 232],
				[424, 232],
				[256, 160],
			]) {
				c.beginPath();
				c.arc(cx, cy, 8, 0, Math.PI * 2);
				c.fill();
			}
			circuitCanvas.texture.needsUpdate = true;
		};
		drawCircuitBoard(false);
		const deskCircuitMat = new THREE.MeshBasicMaterial({
			map: circuitCanvas.texture,
			transparent: true,
			opacity: 0.72,
			depthWrite: false,
			toneMapped: false,
		});
		materials.add(deskCircuitMat);
		const deskCircuit = mesh(new THREE.PlaneGeometry(4.65, 2.9), deskCircuitMat, assembly, {
			trackTwin: false,
		});
		deskCircuit.rotation.x = -Math.PI / 2;
		deskCircuit.position.set(0, -0.08, 0);
		deskCircuit.castShadow = false;
		deskCircuit.visible = false;
		deskCircuit.userData.ignorePicking = true;

		// Sculpted monitor
		const monitor = new THREE.Group();
		monitor.position.set(-0.65, 0, -0.55);
		assembly.add(monitor);
		box(1.2, 0.1, 0.83, 0.09, shell, monitor, [0, 0.15, 0.12], { wireframe: true });
		box(0.39, 0.62, 0.24, 0.07, shell, monitor, [0, 0.48, -0.13]);
		box(0.48, 0.15, 0.27, 0.06, mint, monitor, [0, 0.68, -0.1]);
		const display = new THREE.Group();
		display.position.set(0, 1.69, 0);
		display.rotation.x = -0.075;
		monitor.add(display);
		box(2.94, 2.03, 0.49, 0.16, shell, display, [0, 0, 0], { wireframe: true });
		box(2.71, 1.73, 0.055, 0.13, graphite, display, [0, 0.07, 0.263]);
		box(2.58, 1.58, 0.027, 0.1, darkRubber, display, [0, 0.09, 0.303]);
		const screen = textureCanvas(1024, 640);
		const screenMaterial = new THREE.MeshBasicMaterial({ map: screen.texture, toneMapped: false });
		materials.add(screenMaterial);
		const screenMesh = mesh(new THREE.PlaneGeometry(2.47, 1.47), screenMaterial, display, {
			trackTwin: false,
		});
		screenMesh.position.set(0, 0.09, 0.322);
		screenMesh.castShadow = false;
		pickTargets.set(screenMesh, { kind: "screen" });

		const drawScreen = (time: number) => {
			const ctx = screen.ctx;
			ctx.fillStyle = "#0b191d";
			ctx.fillRect(0, 0, 1024, 640);
			if (selectedProject) {
				const preview = projectImages.get(selectedProject.id);
				if (preview?.state === "ready") {
					const scale = Math.min(
						1024 / preview.image.naturalWidth,
						640 / preview.image.naturalHeight,
					);
					const width = preview.image.naturalWidth * scale;
					const height = preview.image.naturalHeight * scale;
					ctx.drawImage(preview.image, (1024 - width) / 2, (640 - height) / 2, width, height);
					if (acknowledgement > 0) {
						ctx.fillStyle = `rgba(170, 245, 219, ${acknowledgement * 0.08})`;
						ctx.fillRect(0, 0, 1024, 640);
					}
				} else {
					ctx.font = "bold 48px sans-serif";
					ctx.fillStyle = selectedProject.color;
					ctx.fillText(selectedProject.title, 65, 260, 890);
					ctx.font = "28px sans-serif";
					ctx.fillStyle = "#c8dcd2";
					ctx.fillText(
						preview?.state === "error" ? "图片暂不可用 · 可在作品区查看介绍" : "正在打开作品预览…",
						65,
						330,
						890,
					);
				}
				screen.texture.needsUpdate = true;
				return;
			}
			const gradient = ctx.createRadialGradient(890, 50, 0, 680, 160, 720);
			gradient.addColorStop(0, selectedTech ? `${selectedTech.color}36` : "#203b42");
			gradient.addColorStop(1, "#0b191d");
			ctx.fillStyle = gradient;
			ctx.fillRect(0, 0, 1024, 640);
			for (let x = 0; x < 1024; x += 48) {
				ctx.fillStyle = "#65ae9710";
				ctx.fillRect(x, 0, 1, 640);
			}
			for (let y = 0; y < 640; y += 48) {
				ctx.fillStyle = "#65ae9710";
				ctx.fillRect(0, y, 1024, 1);
			}
			roundedRect(ctx, 35, 29, 954, 48, 12, "#243936");
			for (let i = 0; i < 3; i++) {
				ctx.beginPath();
				ctx.arc(61 + i * 22, 53, 6, 0, Math.PI * 2);
				ctx.fillStyle = ["#c7a08e", "#d5d18a", "#88e1b2"][i];
				ctx.fill();
			}
			ctx.font = "20px monospace";
			ctx.fillStyle = "#c5d7d2";
			ctx.fillText(`${options.name.toLowerCase()}@digital-twin`, 155, 60);
			ctx.fillStyle = "#8bf6c9";
			ctx.fillText(`MODE:${twinMode.toUpperCase()}`, 790, 60);

			ctx.fillStyle = selectedTech?.color || "#94facb";
			ctx.font = "25px monospace";
			ctx.fillText("HELLO, WORLD_", 62, 146);
			ctx.font = "bold 106px sans-serif";
			ctx.fillStyle = "#ecfff6";
			ctx.fillText(
				options.name.length > 12 ? options.name.slice(0, 12) : options.name,
				55,
				270,
				850,
			);
			ctx.fillStyle = "#a5c6b9";
			ctx.font = "26px sans-serif";
			ctx.fillText("FULL-STACK DEVELOPER", 61, 332);
			roundedRect(ctx, 58, 377, 907, 179, 13, "#142726");
			ctx.fillStyle = selectedTech?.color || "#a4f0d0";
			ctx.fillRect(58, 394, 4, 140);
			ctx.font = "19px monospace";
			ctx.fillText(
				selectedTech?.category === "后端"
					? "BACKEND / SELECTED TECHNOLOGY"
					: "FRONTEND / SELECTED TECHNOLOGY",
				86,
				414,
			);
			ctx.font = "bold 45px sans-serif";
			ctx.fillText(selectedTech?.name || "My toolkit", 86, 471, 810);
			ctx.fillStyle = "#c8dcd2";
			ctx.font = "27px sans-serif";
			ctx.fillText(selectedTech?.description || "STAY CURIOUS. KEEP BUILDING.", 86, 523, 810);

			// Live physical-keyboard mirror footer line!
			const recentKey = lastSyncedKey && performance.now() - lastSyncedKeyAt < 5000;
			ctx.fillStyle = recentKey ? "#8bf6c9" : "#93b2a7";
			ctx.font = "18px monospace";
			ctx.fillText(
				recentKey
					? `TWIN KEY_SYNC // [${lastSyncedKey}] DETECTED ON DESK`
					: `CREATE SOMETHING THAT MATTERS. / ${options.count} NOTES`,
				62,
				600,
				840,
			);
			if (Math.sin(time * 2.6) > -0.3) {
				ctx.fillStyle = selectedTech?.color || "#8cf6c8";
				ctx.fillRect(931, 580, 12, 23);
			}
			screen.texture.needsUpdate = true;
		};
		drawScreen(0);

		const powerLight = sphere(0.035, glow, display, [1.21, -0.89, 0.263]);
		powerLight.scale.y = 0.65;
		for (let i = 0; i < 4; i++)
			box(0.12, 0.023, 0.018, 0.01, keyDark, display, [-1.1 + i * 0.18, -0.87, 0.255]);
		const sticker = box(0.38, 0.12, 0.018, 0.025, lavender, display, [0.76, -0.87, 0.257]);
		sticker.rotation.z = -0.04;
		for (let i = 0; i < 8; i++)
			box(0.045, 0.42, 0.015, 0.012, keyDark, display, [-0.7 + i * 0.2, 0, -0.252]);

		// === Interactive Real-Time Mirrored Mechanical Keyboard ===
		const keyboard = new THREE.Group();
		keyboard.position.set(-0.48, 0.17, 1.0);
		keyboard.rotation.y = 0.035;
		assembly.add(keyboard);
		box(2.58, 0.15, 0.91, 0.09, shell, keyboard, [0, 0, 0], { wireframe: true });
		box(2.43, 0.035, 0.8, 0.055, graphite, keyboard, [0, 0.092, 0]);

		const keyGeometry = new RoundedBoxGeometry(0.165, 0.095, 0.15, 2, 0.026);
		geometries.add(keyGeometry);

		const allKeycaps: KeycapEntry[] = [];
		const gridKeycaps: KeycapEntry[][] = [[], [], []];
		for (let row = 0; row < 3; row++) {
			for (let column = 0; column < 12; column++) {
				const surface = row === 0 && column === 0 ? lavender : column > 9 ? mint : cream;
				const key = mesh(keyGeometry, surface, keyboard);
				key.position.set(-1.08 + column * 0.195, 0.15, -0.27 + row * 0.2);
				const entry: KeycapEntry = {
					mesh: key,
					baseY: 0.15,
					solidMaterial: surface,
					heat: 0,
					label: `R${row}C${column}`,
				};
				gridKeycaps[row].push(entry);
				allKeycaps.push(entry);
			}
		}
		for (const x of [-1.08, -0.88, -0.68, 0.68, 0.88, 1.08]) {
			const modKey = box(0.165, 0.095, 0.14, 0.025, keyDark, keyboard, [x, 0.15, 0.33]);
			allKeycaps.push({
				mesh: modKey,
				baseY: 0.15,
				solidMaterial: keyDark,
				heat: 0,
				label: "MOD",
			});
		}
		const spacebarMesh = box(1.04, 0.095, 0.14, 0.025, mint, keyboard, [0, 0.15, 0.33]);
		const spacebarEntry: KeycapEntry = {
			mesh: spacebarMesh,
			baseY: 0.15,
			solidMaterial: mint,
			heat: 0,
			label: "SPACE",
		};
		allKeycaps.push(spacebarEntry);

		const mouse = box(0.4, 0.2, 0.64, 0.15, lavender, assembly, [1.22, 0.22, 1.08], {
			wireframe: true,
		});
		mouse.rotation.y = -0.15;
		box(0.03, 0.02, 0.13, 0.01, darkRubber, assembly, [1.22, 0.33, 0.96]);

		// === Miniature 3D Desk Smart LED Clock (Real Local Time Digital Twin!) ===
		const deskClock = new THREE.Group();
		deskClock.position.set(-2.12, 0.25, 0.92);
		deskClock.rotation.y = 0.42;
		assembly.add(deskClock);
		box(0.76, 0.38, 0.24, 0.08, graphite, deskClock, [0, 0, 0], { wireframe: true });
		box(0.66, 0.29, 0.04, 0.04, darkRubber, deskClock, [0, 0, 0.11]);
		box(0.54, 0.03, 0.12, 0.012, mint, deskClock, [0, 0.195, -0.01]);

		const clockCanvas = textureCanvas(256, 128);
		const clockScreenMat = new THREE.MeshBasicMaterial({
			map: clockCanvas.texture,
			toneMapped: false,
		});
		materials.add(clockScreenMat);
		const clockFace = mesh(new THREE.PlaneGeometry(0.6, 0.24), clockScreenMat, deskClock, {
			trackTwin: false,
		});
		clockFace.position.set(0, 0, 0.134);
		clockFace.castShadow = false;

		let lastClockSecond = "";
		const clockHudEl = (storyRoot || document).querySelector<HTMLElement>("[data-twin-clock]");
		const pinClockEl = (storyRoot || document).querySelector<HTMLElement>("[data-pin-clock]");
		const updateRealClock = () => {
			const now = new Date();
			const hh = String(now.getHours()).padStart(2, "0");
			const mm = String(now.getMinutes()).padStart(2, "0");
			const ss = String(now.getSeconds()).padStart(2, "0");
			const timeStr = `${hh}:${mm}:${ss}`;
			if (timeStr === lastClockSecond) return;
			lastClockSecond = timeStr;

			if (clockHudEl) clockHudEl.textContent = timeStr;
			if (pinClockEl) pinClockEl.textContent = `${hh}:${mm}`;

			const c = clockCanvas.ctx;
			c.fillStyle = "#081418";
			c.fillRect(0, 0, 256, 128);
			c.strokeStyle = "#8bf6c955";
			c.lineWidth = 3;
			c.strokeRect(4, 4, 248, 120);
			c.fillStyle = "#76988d";
			c.font = "600 18px monospace";
			c.textAlign = "left";
			const days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
			c.fillText(`LOCAL · ${days[now.getDay()]}`, 18, 30);
			c.fillStyle = "#8bf6c9";
			c.beginPath();
			c.arc(232, 23, 5, 0, Math.PI * 2);
			c.fill();
			c.font = "700 46px monospace";
			c.textAlign = "center";
			c.fillStyle = "#d9fff0";
			c.fillText(timeStr, 128, 92);
			clockCanvas.texture.needsUpdate = true;
		};
		updateRealClock();

		// Desk levitation pad
		const deskPadPos = new THREE.Vector3(1.74, 0.26, -0.12);
		cylinder(0.58, 0.07, graphite, assembly, [1.74, 0.14, -0.12]);
		const levitation = mesh(new THREE.TorusGeometry(0.45, 0.022, 8, 56), glow, assembly);
		levitation.rotation.x = Math.PI / 2;
		levitation.position.set(1.74, 0.2, -0.12);

		// Orbit arcs & floating accents
		const orbit = new THREE.Group();
		orbit.position.set(0.2, 1.25, -1.12);
		orbit.rotation.set(0.35, -0.15, -0.33);
		assembly.add(orbit);
		const ring = mesh(
			new THREE.TorusGeometry(2.58, 0.018, 8, 110, Math.PI * 1.58),
			lavender,
			orbit,
		);
		ring.rotation.z = 0.35;
		ring.castShadow = false;
		const orbitNode = sphere(0.085, glow, orbit, [0, 0, 0]);
		const smallNode = sphere(0.065, violetGlow, orbit, [0, 0, 0]);
		const floatingCube = box(0.23, 0.23, 0.23, 0.035, mint, assembly, [-2.3, 2.3, 0.3]);
		floatingCube.rotation.set(0.5, 0.5, 0.5);
		const floatingDiamond = mesh(new THREE.OctahedronGeometry(0.2), violetGlow, assembly);
		floatingDiamond.position.set(2.6, 2.05, 0.35);

		// Floating technology badges around workstation
		const badges: THREE.Group[] = [];
		const badgeSurfaces: THREE.MeshStandardMaterial[] = [];
		const badgeTextures: {
			ctx: CanvasRenderingContext2D;
			texture: THREE.CanvasTexture;
			image?: HTMLImageElement;
		}[] = [];
		const drawBadge = (index: number) => {
			const tech = options.techStack[index];
			const badge = badgeTextures[index];
			if (!badge || !tech) return;
			const selected = tech.id === selectedTech?.id;
			badge.ctx.clearRect(0, 0, 256, 192);
			roundedRect(badge.ctx, 0, 0, 256, 192, 22, selected ? "#25403b" : "#17272a");
			if (selected) {
				badge.ctx.strokeStyle = tech.color;
				badge.ctx.lineWidth = 6;
				badge.ctx.beginPath();
				badge.ctx.roundRect(3, 3, 250, 186, 20);
				badge.ctx.stroke();
			}
			if (badge.image) badge.ctx.drawImage(badge.image, 80, 17, 96, 96);
			else {
				badge.ctx.fillStyle = tech.color;
				badge.ctx.font = "bold 68px sans-serif";
				badge.ctx.textAlign = "center";
				badge.ctx.fillText(tech.short, 128, 100, 225);
			}
			badge.ctx.fillStyle = selected ? "#f0fff5" : "#b9ccc4";
			badge.ctx.font = "19px monospace";
			badge.ctx.textAlign = "center";
			badge.ctx.fillText(tech.name.toUpperCase(), 128, 151, 230);
			badge.texture.needsUpdate = true;
		};
		const badgePositions: [number, number, number][] = [
			[-2.18, 2.95, -0.4],
			[0, 3.25, -0.5],
			[2.25, 2.85, -0.25],
			[-2.45, 0.95, 0.8],
			[2.4, 0.65, 0.9],
		];
		for (let index = 0; index < options.techStack.length; index++) {
			const badge = new THREE.Group();
			pickTargets.set(badge, { kind: "technology", id: options.techStack[index].id });
			badge.position.set(...badgePositions[index % badgePositions.length]);
			badge.rotation.y = 0.36;
			badge.rotation.x = -0.12;
			assembly.add(badge);
			const badgeSurface = material(0x263334, 0.34, 0.45);
			box(0.69, 0.56, 0.1, 0.09, badgeSurface, badge, [0, 0, 0]);
			badgeSurfaces.push(badgeSurface);
			const badgeTexture = textureCanvas(256, 192);
			badgeTextures.push(badgeTexture);
			drawBadge(index);
			const badgeMaterial = new THREE.MeshBasicMaterial({
				map: badgeTexture.texture,
				toneMapped: false,
			});
			materials.add(badgeMaterial);
			const face = mesh(new THREE.PlaneGeometry(0.61, 0.46), badgeMaterial, badge, {
				trackTwin: false,
			});
			face.position.z = 0.06;
			face.castShadow = false;
			badges.push(badge);
		}

		// Soft contact shadow under the Act 1 workstation
		const shadowCanvas = textureCanvas(128, 128);
		const gradient = shadowCanvas.ctx.createRadialGradient(64, 64, 5, 64, 64, 60);
		gradient.addColorStop(0, "rgba(0,0,0,.5)");
		gradient.addColorStop(1, "rgba(0,0,0,0)");
		shadowCanvas.ctx.fillStyle = gradient;
		shadowCanvas.ctx.fillRect(0, 0, 128, 128);
		shadowCanvas.texture.needsUpdate = true;
		const shadowMaterial = new THREE.MeshBasicMaterial({
			map: shadowCanvas.texture,
			transparent: true,
			depthWrite: false,
			opacity: 0.8,
		});
		materials.add(shadowMaterial);
		const shadow = mesh(new THREE.PlaneGeometry(8.6, 6.5), shadowMaterial, assembly, {
			trackTwin: false,
		});
		shadow.rotation.x = -Math.PI / 2;
		shadow.position.y = -0.75;
		shadow.castShadow = false;
		const shadowReceiverMaterial = new THREE.ShadowMaterial({ opacity: 0.17 });
		materials.add(shadowReceiverMaterial);
		const shadowReceiver = mesh(new THREE.PlaneGeometry(18, 18), shadowReceiverMaterial, scene, {
			trackTwin: false,
		});
		shadowReceiver.rotation.x = -Math.PI / 2;
		shadowReceiver.position.y = -0.72;
		shadowReceiver.castShadow = false;

		// === Chibi Robot & Act 2/3 Circular Hologram Pedestal Stage ===
		const robotRig = createRobotRig(
			host,
			{ geometries, materials, textures },
			{ shell, lavender, graphite, darkRubber, mint, glow },
		);
		const robot = robotRig.object;
		pickTargets.set(robot, { kind: "robot" });
		scene.add(robot);

		const hologramStage = createHologramStage(
			{ geometries, materials, textures },
			host.clientWidth < 600,
		);
		scene.add(hologramStage.group);

		// === Studio + Hologram Lighting ===
		const hemisphere = new THREE.HemisphereLight(0xd4ffee, 0x2d3f59, 2.7);
		scene.add(hemisphere);
		const keyLight = new THREE.DirectionalLight(0xecffe4, 4.4);
		keyLight.position.set(-3, 7, 6);
		keyLight.castShadow = true;
		const shadowSize = host.clientWidth < 500 ? 512 : 1024;
		keyLight.shadow.mapSize.set(shadowSize, shadowSize);
		keyLight.shadow.camera.left = -5;
		keyLight.shadow.camera.right = 5;
		keyLight.shadow.camera.top = 6;
		keyLight.shadow.camera.bottom = -5;
		keyLight.shadow.camera.near = 0.1;
		keyLight.shadow.camera.far = 20;
		keyLight.shadow.normalBias = 0.04;
		keyLight.shadow.bias = -0.0001;
		keyLight.shadow.radius = 4;
		scene.add(keyLight);
		const rimLight = new THREE.DirectionalLight(0xb7a4ff, 4.4);
		rimLight.position.set(5, 3.5, -4);
		scene.add(rimLight);
		const fillLight = new THREE.DirectionalLight(0x78ffd2, 1.7);
		fillLight.position.set(-4, 1.2, 2.5);
		scene.add(fillLight);

		const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
		const eventController = new AbortController();
		const { signal } = eventController;
		let disposed = false;
		let lost = false;
		let visible = true;
		let pageSuspended = false;
		let playing = true;
		let frame = 0;
		let previous = 0;
		let elapsed = 0;
		let lastScreen = -1;
		let frameCount = 0;

		// Real telemetry HUD elements (updated calmly, never spamming layout)
		const yawHudEl = (storyRoot || document).querySelector<HTMLElement>("[data-twin-yaw]");
		const pitchHudEl = (storyRoot || document).querySelector<HTMLElement>("[data-twin-pitch]");
		const fpsHudEl = (storyRoot || document).querySelector<HTMLElement>("[data-twin-fps]");
		const keyHudEl = (storyRoot || document).querySelector<HTMLElement>("[data-twin-key]");
		const scanSlider = (storyRoot || document).querySelector<HTMLInputElement>("[data-twin-scan-slider]");
		const scanReadout = (storyRoot || document).querySelector<HTMLElement>("[data-twin-scan-readout]");
		const pinMonitorText = (storyRoot || document).querySelector<HTMLElement>("[data-pin-monitor-value]");
		const pinKeyText = (storyRoot || document).querySelector<HTMLElement>("[data-pin-key-value]");

		let fpsFrames = 0;
		let fpsLastMark = performance.now();
		let lastTelemetryPush = 0;

		let storyProgress = THREE.MathUtils.clamp(Number(host.dataset.robotStoryProgress) || 0, 0, 1);
		let parallaxX = 0;
		let parallaxY = 0;
		let targetParallaxX = 0;
		let targetParallaxY = 0;
		let isDragging = false;
		let userAzimuth = 0;
		let userPolar = 0;
		let lastTransfer = 0;

		const deskRobotWorld = new THREE.Vector3();
		const pedestalRobotPos = new THREE.Vector3(0, 0.28, 0);
		const act1Target = new THREE.Vector3();
		const act2Target = new THREE.Vector3();
		const currentTarget = new THREE.Vector3();
		const act1Cam = new THREE.Vector3();
		const act2Cam = new THREE.Vector3();
		const baseCamPos = new THREE.Vector3();
		const baseOffset = new THREE.Vector3();
		const baseSpherical = new THREE.Spherical();
		const dragOffset = new THREE.Vector3();
		const dragSpherical = new THREE.Spherical();
		const projVec = new THREE.Vector3();
		const pinMonitorWorld = new THREE.Vector3();
		const pinKbWorld = new THREE.Vector3();
		const pinBotWorld = new THREE.Vector3();

		const applyTwinMode = (nextMode: TwinViewMode) => {
			twinMode = nextMode;
			host.dataset.twinMode = nextMode;
			if (storyRoot) storyRoot.dataset.twinMode = nextMode;
			robotRig.setTwinMode(nextMode);

			const isSolid = nextMode === "solid";
			const swapMat = nextMode === "xray" ? workstationXrayMat : workstationTwinMat;
			for (const item of workstationParts) {
				if (!item.canSwap) continue;
				item.mesh.material = isSolid ? item.solidMaterial : swapMat;
				item.mesh.castShadow = isSolid && item.castShadow;
			}
			for (const wire of workstationWireframes) wire.visible = !isSolid;
			deskCircuit.visible = !isSolid;
			drawScreen(elapsed);
		};

		const computeChoreography = (p: number) => {
			const peelMix = THREE.MathUtils.smoothstep(p, 0.04, 0.28);
			const transfer = THREE.MathUtils.smoothstep(p, 0.09, 0.34);
			const scrollScan = THREE.MathUtils.smoothstep(p, 0.3, 0.86);
			const manual = host.dataset.twinScanManual === "true";
			const manualVal = THREE.MathUtils.clamp(Number(host.dataset.twinScanValue) || 0, 0, 100) / 100;
			const scan = manual ? manualVal : scrollScan;
			return { peelMix, transfer, scan, manual };
		};

		const syncCameraFromChoreography = (transfer: number, scan: number, applyControls = true) => {
			const aspect = camera.aspect || 1.6;
			if (aspect >= 1.15) {
				act1Cam.set(5.9, 4.5, 10.6);
				act1Target.set(-1.65, 1.32, 0.0);
				const arcX = Math.sin((scan - 0.45) * 1.1) * 0.95;
				const zDist = 7.25 - Math.sin(scan * Math.PI) * 0.42;
				act2Cam.set(arcX, 2.08 - scan * 0.14, zDist);
				act2Target.set(0.0, 1.16, 0.0);
			} else if (aspect >= 0.85) {
				act1Cam.set(5.6, 4.7, 11.4);
				act1Target.set(-0.95, 1.28, 0.0);
				const arcX = Math.sin((scan - 0.45) * 0.85) * 0.68;
				act2Cam.set(arcX, 2.06 - scan * 0.12, 7.55);
				act2Target.set(0.0, 1.18, 0.0);
			} else {
				act1Cam.set(4.8, 4.8, 13.4);
				act1Target.set(0.0, 2.55, 0.0);
				const arcX = Math.sin((scan - 0.45) * 0.6) * 0.38;
				act2Cam.set(arcX, 1.92 - scan * 0.1, 8.2);
				act2Target.set(0.0, 0.65, 0.0);
			}

			currentTarget.lerpVectors(act1Target, act2Target, transfer);
			baseCamPos.lerpVectors(act1Cam, act2Cam, transfer);

			if (!applyControls || isDragging) return;

			baseOffset.copy(baseCamPos).sub(currentTarget);
			baseSpherical.setFromVector3(baseOffset);

			const parallaxWeight = reducedMotion.matches ? 0.45 : 1;
			baseSpherical.theta += userAzimuth + parallaxX * 0.16 * parallaxWeight;
			baseSpherical.phi = THREE.MathUtils.clamp(
				baseSpherical.phi + userPolar - parallaxY * 0.07 * parallaxWeight,
				controls.minPolarAngle,
				controls.maxPolarAngle,
			);

			controls.target.copy(currentTarget);
			camera.position.copy(currentTarget).add(baseOffset.setFromSpherical(baseSpherical));
			camera.lookAt(currentTarget);
			controls.update();
		};

		const projectCalloutAnchors = (peelMix: number, transfer: number, scan: number) => {
			if (!storyRoot) return;
			storyRoot.style.setProperty("--peel-mix", peelMix.toFixed(4));
			storyRoot.style.setProperty("--stage-mix", transfer.toFixed(4));
			storyRoot.style.setProperty("--scan-progress", scan.toFixed(4));

			camera.updateMatrixWorld();
			const writeVar = (prefix: string, worldPos: THREE.Vector3, minX = 14, maxX = 86) => {
				projVec.copy(worldPos).project(camera);
				const xPct = THREE.MathUtils.clamp((projVec.x * 0.5 + 0.5) * 100, minX, maxX);
				const yPct = THREE.MathUtils.clamp((-projVec.y * 0.5 + 0.5) * 100, 16, 82);
				storyRoot.style.setProperty(`--${prefix}-x`, `${xPct.toFixed(2)}%`);
				storyRoot.style.setProperty(`--${prefix}-y`, `${yPct.toFixed(2)}%`);
			};

			const anchors = robotRig.getAnchorWorldPositions();
			writeVar("anchor-head", anchors.head);
			writeVar("anchor-torso", anchors.torso);
			writeVar("anchor-arm", anchors.arm);

			// Project Act 1 Spatial Telemetry Pins when visible
			if (storyRoot.dataset.twinPins === "true" && assembly.visible) {
				assembly.updateWorldMatrix(true, false);
				pinMonitorWorld.set(-0.7, 2.78, -0.45).applyMatrix4(assembly.matrixWorld);
				pinKbWorld.set(-0.55, 0.42, 1.48).applyMatrix4(assembly.matrixWorld);
				pinBotWorld.set(2.1, 1.55, -0.1).applyMatrix4(assembly.matrixWorld);
				writeVar("pin-monitor", pinMonitorWorld, 24, 88);
				writeVar("pin-kb", pinKbWorld, 24, 88);
				writeVar("pin-bot", pinBotWorld, 24, 90);
			}
		};

		const updateTelemetryHud = (now: number, scan: number, manual: boolean) => {
			if (now - lastTelemetryPush < 160) return;
			lastTelemetryPush = now;
			updateRealClock();

			dragOffset.copy(camera.position).sub(controls.target);
			dragSpherical.setFromVector3(dragOffset);
			const yawDeg = Math.round(THREE.MathUtils.radToDeg(dragSpherical.theta));
			const pitchDeg = Math.round(THREE.MathUtils.radToDeg(dragSpherical.phi));
			if (yawHudEl) {
				const yawSign = yawDeg >= 0 ? "+" : "-";
				yawHudEl.textContent = `${yawSign}${String(Math.abs(yawDeg)).padStart(3, "0")}°`;
			}
			if (pitchHudEl) pitchHudEl.textContent = `${String(Math.abs(pitchDeg)).padStart(3, "0")}°`;

			const pct = Math.round(scan * 100);
			if (scanReadout) scanReadout.textContent = `${String(pct).padStart(3, "0")}%`;
			if (scanSlider && !manual && document.activeElement !== scanSlider) {
				scanSlider.value = String(pct);
			}
		};

		const evaluateScene = (delta: number, time: number, isPlaying: boolean) => {
			const calm = reducedMotion.matches;
			const targetProgress = THREE.MathUtils.clamp(
				Number(host.dataset.robotStoryProgress) || 0,
				0,
				1,
			);

			if (isPlaying && delta > 0) {
				storyProgress = THREE.MathUtils.lerp(
					storyProgress,
					targetProgress,
					1 - Math.exp(-delta * (calm ? 12 : 6.8)),
				);
			}

			const { peelMix, transfer, scan, manual } = computeChoreography(storyProgress);

			if (Math.abs(transfer - lastTransfer) > 0.0005 && !isDragging) {
				const settle = Math.min(1, delta * 4.5);
				userAzimuth = THREE.MathUtils.lerp(userAzimuth, 0, settle);
				userPolar = THREE.MathUtils.lerp(userPolar, 0, settle);
			}
			lastTransfer = transfer;

			const pDamp = delta > 0 ? 1 - Math.exp(-delta * 5.5) : 1;
			parallaxX = THREE.MathUtils.lerp(
				parallaxX,
				isPlaying && !isDragging ? targetParallaxX : 0,
				pDamp,
			);
			parallaxY = THREE.MathUtils.lerp(
				parallaxY,
				isPlaying && !isDragging ? targetParallaxY : 0,
				pDamp,
			);

			// Animate live physical-keyboard mirrored keycaps smoothly
			for (const k of allKeycaps) {
				if (k.heat > 0) {
					k.heat = Math.max(0, k.heat - delta * 3.8);
					k.mesh.position.y = k.baseY - k.heat * 0.048;
					const targetMat =
						k.heat > 0.08
							? keyActiveMat
							: twinMode === "solid"
								? k.solidMaterial
								: twinMode === "xray"
									? workstationXrayMat
									: workstationTwinMat;
					if (k.mesh.material !== targetMat) k.mesh.material = targetMat;
				}
			}

			// Act 1 Workstation idle + peel-away motion
			const idleY = Math.sin(time * 1.2) * (calm ? 0.04 : 0.09);
			const idleRotY = -0.13 + Math.sin(time * 0.43) * (calm ? 0.04 : 0.1);
			assembly.visible = peelMix < 0.99;
			assembly.position.set(-peelMix * 0.6, idleY + peelMix * 2.9, -peelMix * 4.6);
			assembly.rotation.y = idleRotY - peelMix * 0.35;
			assembly.scale.setScalar(1 - peelMix * 0.42);
			shadowMaterial.opacity =
				(document.documentElement.dataset.theme === "light" ? 0.55 : 0.8) *
				(1 - peelMix) *
				(twinMode === "solid" ? 1 : 0.35);

			// Robot glides from workstation pad -> center pedestal
			assembly.updateWorldMatrix(true, false);
			deskRobotWorld.copy(deskPadPos).applyMatrix4(assembly.matrixWorld);
			const hopArc = Math.sin(transfer * Math.PI) * 0.52;
			robot.position.lerpVectors(deskRobotWorld, pedestalRobotPos, transfer);
			robot.position.y += hopArc;
			robot.scale.setScalar(THREE.MathUtils.lerp(0.62, 1.02, transfer));
			robot.rotation.y = THREE.MathUtils.lerp(idleRotY - 0.14, 0, transfer);

			hologramStage.update(transfer, scan, time, isPlaying);
			robotRig.update(delta, time, isPlaying, calm, scan, transfer);

			fillLight.intensity = 1.6 + scan * 1.3;
			rimLight.intensity = 4.2 + transfer * 1.1;

			if (assembly.visible) {
				glow.emissiveIntensity = 1.6 + Math.sin(acknowledgement * Math.PI) * 0.65;
				orbitNode.position.set(Math.cos(time * 0.63) * 2.58, Math.sin(time * 0.63) * 2.58, 0);
				smallNode.position.set(
					Math.cos(time * 0.63 + Math.PI) * 2.58,
					Math.sin(time * 0.63 + Math.PI) * 2.58,
					0,
				);
				floatingCube.rotation.y = time * 0.6;
				floatingCube.rotation.z = time * 0.3;
				floatingCube.position.y = 2.3 + Math.sin(time * 1.65 + 0.5) * 0.15;
				floatingDiamond.rotation.y = time * 0.65;
				floatingDiamond.position.y = 2.05 + Math.sin(time * 1.5) * 0.2;
				for (let index = 0; index < badges.length; index++) {
					const badge = badges[index];
					badge.position.y =
						badgePositions[index % badgePositions.length][1] +
						Math.sin(time * 1.25 + index * 1.4) * 0.1;
					badge.rotation.z = Math.sin(time * 0.55 + index) * 0.06;
				}
			}

			syncCameraFromChoreography(transfer, scan, true);
			projectCalloutAnchors(peelMix, transfer, scan);
			updateTelemetryHud(performance.now(), scan, manual);
		};

		const canRender = () => !disposed && !lost && !document.hidden && !pageSuspended && visible;
		const render = () => {
			if (canRender()) {
				renderer.render(scene, camera);
				host.dataset.sceneFrame = String(++frameCount);
			}
		};

		const applySelection = (respond = false) => {
			selectedTech =
				options.techStack.find((tech) => tech.id === host.dataset.selectedTech) ||
				options.techStack[0];
			selectedProject =
				host.dataset.screenMode === "project"
					? options.projects.find((project) => project.id === host.dataset.selectedProject)
					: undefined;
			if (selectedProject && !projectImages.has(selectedProject.id)) {
				const project = selectedProject;
				const image = new Image();
				image.decoding = "async";
				const preview: { image: HTMLImageElement; state: "loading" | "ready" | "error" } = {
					image,
					state: "loading",
				};
				projectImages.set(project.id, preview);
				pendingImages.push(image);
				const finish = (state: "ready" | "error") => {
					image.onload = null;
					image.onerror = null;
					if (disposed) return;
					preview.state = state;
					if (selectedProject?.id !== project.id) return;
					host.dataset.projectImageState = state;
					drawScreen(elapsed);
					render();
				};
				image.onload = () => finish("ready");
				image.onerror = () => finish("error");
				image.src = project.preview;
			}
			acknowledgement = respond && playing ? 1 : 0;
			if (respond) {
				robotRig.cancelAction();
				robotRig.wake();
			}
			for (let index = 0; index < badges.length; index++) {
				const tech = options.techStack[index];
				const active = tech.id === selectedTech?.id;
				badgeSurfaces[index].emissive.set(active ? tech.color : 0x000000);
				badgeSurfaces[index].emissiveIntensity = active ? 0.28 : 0;
				badges[index].scale.setScalar(active ? 1.12 : 1);
				drawBadge(index);
			}
			const accent = selectedProject?.color || selectedTech?.color || "#8bf6c9";
			glow.color.set(accent);
			glow.emissive.set(accent);
			const light = document.documentElement.dataset.theme === "light";
			hologramStage.setTheme(light, accent);
			robotRig.setTheme(light, "#8bf6c9");

			if (pinMonitorText) {
				pinMonitorText.textContent = selectedProject
					? selectedProject.title.split(" · ")[0]
					: selectedTech?.name || "Stack";
			}

			const techIndex = options.techStack.findIndex((tech) => tech.id === selectedTech?.id);
			robotRig.setTechnology(
				selectedProject ? undefined : selectedTech,
				badgeTextures[techIndex]?.image,
			);
			evaluateScene(0, elapsed, playing);
			drawScreen(elapsed);
			host.dataset.renderedTech = selectedTech?.id || "";
			host.dataset.renderedMode = selectedProject ? "project" : "technology";
			host.dataset.renderedProject = selectedProject?.id || "";
			host.dataset.projectImageState = selectedProject
				? projectImages.get(selectedProject.id)?.state
				: "";
			render();
		};

		host.addEventListener(WORKSTATION_SELECTION_EVENT, () => applySelection(true), { signal });
		host.addEventListener(
			ROBOT_COMMAND_EVENT,
			() => {
				robotRig.syncCommand(playing);
				evaluateScene(0, elapsed, playing);
				render();
			},
			{ signal },
		);
		host.addEventListener(
			TWIN_MODE_EVENT,
			() => {
				const next = (host.dataset.twinMode as TwinViewMode) || "solid";
				applyTwinMode(next);
				evaluateScene(0, elapsed, playing);
				render();
			},
			{ signal },
		);
		host.addEventListener(
			TWIN_SCAN_EVENT,
			() => {
				if (host.dataset.twinScanManual === "true" && twinMode !== "solid") {
					applyTwinMode("solid");
				}
				evaluateScene(0, elapsed, playing);
				render();
			},
			{ signal },
		);

		// Real physical keyboard -> 3D mechanical keyboard live digital twin sync!
		window.addEventListener(
			"keydown",
			(event) => {
				if (event.ctrlKey || event.metaKey || event.altKey || !visible) return;
				if (document.querySelector("dialog[open]")) return;
				const target = event.target as HTMLElement | null;
				if (
					target &&
					(target.tagName === "INPUT" ||
						target.tagName === "TEXTAREA" ||
						target.tagName === "SELECT" ||
						target.isContentEditable)
				)
					return;

				let entry: KeycapEntry | undefined;
				let displayLabel = "";
				if (event.code === "Space") {
					entry = spacebarEntry;
					displayLabel = "SPACE";
				} else if (KEY_CODE_GRID[event.code]) {
					const mapped = KEY_CODE_GRID[event.code];
					entry = gridKeycaps[mapped.row]?.[mapped.col];
					displayLabel = mapped.label;
				} else if (event.key && event.key.length === 1) {
					const hash = event.key.charCodeAt(0) % 36;
					entry = gridKeycaps[Math.floor(hash / 12)]?.[hash % 12];
					displayLabel = event.key.toUpperCase();
				}
				if (!entry) return;

				entry.heat = 1;
				entry.mesh.position.y = entry.baseY - 0.048;
				entry.mesh.material = keyActiveMat;
				lastSyncedKey = displayLabel;
				lastSyncedKeyAt = performance.now();
				host.dataset.lastTwinKey = displayLabel;
				if (keyHudEl) keyHudEl.textContent = `[${displayLabel}]`;
				if (pinKeyText) pinKeyText.textContent = `同步 [${displayLabel}]`;
				robotRig.nudgeKeyboardReaction();
				if (assembly.visible) drawScreen(elapsed);
				if (!playing) render();
			},
			{ passive: true, signal },
		);

		controls.addEventListener("start", () => {
			isDragging = true;
			robotRig.clearAttention();
		});
		controls.addEventListener("end", () => {
			const { transfer, scan } = computeChoreography(storyProgress);
			syncCameraFromChoreography(transfer, scan, false);
			baseOffset.copy(baseCamPos).sub(currentTarget);
			baseSpherical.setFromVector3(baseOffset);
			dragOffset.copy(camera.position).sub(currentTarget);
			dragSpherical.setFromVector3(dragOffset);
			userAzimuth = THREE.MathUtils.clamp(dragSpherical.theta - baseSpherical.theta, -1.1, 1.1);
			userPolar = THREE.MathUtils.clamp(dragSpherical.phi - baseSpherical.phi, -0.45, 0.45);
			isDragging = false;
		});
		controls.addEventListener("change", () => {
			if (isDragging) {
				const { peelMix, transfer, scan, manual } = computeChoreography(storyProgress);
				projectCalloutAnchors(peelMix, transfer, scan);
				updateTelemetryHud(performance.now(), scan, manual);
				render();
			}
		});

		window.addEventListener(
			"pointermove",
			(event) => {
				if (
					event.pointerType !== "mouse" ||
					!playing ||
					!visible ||
					!matchMedia("(hover: hover) and (pointer: fine)").matches
				)
					return;
				const nx = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
				const ny = -(event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
				targetParallaxX = THREE.MathUtils.clamp(nx, -1, 1);
				targetParallaxY = THREE.MathUtils.clamp(ny, -1, 1);
				if (!isDragging) robotRig.attention(targetParallaxX, targetParallaxY);
			},
			{ passive: true, signal },
		);

		const raycaster = new THREE.Raycaster();
		const pointer = new THREE.Vector2();
		const pick = (x: number, y: number): PickAction | undefined => {
			if (!canRender()) return;
			const bounds = canvas.getBoundingClientRect();
			pointer.set(
				((x - bounds.left) / bounds.width) * 2 - 1,
				-((y - bounds.top) / bounds.height) * 2 + 1,
			);
			scene.updateMatrixWorld(true);
			camera.updateMatrixWorld();
			raycaster.setFromCamera(pointer, camera);
			const roots: THREE.Object3D[] = assembly.visible ? [assembly, robot] : [robot];
			const nearest = raycaster.intersectObjects(roots, true).find((hit) => {
				let object: THREE.Object3D | null = hit.object;
				while (object) {
					if (!object.visible || object.userData.ignorePicking) return false;
					object = object.parent;
				}
				return true;
			});
			let object: THREE.Object3D | null = nearest?.object || null;
			while (object) {
				const action = pickTargets.get(object);
				if (action) return action;
				object = object.parent;
			}
		};

		let press: { id: number; x: number; y: number; time: number; moved: boolean } | undefined;
		canvas.addEventListener(
			"pointerdown",
			(event) => {
				if (!event.isPrimary || event.button !== 0 || press) {
					press = undefined;
					return;
				}
				robotRig.clearAttention();
				press = {
					id: event.pointerId,
					x: event.clientX,
					y: event.clientY,
					time: performance.now(),
					moved: false,
				};
			},
			{ signal },
		);
		canvas.addEventListener(
			"pointermove",
			(event) => {
				if (press && press.id === event.pointerId) {
					if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 6) press.moved = true;
					return;
				}
				if (event.pointerType === "mouse") {
					canvas.style.cursor = pick(event.clientX, event.clientY) ? "pointer" : "grab";
				}
			},
			{ signal },
		);
		canvas.addEventListener(
			"pointerup",
			(event) => {
				const start = press;
				press = undefined;
				if (
					!start ||
					start.id !== event.pointerId ||
					start.moved ||
					performance.now() - start.time > 650 ||
					Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6
				)
					return;
				const action = pick(event.clientX, event.clientY);
				if (!action) return;
				host.dataset.lastPicked = action.kind === "technology" ? action.id : action.kind;
				switch (action.kind) {
					case "screen":
						openWorkstationScreen(
							host,
							document.querySelector<HTMLElement>("[data-open-screen]") || undefined,
						);
						break;
					case "robot":
						greetWorkstation(host);
						break;
					case "technology":
						selectWorkstation(host, { mode: "technology", id: action.id });
						break;
				}
			},
			{ signal },
		);
		canvas.addEventListener(
			"pointercancel",
			() => {
				press = undefined;
			},
			{ signal },
		);
		canvas.addEventListener(
			"pointerleave",
			() => {
				if (press) press.moved = true;
				canvas.style.cursor = "grab";
			},
			{ signal },
		);
		document.addEventListener(
			"mouseleave",
			() => {
				targetParallaxX = 0;
				targetParallaxY = 0;
				robotRig.clearAttention();
			},
			{ signal },
		);

		for (let index = 0; index < options.techStack.length; index++) {
			const image = new Image();
			image.decoding = "async";
			pendingImages.push(image);
			image.onload = () => {
				if (disposed) return;
				badgeTextures[index].image = image;
				drawBadge(index);
				if (!selectedProject && selectedTech?.id === options.techStack[index].id) {
					robotRig.setTechnology(selectedTech, image);
					evaluateScene(0, elapsed, playing);
				}
				render();
			};
			image.onerror = () => {
				image.onload = null;
				image.onerror = null;
			};
			image.src = options.techStack[index].logo;
		}

		const stop = () => {
			if (frame) cancelAnimationFrame(frame);
			frame = 0;
			previous = 0;
		};
		const animate = (now: number) => {
			frame = 0;
			if (!canRender() || !playing) return;
			const delta = previous ? Math.min((now - previous) / 1000, 0.05) : 0;
			previous = now;
			elapsed += delta;
			acknowledgement = Math.max(0, acknowledgement - delta / 0.8);

			fpsFrames++;
			if (now - fpsLastMark >= 500) {
				const measuredFps = Math.round((fpsFrames * 1000) / (now - fpsLastMark));
				if (fpsHudEl) fpsHudEl.textContent = `${measuredFps} FPS`;
				fpsFrames = 0;
				fpsLastMark = now;
			}

			evaluateScene(delta, elapsed, true);
			if (assembly.visible && elapsed - lastScreen > 0.25) {
				drawScreen(elapsed);
				lastScreen = elapsed;
			}
			render();
			frame = requestAnimationFrame(animate);
		};
		const start = () => {
			if (!frame && playing && canRender()) {
				previous = 0;
				fpsFrames = 0;
				fpsLastMark = performance.now();
				frame = requestAnimationFrame(animate);
			}
		};
		const updatePauseButton = () => {
			pauseButton.setAttribute("aria-pressed", String(!playing));
			pauseButton.setAttribute("aria-label", playing ? "暂停 3D 动画" : "播放 3D 动画");
			pauseButton.innerHTML = playing
				? '<span aria-hidden="true">Ⅱ</span><em>暂停动画</em>'
				: '<span aria-hidden="true">▷</span><em>播放动画</em>';
			host.dataset.scenePlaying = String(playing);
			if (fpsHudEl && !playing) fpsHudEl.textContent = "PAUSED";
		};
		const resize = () => {
			if (disposed || lost) return;
			const { width, height } = host.getBoundingClientRect();
			if (!width || !height) return;
			renderer.setPixelRatio(Math.min(devicePixelRatio || 1, width < 600 ? 1.5 : 1.75));
			renderer.setSize(width, height, false);
			camera.aspect = width / height;
			camera.fov = camera.aspect < 0.85 ? 40 : 35;
			camera.updateProjectionMatrix();
			evaluateScene(0, elapsed, playing);
			render();
		};
		const updateTheme = () => {
			const light = document.documentElement.dataset.theme === "light";
			hemisphere.intensity = light ? 3.1 : 2.7;
			renderer.toneMappingExposure = light ? 1.15 : 1.28;
			deskWireMat.color.set(light ? 0x0d8864 : 0x7ef7cc);
			workstationTwinMat.color.set(light ? 0xb4e3d4 : 0x13383c);
			workstationTwinMat.emissive.set(light ? 0x0e7756 : 0x1e665c);
			workstationXrayMat.color.set(light ? 0x14936a : 0x1a535a);
			drawCircuitBoard(light);
			const accent = selectedProject?.color || selectedTech?.color || "#8bf6c9";
			hologramStage.setTheme(light, accent);
			robotRig.setTheme(light, "#8bf6c9");
			evaluateScene(0, elapsed, playing);
			render();
		};

		pauseButton.addEventListener(
			"click",
			() => {
				playing = !playing;
				robotRig.setMotion(playing);
				updatePauseButton();
				if (playing) start();
				else stop();
			},
			{ signal },
		);
		resetButton.addEventListener(
			"click",
			() => {
				userAzimuth = 0;
				userPolar = 0;
				parallaxX = 0;
				parallaxY = 0;
				evaluateScene(0, elapsed, playing);
				render();
			},
			{ signal },
		);
		const reducedChange = () => {
			playing = !reducedMotion.matches;
			robotRig.setMotion(playing);
			evaluateScene(0, elapsed, playing);
			updatePauseButton();
			stop();
			render();
			start();
		};
		reducedMotion.addEventListener("change", reducedChange);
		document.addEventListener(
			"visibilitychange",
			() => {
				if (document.hidden) stop();
				else {
					render();
					start();
				}
			},
			{ signal },
		);
		const intersection = new IntersectionObserver((entries) => {
			visible = entries[0].isIntersecting;
			if (visible) {
				render();
				start();
			} else stop();
		});
		intersection.observe(host);
		const resizeObserver = new ResizeObserver(resize);
		resizeObserver.observe(host);
		const themeObserver = new MutationObserver(updateTheme);
		themeObserver.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ["data-theme"],
		});

		const showFallback = () => {
			lost = true;
			stop();
			host.dataset.sceneState = "fallback";
			pauseButton.disabled = true;
			resetButton.disabled = true;
			if (status) status.textContent = "3D 暂不可用，显示静态作品预览";
		};
		canvas.addEventListener(
			"webglcontextlost",
			(event) => {
				event.preventDefault();
				showFallback();
			},
			{ signal },
		);
		canvas.addEventListener(
			"webglcontextrestored",
			() => {
				if (!disposed) {
					lost = false;
					host.dataset.sceneState = "ready";
					pauseButton.disabled = false;
					resetButton.disabled = false;
					if (status) status.textContent = "拖动旋转 · 滚动或滑块触发剖切";
					resize();
					applySelection();
					robotRig.syncCommand(playing);
					render();
					start();
				}
			},
			{ signal },
		);

		const dispose = () => {
			if (disposed) return;
			disposed = true;
			stop();
			eventController.abort();
			intersection.disconnect();
			resizeObserver.disconnect();
			themeObserver.disconnect();
			reducedMotion.removeEventListener("change", reducedChange);
			controls.dispose();
			for (const image of pendingImages) {
				image.onload = null;
				image.onerror = null;
			}
			for (const geometry of geometries) geometry.dispose();
			for (const surface of materials) surface.dispose();
			for (const texture of textures) texture.dispose();
			keyLight.shadow.map?.dispose();
			renderer.dispose();
			scene.clear();
		};
		window.addEventListener(
			"pagehide",
			(event) => {
				pageSuspended = true;
				stop();
				if (!event.persisted) dispose();
			},
			{ signal },
		);
		window.addEventListener(
			"pageshow",
			() => {
				pageSuspended = false;
				render();
				start();
			},
			{ signal },
		);

		orbitNode.position.set(2.58, 0, 0);
		smallNode.position.set(-2.58, 0, 0);
		applyTwinMode((host.dataset.twinMode as TwinViewMode) || "solid");
		resize();
		updateTheme();
		applySelection();
		robotRig.syncCommand(playing);
		evaluateScene(0, elapsed, playing);
		updatePauseButton();
		render();
		host.dataset.sceneState = "ready";
		pauseButton.disabled = false;
		resetButton.disabled = false;
		if (status) status.textContent = "拖动旋转 · 敲键盘可同步 3D 机械键盘";
		start();
		return dispose;
	} catch (error) {
		controls.dispose();
		for (const image of pendingImages) {
			image.onload = null;
			image.onerror = null;
		}
		for (const geometry of geometries) geometry.dispose();
		for (const surface of materials) surface.dispose();
		for (const texture of textures) texture.dispose();
		renderer.dispose();
		scene.clear();
		throw error;
	}
}
