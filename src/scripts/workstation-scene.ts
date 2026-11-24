import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { TechStackItem } from "../data/personal";
import type { Project } from "../data/projects";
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

/** Geometry and textures are local; optional same-origin logos enhance the text fallback. */
export function createWorkstation(host: HTMLElement, options: WorkstationOptions): () => void {
	const canvas = host.querySelector<HTMLCanvasElement>(".workstation-canvas");
	const pauseButton = host.querySelector<HTMLButtonElement>("[data-scene-pause]");
	const resetButton = host.querySelector<HTMLButtonElement>("[data-scene-reset]");
	const status = host.querySelector<HTMLElement>("[data-scene-status]");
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
	renderer.toneMappingExposure = 1.3;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFShadowMap;

	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 80);
	const cameraHome = new THREE.Vector3(7.6, 5.7, 10.8);
	const cameraTarget = new THREE.Vector3(0, 0.85, 0);
	camera.position.copy(cameraHome);
	const controls = new OrbitControls(camera, canvas);
	controls.target.copy(cameraTarget);
	controls.enableZoom = false;
	controls.enablePan = false;
	controls.enableDamping = false;
	controls.rotateSpeed = 0.65;
	controls.minPolarAngle = Math.PI * 0.2;
	controls.maxPolarAngle = Math.PI * 0.49;
	controls.minAzimuthAngle = -Math.PI * 0.38;
	controls.maxAzimuthAngle = Math.PI * 0.48;
	controls.touches.ONE = THREE.TOUCH.ROTATE;
	controls.touches.TWO = THREE.TOUCH.PAN;
	canvas.style.touchAction = "pan-y";
	controls.update();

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
		const assembly = new THREE.Group();
		type PickAction = { kind: "screen" } | { kind: "robot" } | { kind: "technology"; id: string };
		const pickTargets = new Map<THREE.Object3D, PickAction>();
		assembly.rotation.y = -0.13;
		scene.add(assembly);

		// A machined floating island: separate soft edge, dark underbody and illuminated seam.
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
		// Small vent cuts and fasteners give the platform a crafted physical scale.
		for (let i = 0; i < 7; i++)
			box(0.035, 0.055, 0.025, 0.01, keyDark, assembly, [0.7 + i * 0.11, -0.2, 1.755]);
		for (const x of [-2.32, 2.32])
			for (const z of [-1.38, 1.38]) cylinder(0.045, 0.012, keyDark, assembly, [x, 0.1, z]);

		// Sculpted monitor with rear shell, deep bezel, glossy curved outline and readable screen.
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

		// Individually modeled keycaps, offset rows, a long spacebar and lilac escape key.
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

		const robotRig = createRobotRig(
			host,
			{ geometries, materials, textures },
			{ shell, lavender, graphite, darkRubber, mint, glow },
		);
		const robot = robotRig.object;
		pickTargets.set(robot, { kind: "robot" });
		assembly.add(robot);
		// A levitation pad anchors the robot to the same little workstation.
		cylinder(0.56, 0.07, graphite, assembly, [1.67, 0.14, -0.13]);
		const levitation = mesh(new THREE.TorusGeometry(0.43, 0.022, 8, 56), glow, assembly);
		levitation.rotation.x = Math.PI / 2;
		levitation.position.set(1.67, 0.2, -0.13);

		// Orbit arcs curve around the composition, never in front of the monitor's face.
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

		// Local soft-shadow texture under the island adds contact without a visible floor.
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
		const shadow = mesh(new THREE.PlaneGeometry(8.6, 6.5), shadowMaterial, scene);
		shadow.rotation.x = -Math.PI / 2;
		shadow.position.y = -0.75;
		shadow.castShadow = false;
		const shadowReceiverMaterial = new THREE.ShadowMaterial({ opacity: 0.17 });
		materials.add(shadowReceiverMaterial);
		const shadowReceiver = mesh(new THREE.PlaneGeometry(18, 18), shadowReceiverMaterial, scene);
		shadowReceiver.rotation.x = -Math.PI / 2;
		shadowReceiver.position.y = -0.72;
		shadowReceiver.castShadow = false;

		const hemisphere = new THREE.HemisphereLight(0xcfffee, 0x35435e, 2.7);
		scene.add(hemisphere);
		const keyLight = new THREE.DirectionalLight(0xeaffdf, 4.4);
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
		const rimLight = new THREE.DirectionalLight(0xb7a4ff, 4.5);
		rimLight.position.set(5, 3, -4);
		scene.add(rimLight);
		const fillLight = new THREE.DirectionalLight(0x80ffd4, 1.4);
		fillLight.position.set(-4, 1, -2);
		scene.add(fillLight);

		const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
		const eventController = new AbortController();
		const { signal } = eventController;
		let disposed = false;
		let lost = false;
		let visible = true;
		let pageSuspended = false;
		let playing = !reducedMotion.matches;
		let frame = 0;
		let previous = 0;
		let elapsed = 0;
		let lastScreen = -1;
		let frameCount = 0;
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
			glow.color.set(selectedProject?.color || selectedTech?.color || "#84f7c5");
			glow.emissive.set(selectedProject?.color || selectedTech?.color || "#4deca9");
			const techIndex = options.techStack.findIndex((tech) => tech.id === selectedTech?.id);
			robotRig.setTechnology(
				selectedProject ? undefined : selectedTech,
				badgeTextures[techIndex]?.image,
			);
			robotRig.update(0, elapsed, playing, reducedMotion.matches);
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
				robotRig.update(0, elapsed, playing, reducedMotion.matches);
				render();
			},
			{ signal },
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
			assembly.updateWorldMatrix(true, true);
			camera.updateMatrixWorld();
			raycaster.setFromCamera(pointer, camera);
			// Test all visible geometry first so opaque, non-interactive objects block picks.
			const nearest = raycaster.intersectObjects(assembly.children, true).find((hit) => {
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
					if (
						playing &&
						!reducedMotion.matches &&
						matchMedia("(hover: hover) and (pointer: fine)").matches
					) {
						const bounds = canvas.getBoundingClientRect();
						robotRig.attention(
							((event.clientX - bounds.left) / bounds.width - 0.5) * 2,
							-((event.clientY - bounds.top) / bounds.height - 0.5) * 2,
						);
					}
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
					robotRig.update(0, elapsed, playing, reducedMotion.matches);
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
			assembly.position.y = Math.sin(elapsed * 1.2) * 0.09;
			assembly.rotation.y = -0.13 + Math.sin(elapsed * 0.43) * 0.1;
			robotRig.update(delta, elapsed, playing, reducedMotion.matches);
			glow.emissiveIntensity = 1.6 + Math.sin(acknowledgement * Math.PI) * 0.65;
			orbitNode.position.set(Math.cos(elapsed * 0.63) * 2.58, Math.sin(elapsed * 0.63) * 2.58, 0);
			smallNode.position.set(
				Math.cos(elapsed * 0.63 + Math.PI) * 2.58,
				Math.sin(elapsed * 0.63 + Math.PI) * 2.58,
				0,
			);
			floatingCube.rotation.y = elapsed * 0.6;
			floatingCube.rotation.z = elapsed * 0.3;
			floatingCube.position.y = 2.3 + Math.sin(elapsed * 1.65 + 0.5) * 0.15;
			floatingDiamond.rotation.y = elapsed * 0.65;
			floatingDiamond.position.y = 2.05 + Math.sin(elapsed * 1.5) * 0.2;
			for (let index = 0; index < badges.length; index++) {
				const badge = badges[index];
				badge.position.y =
					badgePositions[index % badgePositions.length][1] +
					Math.sin(elapsed * 1.25 + index * 1.4) * 0.1;
				badge.rotation.z = Math.sin(elapsed * 0.55 + index) * 0.06;
			}
			if (elapsed - lastScreen > 0.2) {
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
				? '<span aria-hidden="true">Ⅱ</span> 暂停动画'
				: '<span aria-hidden="true">▷</span> 播放动画';
			host.dataset.scenePlaying = String(playing);
		};
		const resize = () => {
			if (disposed || lost) return;
			const { width, height } = host.getBoundingClientRect();
			if (!width || !height) return;
			renderer.setPixelRatio(Math.min(devicePixelRatio || 1, width < 600 ? 1.5 : 1.75));
			renderer.setSize(width, height, false);
			camera.aspect = width / height;
			camera.fov = camera.aspect < 0.85 ? 38 : 35;
			camera.updateProjectionMatrix();
			render();
		};
		const updateTheme = () => {
			const light = document.documentElement.dataset.theme === "light";
			hemisphere.intensity = light ? 3.1 : 2.7;
			renderer.toneMappingExposure = light ? 1.15 : 1.3;
			shadowMaterial.opacity = light ? 0.55 : 0.8;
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
				camera.position.copy(cameraHome);
				controls.target.copy(cameraTarget);
				controls.update();
				render();
			},
			{ signal },
		);
		controls.addEventListener("change", render);
		const reducedChange = () => {
			playing = !reducedMotion.matches;
			robotRig.setMotion(playing);
			robotRig.update(0, elapsed, playing, reducedMotion.matches);
			updatePauseButton();
			stop();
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
					if (status) status.textContent = "拖动旋转 · 探索我的数字工作台";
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
			controls.removeEventListener("change", render);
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
		robotRig.update(0, elapsed, playing, reducedMotion.matches);
		updatePauseButton();
		render();
		host.dataset.sceneState = "ready";
		pauseButton.disabled = false;
		resetButton.disabled = false;
		if (status) status.textContent = "拖动旋转 · 探索我的数字工作台";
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
