const disposers: (() => void)[] = [];

type WavePreset = "focus" | "flow" | "spark";

const WAVE_CONFIGS: Record<
	WavePreset,
	{ freq: number; amp: number; speed: number; harmonic: number; label: string }
> = {
	focus: { freq: 1.9, amp: 0.48, speed: 1.5, harmonic: 2.0, label: "WAVE // CALM FOCUS · 1.8 Hz" },
	flow: { freq: 2.7, amp: 0.64, speed: 2.3, harmonic: 2.5, label: "WAVE // DEEP FLOW · 2.7 Hz" },
	spark: { freq: 3.8, amp: 0.78, speed: 3.4, harmonic: 3.2, label: "WAVE // IDEA SPARK · 3.8 Hz" },
};

function getDayPhase(hour: number) {
	if (hour >= 5 && hour < 11) return "清晨 · MORNING";
	if (hour >= 11 && hour < 17) return "白昼 · DAYLIGHT";
	if (hour >= 17 && hour < 21) return "黄昏 · DUSK";
	return "夜航 · NIGHT OWL";
}

function initTwinNow(section: HTMLElement) {
	const controller = new AbortController();
	const { signal } = controller;

	// 1. Focus Matrix Interactive Selection
	const focusButtons = [...section.querySelectorAll<HTMLButtonElement>("[data-now-focus-item]")];
	const activeTagEl = section.querySelector<HTMLElement>("[data-now-focus-active-tag]");
	const activeSummaryEl = section.querySelector<HTMLElement>("[data-now-focus-active-summary]");

	for (const button of focusButtons) {
		button.addEventListener(
			"click",
			() => {
				for (const item of focusButtons) {
					item.setAttribute("aria-pressed", String(item === button));
				}
				if (activeTagEl) activeTagEl.textContent = button.dataset.nowFocusTag || "FOCUS";
				if (activeSummaryEl) activeSummaryEl.textContent = button.dataset.nowFocusSummary || "";
			},
			{ signal },
		);
	}

	// 2. Real Local Client Chrono & Progress Gauges (genuine browser clock, zero fake metrics)
	const clockEl = section.querySelector<HTMLElement>("[data-now-clock]");
	const dateEl = section.querySelector<HTMLElement>("[data-now-date]");
	const tzEl = section.querySelector<HTMLElement>("[data-now-tz]");
	const phaseLabelEl = section.querySelector<HTMLElement>("[data-now-phase-label]");
	const dayPctEl = section.querySelector<HTMLElement>("[data-now-day-pct]");
	const dayBarEl = section.querySelector<HTMLElement>("[data-now-day-bar]");
	const yearPctEl = section.querySelector<HTMLElement>("[data-now-year-pct]");
	const yearBarEl = section.querySelector<HTMLElement>("[data-now-year-bar]");

	const days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

	const updateChrono = () => {
		const now = new Date();
		const hh = String(now.getHours()).padStart(2, "0");
		const mm = String(now.getMinutes()).padStart(2, "0");
		const ss = String(now.getSeconds()).padStart(2, "0");
		if (clockEl) clockEl.textContent = `${hh}:${mm}:${ss}`;

		const yyyy = now.getFullYear();
		const mo = String(now.getMonth() + 1).padStart(2, "0");
		const dd = String(now.getDate()).padStart(2, "0");
		if (dateEl) dateEl.textContent = `${yyyy}.${mo}.${dd} · ${days[now.getDay()]}`;

		const offsetMin = -now.getTimezoneOffset();
		const sign = offsetMin >= 0 ? "+" : "-";
		const absMin = Math.abs(offsetMin);
		const tzH = Math.floor(absMin / 60);
		const tzM = absMin % 60;
		if (tzEl) tzEl.textContent = `UTC${sign}${tzH}${tzM ? `:${String(tzM).padStart(2, "0")}` : ""}`;
		if (phaseLabelEl) phaseLabelEl.textContent = getDayPhase(now.getHours());

		const daySeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
		const dayPct = Math.min(100, Math.max(0, (daySeconds / 86400) * 100));
		if (dayPctEl) dayPctEl.textContent = `${dayPct.toFixed(1)}%`;
		if (dayBarEl) dayBarEl.style.width = `${dayPct.toFixed(1)}%`;

		const yearStart = new Date(yyyy, 0, 1).getTime();
		const yearEnd = new Date(yyyy + 1, 0, 1).getTime();
		const yearPct = Math.min(100, Math.max(0, ((now.getTime() - yearStart) / (yearEnd - yearStart)) * 100));
		if (yearPctEl) yearPctEl.textContent = `${yearPct.toFixed(1)}%`;
		if (yearBarEl) yearBarEl.style.width = `${yearPct.toFixed(1)}%`;
	};

	updateChrono();
	const clockInterval = window.setInterval(() => {
		if (!document.hidden) updateChrono();
	}, 1000);

	// 3. Subtle Fine-Pointer Spotlight on Bento Tiles
	const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
	const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
	const spotlightTiles = [...section.querySelectorAll<HTMLElement>("[data-now-spotlight]")];
	for (const tile of spotlightTiles) {
		tile.addEventListener(
			"pointermove",
			(event) => {
				if (reducedMotion.matches || !finePointer.matches) return;
				const rect = tile.getBoundingClientRect();
				tile.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
				tile.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
				tile.style.setProperty("--spot-opacity", "1");
			},
			{ passive: true, signal },
		);
		tile.addEventListener(
			"pointerleave",
			() => {
				tile.style.setProperty("--spot-opacity", "0");
			},
			{ passive: true, signal },
		);
	}

	// 4. Interactive Dual-Wave Digital Twin Signal Oscilloscope
	const scopeWrap = section.querySelector<HTMLElement>("[data-now-scope-wrap]");
	const canvas = section.querySelector<HTMLCanvasElement>("[data-now-scope]");
	const waveButtons = [...section.querySelectorAll<HTMLButtonElement>("[data-wave-preset]")];
	const waveLabel = section.querySelector<HTMLElement>("[data-wave-label]");
	const ctx = canvas?.getContext("2d");

	let preset: WavePreset = "focus";
	let hoverX = 0.5;
	let hoverY = 0.5;
	let hovering = false;
	let phase = 0;
	let rafId = 0;
	let lastTs = 0;
	let isVisible = false;
	let width = 320;
	let height = 146;

	const resizeCanvas = () => {
		if (!canvas || !scopeWrap) return;
		const rect = scopeWrap.getBoundingClientRect();
		if (!rect.width || !rect.height) return;
		width = rect.width;
		height = rect.height;
		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		canvas.width = Math.round(width * dpr);
		canvas.height = Math.round(height * dpr);
		ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
	};

	const drawWave = () => {
		if (!ctx || !canvas) return;
		const cfg = WAVE_CONFIGS[preset];
		const light = document.documentElement.dataset.theme === "light";
		const mintColor = light ? "#147754" : "#8bf6c9";
		const lilacColor = light ? "#6e59b5" : "#b9a4e6";

		ctx.clearRect(0, 0, width, height);

		// Center horizontal reference axis
		const midY = height * 0.5;
		ctx.strokeStyle = light ? "rgba(20, 119, 84, 0.16)" : "rgba(139, 246, 201, 0.16)";
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(0, midY);
		ctx.lineTo(width, midY);
		ctx.stroke();

		const freqBoost = hovering ? 1 + (hoverX - 0.5) * 0.65 : 1;
		const ampBoost = hovering ? 1 + (0.5 - hoverY) * 0.32 : 1;
		const maxAmp = height * 0.34 * cfg.amp * ampBoost;

		// Secondary lilac harmonic wave
		ctx.beginPath();
		for (let x = 0; x <= width; x += 3) {
			const norm = x / width;
			const envelope = Math.sin(norm * Math.PI);
			const y =
				midY +
				Math.sin(norm * Math.PI * 2 * cfg.harmonic * freqBoost - phase * 0.78 + 1.1) *
					maxAmp *
					0.68 *
					envelope;
			if (x === 0) ctx.moveTo(x, y);
			else ctx.lineTo(x, y);
		}
		ctx.strokeStyle = lilacColor;
		ctx.globalAlpha = light ? 0.6 : 0.68;
		ctx.lineWidth = 1.6;
		ctx.stroke();

		// Primary luminous mint carrier wave
		ctx.beginPath();
		for (let x = 0; x <= width; x += 2) {
			const norm = x / width;
			const envelope = Math.sin(norm * Math.PI) ** 0.75;
			const y =
				midY +
				(Math.sin(norm * Math.PI * 2 * cfg.freq * freqBoost + phase) * 0.76 +
					Math.sin(norm * Math.PI * 4 * cfg.freq * freqBoost - phase * 1.35) * 0.24) *
					maxAmp *
					envelope;
			if (x === 0) ctx.moveTo(x, y);
			else ctx.lineTo(x, y);
		}
		ctx.strokeStyle = mintColor;
		ctx.globalAlpha = 0.96;
		ctx.lineWidth = 2.2;
		ctx.shadowColor = mintColor;
		ctx.shadowBlur = light ? 4 : 10;
		ctx.stroke();
		ctx.shadowBlur = 0;

		// Traveling sample probe dot along primary carrier
		const probeNorm = ((phase * 0.14) % 1 + 1) % 1;
		const probeEnv = Math.sin(probeNorm * Math.PI) ** 0.75;
		const probeX = probeNorm * width;
		const probeY =
			midY +
			(Math.sin(probeNorm * Math.PI * 2 * cfg.freq * freqBoost + phase) * 0.76 +
				Math.sin(probeNorm * Math.PI * 4 * cfg.freq * freqBoost - phase * 1.35) * 0.24) *
				maxAmp *
				probeEnv;

		ctx.beginPath();
		ctx.arc(probeX, probeY, 3.6, 0, Math.PI * 2);
		ctx.fillStyle = light ? "#0d5b3f" : "#eafff6";
		ctx.globalAlpha = 1;
		ctx.fill();
	};

	const stopWave = () => {
		if (rafId) cancelAnimationFrame(rafId);
		rafId = 0;
		lastTs = 0;
	};

	const tickWave = (ts: number) => {
		rafId = 0;
		if (!isVisible || document.hidden) return;
		const dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.05) : 0;
		lastTs = ts;
		const cfg = WAVE_CONFIGS[preset];
		const speedScale = reducedMotion.matches ? 0.28 : 1;
		phase += dt * cfg.speed * speedScale;
		drawWave();
		rafId = requestAnimationFrame(tickWave);
	};

	const startWave = () => {
		if (!ctx || rafId || !isVisible || document.hidden) return;
		lastTs = 0;
		rafId = requestAnimationFrame(tickWave);
	};

	if (canvas && ctx && scopeWrap) {
		resizeCanvas();
		scopeWrap.dataset.scopeReady = "true";
		drawWave();

		scopeWrap.addEventListener(
			"pointermove",
			(event) => {
				const rect = scopeWrap.getBoundingClientRect();
				hoverX = Math.min(1, Math.max(0, (event.clientX - rect.left) / Math.max(1, rect.width)));
				hoverY = Math.min(1, Math.max(0, (event.clientY - rect.top) / Math.max(1, rect.height)));
				hovering = true;
				if (!rafId) drawWave();
			},
			{ passive: true, signal },
		);
		scopeWrap.addEventListener(
			"pointerleave",
			() => {
				hovering = false;
				if (!rafId) drawWave();
			},
			{ passive: true, signal },
		);
	}

	for (const btn of waveButtons) {
		btn.addEventListener(
			"click",
			() => {
				const next = btn.dataset.wavePreset as WavePreset | undefined;
				if (!next || !WAVE_CONFIGS[next]) return;
				preset = next;
				for (const b of waveButtons) b.setAttribute("aria-pressed", String(b === btn));
				if (waveLabel) waveLabel.textContent = WAVE_CONFIGS[next].label;
				drawWave();
			},
			{ signal },
		);
	}

	const resizeObserver = new ResizeObserver(() => {
		resizeCanvas();
		drawWave();
	});
	if (scopeWrap) resizeObserver.observe(scopeWrap);

	const intersectionObserver = new IntersectionObserver((entries) => {
		isVisible = entries[0]?.isIntersecting ?? false;
		if (isVisible) startWave();
		else stopWave();
	});
	intersectionObserver.observe(section);

	const themeObserver = new MutationObserver(() => drawWave());
	themeObserver.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ["data-theme"],
	});

	document.addEventListener(
		"visibilitychange",
		() => {
			if (document.hidden) stopWave();
			else {
				updateChrono();
				if (isVisible) startWave();
			}
		},
		{ signal },
	);

	const dispose = () => {
		stopWave();
		window.clearInterval(clockInterval);
		controller.abort();
		resizeObserver.disconnect();
		intersectionObserver.disconnect();
		themeObserver.disconnect();
	};
	window.addEventListener("pagehide", dispose, { signal });
	disposers.push(dispose);
}

for (const section of document.querySelectorAll<HTMLElement>("[data-twin-now]")) {
	initTwinNow(section);
}

if (import.meta.hot) {
	import.meta.hot.dispose(() => {
		for (const dispose of disposers) dispose();
		disposers.length = 0;
	});
}
