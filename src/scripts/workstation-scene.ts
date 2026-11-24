import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { TechStackItem } from "../data/personal";
import type { Project } from "../data/projects";
import { createHologramStage } from "./hologram-stage";
import { createRobotRig } from "./robot-rig";
import { selectWorkstation, WORKSTATION_SELECTION_EVENT } from "./tech-selection";
import {
	greetWorkstation,
	openWorkstationScreen,
	ROBOT_COMMAND_EVENT,
} from "./workstation-actions";

interface WorkstationOptions {
	name: string;
	initials: string;
	count: number;
	techStack: TechStackItem[];
	projects: Project[];
}

/** Geometry, textures and shaders are local; optional same-origin logos enhance the text fallback. */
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

	const mesh = (
		geometry: THREE.BufferGeometry,
		surface: THREE.Material,
		parent: THREE.Object3D,
	) => {
		geometries.add(geometry);
		const result = new THREE.Mesh(geometry, surface);
		result.castShadow = true;
		result.receiveShadow = true;
		parent.add(result);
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
	) => {
		const result = mesh(new RoundedBoxGeometry(width, height, depth, 3, radius), surface, parent);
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

		box(5.3, 0.28, 3.5, 0.22, graphite, assembly, [0, -0.19, 0]);
		box(5.17, 0.055, 3.38, 0.2, mint, assembly, [0, -0.025, 0]);
		box(5.05, 0.1, 3.28, 0.18, darkRubber, assembly, [0, 0.04, 0]);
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

		// Sculpted monitor
		const monitor = new THREE.Group();
		monitor.position.set(-0.65, 0, -0.55);
		assembly.add(monitor);
		box(1.2, 0.1, 0.83, 0.09, shell, monitor, [0, 0.15, 0.12]);
		box(0.39, 0.62, 0.24, 0.07, shell, monitor, [0, 0.48, -0.13]);
		box(0.48, 0.15, 0.27, 0.06, mint, monitor, [0, 0.68, -0.1]);
		const display = new THREE.Group();
		display.position.set(0, 1.69, 0);
		display.rotation.x = -0.075;
		monitor.add(display);
		box(2.94, 2.03, 0.49, 0.16, shell, display, [0, 0, 0]);
		box(2.71, 1.73, 0.055, 0.13, graphite, display, [0, 0.07, 0.263]);
		box(2.58, 1.58, 0.027, 0.1, darkRubber, display, [0, 0.09, 0.303]);
		const screen = textureCanvas(1024, 640);
		const screenMaterial = new THREE.MeshBasicMaterial({ map: screen.texture, toneMapped: false });
		materials.add(screenMaterial);
		const screenMesh = mesh(new THREE.PlaneGeometry(2.47, 1.47), screenMaterial, display);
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
			ctx.fillText(`${options.name.toLowerCase()}@personal-space`, 155, 60);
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
			ctx.fillStyle = "#93b2a7";
			ctx.font = "18px monospace";
			ctx.fillText(`CREATE SOMETHING THAT MATTERS. / ${options.count} NOTES`, 62, 600, 820);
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

		// Keyboard & mouse
		const keyboard = new THREE.Group();
		keyboard.position.set(-0.6, 0.17, 1);
		keyboard.rotation.y = 0.035;
		assembly.add(keyboard);
		box(2.58, 0.15, 0.91, 0.09, shell, keyboard, [0, 0, 0]);
		box(2.43, 0.035, 0.8, 0.055, graphite, keyboard, [0, 0.092, 0]);
		const keyGeometry = new RoundedBoxGeometry(0.165, 0.095, 0.15, 2, 0.026);
		geometries.add(keyGeometry);
		for (let row = 0; row < 3; row++)
			for (let column = 0; column < 12; column++) {
				const surface = row === 0 && column === 0 ? lavender : column > 9 ? mint : cream;
				const key = mesh(keyGeometry, surface, keyboard);
				key.position.set(-1.08 + column * 0.195, 0.15, -0.27 + row * 0.2);
			}
		for (const x of [-1.08, -0.88, -0.68, 0.68, 0.88, 1.08])
			box(0.165, 0.095, 0.14, 0.025, keyDark, keyboard, [x, 0.15, 0.33]);
		box(1.04, 0.095, 0.14, 0.025, mint, keyboard, [0, 0.15, 0.33]);
		const mouse = box(0.4, 0.2, 0.64, 0.15, lavender, assembly, [1.16, 0.22, 1.1]);
		mouse.rotation.y = -0.15;
		box(0.03, 0.02, 0.13, 0.01, darkRubber, assembly, [1.16, 0.33, 0.98]);

		// Desk levitation pad (robot perches here in Act 1)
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
			const face = mesh(new THREE.PlaneGeometry(0.61, 0.46), badgeMaterial, badge);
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
		const shadow = mesh(new THREE.PlaneGeometry(8.6, 6.5), shadowMaterial, assembly);
		shadow.rotation.x = -Math.PI / 2;
		shadow.position.y = -0.75;
		shadow.castShadow = false;
		const shadowReceiverMaterial = new THREE.ShadowMaterial({ opacity: 0.17 });
		materials.add(shadowReceiverMaterial);
		const shadowReceiver = mesh(new THREE.PlaneGeometry(18, 18), shadowReceiverMaterial, scene);
		shadowReceiver.rotation.x = -Math.PI / 2;
		shadowReceiver.position.y = -0.72;
		shadowReceiver.castShadow = false;

		// === Hero Robot & Act 2/3 Circular Hologram Pedestal Stage ===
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

		// Scroll narrative + parallax + user drag camera state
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

		const computeChoreography = (p: number) => {
			const peelMix = THREE.MathUtils.smoothstep(p, 0.04, 0.28);
			const transfer = THREE.MathUtils.smoothstep(p, 0.09, 0.34);
			const scan = THREE.MathUtils.smoothstep(p, 0.3, 0.86);
			return { peelMix, transfer, scan };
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

			const anchors = robotRig.getAnchorWorldPositions();
			const writeAnchor = (name: string, worldPos: THREE.Vector3) => {
				projVec.copy(worldPos).project(camera);
				const xPct = THREE.MathUtils.clamp((projVec.x * 0.5 + 0.5) * 100, 14, 86);
				const yPct = THREE.MathUtils.clamp((-projVec.y * 0.5 + 0.5) * 100, 16, 82);
				storyRoot.style.setProperty(`--anchor-${name}-x`, `${xPct.toFixed(2)}%`);
				storyRoot.style.setProperty(`--anchor-${name}-y`, `${yPct.toFixed(2)}%`);
			};
			camera.updateMatrixWorld();
			writeAnchor("head", anchors.head);
			writeAnchor("torso", anchors.torso);
			writeAnchor("arm", anchors.arm);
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

			const { peelMix, transfer, scan } = computeChoreography(storyProgress);

			// Smoothly clear manual orbit offset while traversing between Act 1 and Act 2
			if (Math.abs(transfer - lastTransfer) > 0.0005 && !isDragging) {
				const settle = Math.min(1, delta * 4.5);
				userAzimuth = THREE.MathUtils.lerp(userAzimuth, 0, settle);
				userPolar = THREE.MathUtils.lerp(userPolar, 0, settle);
			}
			lastTransfer = transfer;

			// Damped pointer parallax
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

			// Act 1 Workstation idle + peel-away motion
			const idleY = Math.sin(time * 1.2) * (calm ? 0.04 : 0.09);
			const idleRotY = -0.13 + Math.sin(time * 0.43) * (calm ? 0.04 : 0.1);
			assembly.visible = peelMix < 0.99;
			assembly.position.set(
				-peelMix * 0.6,
				idleY + peelMix * 2.9,
				-peelMix * 4.6,
			);
			assembly.rotation.y = idleRotY - peelMix * 0.35;
			assembly.scale.setScalar(1 - peelMix * 0.42);
			shadowMaterial.opacity =
				(document.documentElement.dataset.theme === "light" ? 0.55 : 0.8) * (1 - peelMix);

			// Robot glides from workstation pad -> center pedestal with a graceful arc
			assembly.updateWorldMatrix(true, false);
			deskRobotWorld.copy(deskPadPos).applyMatrix4(assembly.matrixWorld);
			const hopArc = Math.sin(transfer * Math.PI) * 0.52;
			robot.position.lerpVectors(deskRobotWorld, pedestalRobotPos, transfer);
			robot.position.y += hopArc;
			robot.scale.setScalar(THREE.MathUtils.lerp(0.62, 1.02, transfer));
			robot.rotation.y = THREE.MathUtils.lerp(idleRotY - 0.14, 0, transfer);

			// Update hologram pedestal stage + dual-pass scan shader on robot
			hologramStage.update(transfer, scan, time, isPlaying);
			robotRig.update(delta, time, isPlaying, calm, scan, transfer);

			// Ambient lighting warms/brightens subtly during hologram scan
			fillLight.intensity = 1.6 + scan * 1.3;
			rimLight.intensity = 4.2 + transfer * 1.1;

			// Act 1 accessories idle animation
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

		// Drag tracking so manual OrbitControls drag coexists cleanly with scroll choreography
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
				const { peelMix, transfer, scan } = computeChoreography(storyProgress);
				projectCalloutAnchors(peelMix, transfer, scan);
				render();
			}
		});

		// Global pointer parallax (subtle camera orbit + robot eye attention across viewport)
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

		// Raycasting over workstation + hero robot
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
			evaluateScene(delta, elapsed, true);
			if (assembly.visible && elapsed - lastScreen > 0.2) {
				drawScreen(elapsed);
				lastScreen = elapsed;
			}
			render();
			frame = requestAnimationFrame(animate);
		};
		const start = () => {
			if (!frame && playing && canRender()) {
				previous = 0;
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
					if (status) status.textContent = "拖动旋转 · 滚动触发全息扫描";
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
		if (status) status.textContent = "拖动旋转 · 滚动触发全息扫描";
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
