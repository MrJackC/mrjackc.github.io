import * as THREE from "three";

export interface StageResources {
	geometries: Set<THREE.BufferGeometry>;
	materials: Set<THREE.Material>;
	textures: Set<THREE.Texture>;
}

const GRID_VERTEX = /* glsl */ `
varying vec3 vWorldPos;
void main() {
	vec4 wp = modelMatrix * vec4(position, 1.0);
	vWorldPos = wp.xyz;
	gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const GRID_FRAGMENT = /* glsl */ `
uniform vec3 uGridColor;
uniform vec3 uDotColor;
uniform float uOpacity;
uniform float uTime;
varying vec3 vWorldPos;

void main() {
	float dist = length(vWorldPos.xz);
	float radialFade = 1.0 - smoothstep(2.4, 12.2, dist);
	if (radialFade <= 0.001 || uOpacity <= 0.001) discard;

	vec2 coord = vWorldPos.xz / 1.15;
	vec2 grid = abs(fract(coord - 0.5) - 0.5) / max(fwidth(coord), vec2(0.0005));
	float line = 1.0 - min(min(grid.x, grid.y), 1.0);

	vec2 cell = fract(coord + 0.5) - 0.5;
	float dotDist = length(cell);
	float dotMask = 1.0 - smoothstep(0.032, 0.072, dotDist);

	float pulse = 0.72 + 0.28 * sin(dist * 0.9 - uTime * 1.4);
	float ringEcho = exp(-pow((dist - (1.45 + mod(uTime * 0.85, 6.2))) * 2.1, 2.0)) * 0.35;

	vec3 col = mix(uGridColor, uDotColor, clamp(dotMask + ringEcho, 0.0, 1.0));
	float alpha = (line * 0.24 + dotMask * 0.65 + ringEcho * 0.45) * radialFade * uOpacity * pulse;
	gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.9));
}
`;

const BEAM_VERTEX = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalDir;
varying vec3 vViewDir;
void main() {
	vUv = uv;
	vec4 wp = modelMatrix * vec4(position, 1.0);
	vNormalDir = normalize(mat3(modelMatrix) * normal);
	vViewDir = normalize(cameraPosition - wp.xyz);
	gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const BEAM_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uTime;
varying vec2 vUv;
varying vec3 vNormalDir;
varying vec3 vViewDir;

void main() {
	if (uOpacity <= 0.001) discard;
	float vertical = pow(1.0 - vUv.y, 1.45) * smoothstep(0.0, 0.08, vUv.y);
	float ndv = abs(dot(normalize(vNormalDir), normalize(vViewDir)));
	float edgeSoft = pow(ndv, 0.65);
	float streaks = 0.82 + 0.18 * sin(vUv.x * 37.699 + uTime * 0.9) * sin(vUv.y * 12.0 - uTime * 2.2);
	float alpha = vertical * (0.28 + 0.72 * edgeSoft) * streaks * uOpacity;
	gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 0.62));
}
`;

/** Builds the centered hologram pedestal, perspective dot-grid floor, digital counter and beam. */
export function createHologramStage(
	resources: StageResources,
	isCompact: boolean,
) {
	const group = new THREE.Group();
	group.visible = false;

	const ownGeo = <T extends THREE.BufferGeometry>(geometry: T): T => {
		resources.geometries.add(geometry);
		return geometry;
	};
	const ownMat = <T extends THREE.Material>(material: T): T => {
		resources.materials.add(material);
		return material;
	};

	// 1. Perspective dot-and-grid floor shader
	const gridUniforms = {
		uGridColor: { value: new THREE.Color(0x2ea78c) },
		uDotColor: { value: new THREE.Color(0x8bf6c9) },
		uOpacity: { value: 0 },
		uTime: { value: 0 },
	};
	const gridMaterial = ownMat(
		new THREE.ShaderMaterial({
			vertexShader: GRID_VERTEX,
			fragmentShader: GRID_FRAGMENT,
			uniforms: gridUniforms,
			transparent: true,
			depthWrite: false,
		}),
	);
	const gridFloor = new THREE.Mesh(ownGeo(new THREE.PlaneGeometry(26, 26)), gridMaterial);
	gridFloor.rotation.x = -Math.PI / 2;
	gridFloor.position.y = -0.02;
	gridFloor.userData.ignorePicking = true;
	group.add(gridFloor);

	// 2. Sculpted multi-tiered circular pedestal
	const pedestal = new THREE.Group();
	pedestal.userData.ignorePicking = true;
	group.add(pedestal);

	const baseMetal = ownMat(
		new THREE.MeshStandardMaterial({
			color: 0x162429,
			roughness: 0.32,
			metalness: 0.68,
			transparent: true,
			opacity: 0,
		}),
	);
	const trimMetal = ownMat(
		new THREE.MeshStandardMaterial({
			color: 0x263f46,
			roughness: 0.25,
			metalness: 0.72,
			transparent: true,
			opacity: 0,
		}),
	);
	const neonRim = ownMat(
		new THREE.MeshBasicMaterial({
			color: 0x7ef7cc,
			transparent: true,
			opacity: 0,
			toneMapped: false,
		}),
	);
	const softRim = ownMat(
		new THREE.MeshBasicMaterial({
			color: 0xa79cf5,
			transparent: true,
			opacity: 0,
			toneMapped: false,
		}),
	);

	const lowerPlinth = new THREE.Mesh(
		ownGeo(new THREE.CylinderGeometry(1.16, 1.28, 0.16, 56)),
		baseMetal,
	);
	lowerPlinth.position.y = 0.08;
	lowerPlinth.receiveShadow = true;
	pedestal.add(lowerPlinth);

	const upperPlinth = new THREE.Mesh(
		ownGeo(new THREE.CylinderGeometry(1.06, 1.14, 0.11, 56)),
		trimMetal,
	);
	upperPlinth.position.y = 0.215;
	upperPlinth.receiveShadow = true;
	pedestal.add(upperPlinth);

	const topRing = new THREE.Mesh(
		ownGeo(new THREE.TorusGeometry(1.02, 0.026, 12, 72)),
		neonRim,
	);
	topRing.rotation.x = Math.PI / 2;
	topRing.position.y = 0.275;
	pedestal.add(topRing);

	const midRing = new THREE.Mesh(
		ownGeo(new THREE.TorusGeometry(1.15, 0.011, 8, 72)),
		softRim,
	);
	midRing.rotation.x = Math.PI / 2;
	midRing.position.y = 0.155;
	pedestal.add(midRing);

	const outerHaloRing = new THREE.Mesh(
		ownGeo(new THREE.TorusGeometry(1.52, 0.008, 6, 80, Math.PI * 1.4)),
		neonRim,
	);
	outerHaloRing.rotation.x = Math.PI / 2;
	outerHaloRing.position.y = 0.015;
	pedestal.add(outerHaloRing);

	// Luminous top projection lens disc
	const lensCanvas = document.createElement("canvas");
	lensCanvas.width = 256;
	lensCanvas.height = 256;
	const lensCtx = lensCanvas.getContext("2d");
	const lensTexture = new THREE.CanvasTexture(lensCanvas);
	lensTexture.colorSpace = THREE.SRGBColorSpace;
	resources.textures.add(lensTexture);
	const drawLens = (accent: string, lightTheme: boolean) => {
		if (!lensCtx) return;
		lensCtx.clearRect(0, 0, 256, 256);
		const grad = lensCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
		grad.addColorStop(0, lightTheme ? "#12b58488" : `${accent}bb`);
		grad.addColorStop(0.55, lightTheme ? "#12b58435" : `${accent}44`);
		grad.addColorStop(0.92, lightTheme ? "#0c6e5225" : `${accent}26`);
		grad.addColorStop(1, "rgba(0,0,0,0)");
		lensCtx.fillStyle = grad;
		lensCtx.fillRect(0, 0, 256, 256);
		lensCtx.strokeStyle = lightTheme ? "#0e8e6777" : `${accent}99`;
		lensCtx.lineWidth = 2;
		for (const r of [42, 76, 106]) {
			lensCtx.beginPath();
			lensCtx.arc(128, 128, r, 0, Math.PI * 2);
			lensCtx.stroke();
		}
		lensTexture.needsUpdate = true;
	};
	drawLens("#8bf6c9", false);
	const lensMaterial = ownMat(
		new THREE.MeshBasicMaterial({
			map: lensTexture,
			transparent: true,
			opacity: 0,
			depthWrite: false,
			toneMapped: false,
		}),
	);
	const lensDisc = new THREE.Mesh(ownGeo(new THREE.CircleGeometry(1.01, 48)), lensMaterial);
	lensDisc.rotation.x = -Math.PI / 2;
	lensDisc.position.y = 0.273;
	pedestal.add(lensDisc);

	// 3. Front 3-digit LED scan counter (000 -> 100)
	const counterCanvas = document.createElement("canvas");
	counterCanvas.width = 256;
	counterCanvas.height = 128;
	const counterCtx = counterCanvas.getContext("2d");
	const counterTexture = new THREE.CanvasTexture(counterCanvas);
	counterTexture.colorSpace = THREE.SRGBColorSpace;
	resources.textures.add(counterTexture);

	let lastCounter = -1;
	let currentAccent = "#8bf6c9";
	let isLight = false;

	const drawCounter = (value: number) => {
		if (!counterCtx) return;
		const clamped = Math.max(0, Math.min(100, Math.round(value)));
		lastCounter = clamped;
		const text = String(clamped).padStart(3, "0");
		counterCtx.clearRect(0, 0, 256, 128);

		counterCtx.fillStyle = isLight ? "#102825ee" : "#071419ee";
		counterCtx.beginPath();
		counterCtx.roundRect(12, 14, 232, 100, 14);
		counterCtx.fill();

		counterCtx.strokeStyle = isLight ? "#19a97c88" : `${currentAccent}88`;
		counterCtx.lineWidth = 3;
		counterCtx.stroke();

		// Subtle horizontal CRT lines on counter screen
		counterCtx.fillStyle = "rgba(255,255,255,0.04)";
		for (let y = 20; y < 110; y += 6) counterCtx.fillRect(18, y, 220, 2);

		counterCtx.font = "700 68px 'JetBrains Mono Variable', Consolas, monospace";
		counterCtx.textAlign = "center";
		counterCtx.textBaseline = "middle";
		counterCtx.shadowColor = isLight ? "#36d8a6" : currentAccent;
		counterCtx.shadowBlur = 14;
		counterCtx.fillStyle = isLight ? "#9fffe0" : "#d8fff0";
		counterCtx.fillText(text, 128, 67);
		counterCtx.shadowBlur = 0;
		counterTexture.needsUpdate = true;
	};
	drawCounter(0);

	const counterMaterial = ownMat(
		new THREE.MeshBasicMaterial({
			map: counterTexture,
			transparent: true,
			opacity: 0,
			toneMapped: false,
		}),
	);
	const counterPlate = new THREE.Mesh(ownGeo(new THREE.PlaneGeometry(0.54, 0.27)), counterMaterial);
	counterPlate.position.set(0, 0.135, 1.245);
	counterPlate.rotation.x = -0.22;
	pedestal.add(counterPlate);

	// 4. Volumetric light beam cone
	const beamUniforms = {
		uColor: { value: new THREE.Color(0x6df5c8) },
		uOpacity: { value: 0 },
		uTime: { value: 0 },
	};
	const beamMaterial = ownMat(
		new THREE.ShaderMaterial({
			vertexShader: BEAM_VERTEX,
			fragmentShader: BEAM_FRAGMENT,
			uniforms: beamUniforms,
			transparent: true,
			depthWrite: false,
			side: THREE.DoubleSide,
		}),
	);
	const beamMesh = new THREE.Mesh(
		ownGeo(new THREE.CylinderGeometry(1.36, 0.99, 2.95, 48, 1, true)),
		beamMaterial,
	);
	beamMesh.position.y = 1.74;
	beamMesh.userData.ignorePicking = true;
	pedestal.add(beamMesh);

	// 5. Rising holographic light particles inside the beam
	const moteCount = isCompact ? 24 : 44;
	const motePositions = new Float32Array(moteCount * 3);
	const moteSeeds = new Float32Array(moteCount * 3);
	for (let i = 0; i < moteCount; i++) {
		moteSeeds[i * 3] = (i / moteCount) * Math.PI * 2 + (i % 5) * 0.41;
		moteSeeds[i * 3 + 1] = 0.25 + ((i * 0.37) % 0.85);
		moteSeeds[i * 3 + 2] = (i * 0.29) % 1;
	}
	const moteGeometry = ownGeo(new THREE.BufferGeometry());
	moteGeometry.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
	const moteMaterial = ownMat(
		new THREE.PointsMaterial({
			color: 0xa4ffe2,
			size: isCompact ? 0.042 : 0.052,
			transparent: true,
			opacity: 0,
			depthWrite: false,
			toneMapped: false,
		}),
	);
	const motes = new THREE.Points(moteGeometry, moteMaterial);
	motes.frustumCulled = false;
	motes.userData.ignorePicking = true;
	pedestal.add(motes);

	const mintCore = new THREE.Color(0x6cf5cb);
	const blendedAccent = new THREE.Color(0x6cf5cb);

	const setTheme = (light: boolean, accentHex?: string) => {
		isLight = light;
		if (accentHex) {
			blendedAccent.set(accentHex).lerp(mintCore, 0.52);
			currentAccent = `#${blendedAccent.getHexString()}`;
		}
		if (light) {
			gridUniforms.uGridColor.value.set(0x168863);
			gridUniforms.uDotColor.value.set(0x0c6b4d);
			baseMetal.color.set(0xd7e7e2);
			trimMetal.color.set(0xb8d4cb);
			neonRim.color.set(0x109d72);
			softRim.color.set(0x7c68c9);
			beamUniforms.uColor.value.set(0x14a87a);
			moteMaterial.color.set(0x0f9169);
		} else {
			gridUniforms.uGridColor.value.set(0x28a496);
			gridUniforms.uDotColor.value.set(currentAccent);
			baseMetal.color.set(0x162429);
			trimMetal.color.set(0x263f46);
			neonRim.color.set(currentAccent);
			softRim.color.set(0xa79cf5);
			beamUniforms.uColor.value.set(currentAccent);
			moteMaterial.color.set(0xb6ffe7);
		}
		drawLens(currentAccent, light);
		drawCounter(lastCounter < 0 ? 0 : lastCounter);
	};

	const update = (stageMix: number, scanProgress: number, time: number, moving: boolean) => {
		const visible = stageMix > 0.01;
		group.visible = visible;
		if (!visible) return;

		const easeStage = THREE.MathUtils.smoothstep(stageMix, 0, 1);
		pedestal.position.y = (1 - easeStage) * -0.55;
		const scale = 0.86 + easeStage * 0.14;
		pedestal.scale.setScalar(scale);

		baseMetal.opacity = easeStage;
		trimMetal.opacity = easeStage;
		neonRim.opacity = easeStage * (0.72 + scanProgress * 0.28);
		softRim.opacity = easeStage * 0.55;
		lensMaterial.opacity = easeStage * (0.55 + scanProgress * 0.42);
		counterMaterial.opacity = easeStage;

		gridUniforms.uOpacity.value = easeStage * (isLight ? 0.55 : 0.78);
		beamUniforms.uOpacity.value = easeStage * (0.12 + scanProgress * 0.34);
		moteMaterial.opacity = easeStage * (0.25 + scanProgress * 0.62);

		if (moving) {
			gridUniforms.uTime.value = time;
			beamUniforms.uTime.value = time;
			outerHaloRing.rotation.z = time * 0.22;
		}

		const nextCounter = Math.round(scanProgress * 100);
		if (nextCounter !== lastCounter) drawCounter(nextCounter);

		for (let i = 0; i < moteCount; i++) {
			const angle = moteSeeds[i * 3] + time * 0.24;
			const radius = moteSeeds[i * 3 + 1] * 0.92;
			const travel = (moteSeeds[i * 3 + 2] + time * 0.14) % 1;
			motePositions[i * 3] = Math.cos(angle) * radius;
			motePositions[i * 3 + 1] = 0.32 + travel * 2.55;
			motePositions[i * 3 + 2] = Math.sin(angle) * radius;
		}
		moteGeometry.attributes.position.needsUpdate = true;
	};

	return {
		group,
		setTheme,
		update,
	};
}
