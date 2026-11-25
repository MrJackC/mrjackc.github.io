const disposers: (() => void)[] = [];

interface TrackedCard {
	el: HTMLElement;
	current: number;
	target: number;
}

function clamp01(v: number) {
	return Math.min(1, Math.max(0, v));
}

function easeOutCubic(t: number) {
	return 1 - (1 - t) ** 3;
}

/** Scroll-linked inverse-zoom reveal (david-hckh style); hover state stays pure CSS so it can never freeze on click. */
function initProjectGallery(section: HTMLElement) {
	const controller = new AbortController();
	const { signal } = controller;
	const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

	const sticker = section.querySelector<HTMLElement>("[data-projects-sticker]");
	const cardEls = [...section.querySelectorAll<HTMLElement>("[data-preview-card]")];

	const cards: TrackedCard[] = cardEls.map((el) => ({
		el,
		current: 1,
		target: 1,
	}));

	let stickerCurrent = 1;
	let stickerTarget = 1;
	let sectionVisible = false;
	let rafId = 0;

	const computeCardTarget = (el: HTMLElement, vh: number) => {
		const rect = el.getBoundingClientRect();
		const startY = vh * 1.06;
		const endY = vh * 0.44;
		const raw = clamp01((startY - rect.top) / Math.max(1, startY - endY));
		return easeOutCubic(raw);
	};

	const applyCardProgress = (el: HTMLElement, p: number) => {
		const calm = reducedMotion.matches;
		const frameMin = calm ? 0.92 : 0.82;
		const imgMax = calm ? 1.1 : 1.24;
		const yMax = calm ? 12 : 28;

		const frameScale = frameMin + (1 - frameMin) * p;
		const imgScale = imgMax - (imgMax - 1) * p;
		const translateY = (1 - p) * yMax;
		const copyY = (1 - p) * (calm ? 6 : 14);
		const copyOpacity = 0.35 + 0.65 * p;

		el.style.setProperty("--card-scroll-scale", frameScale.toFixed(4));
		el.style.setProperty("--card-scroll-y", `${translateY.toFixed(1)}px`);
		el.style.setProperty("--img-scroll-scale", imgScale.toFixed(4));
		el.style.setProperty("--card-copy-y", `${copyY.toFixed(1)}px`);
		el.style.setProperty("--card-copy-opacity", copyOpacity.toFixed(3));
	};

	const applyStickerProgress = (p: number) => {
		if (!sticker) return;
		const calm = reducedMotion.matches;
		const angle = -4.5 - (1 - p) * (calm ? 2.5 : 6.5);
		const scale = (calm ? 0.94 : 0.82) + (calm ? 0.06 : 0.18) * p;
		const y = (1 - p) * (calm ? 6 : 14);
		sticker.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) rotate(${angle.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
		sticker.style.opacity = (0.3 + 0.7 * p).toFixed(3);
	};

	const updateTargets = (snap = false) => {
		const vh = window.innerHeight || 800;
		for (const item of cards) {
			item.target = computeCardTarget(item.el, vh);
			if (snap) {
				item.current = item.target;
				applyCardProgress(item.el, item.current);
			}
		}
		if (sticker) {
			const rect = sticker.getBoundingClientRect();
			const raw = clamp01((vh * 1.02 - rect.top) / Math.max(1, vh * 0.42));
			stickerTarget = easeOutCubic(raw);
			if (snap) {
				stickerCurrent = stickerTarget;
				applyStickerProgress(stickerCurrent);
			}
		}
	};

	const tick = () => {
		rafId = 0;
		if (document.hidden) return;
		let needsMore = false;
		const damp = reducedMotion.matches ? 0.34 : 0.16;

		for (const item of cards) {
			const diff = item.target - item.current;
			if (Math.abs(diff) > 0.0012) {
				item.current += diff * damp;
				needsMore = true;
			} else if (item.current !== item.target) {
				item.current = item.target;
			}
			applyCardProgress(item.el, item.current);
		}

		if (sticker) {
			const sDiff = stickerTarget - stickerCurrent;
			if (Math.abs(sDiff) > 0.0012) {
				stickerCurrent += sDiff * damp;
				needsMore = true;
			} else if (stickerCurrent !== stickerTarget) {
				stickerCurrent = stickerTarget;
			}
			applyStickerProgress(stickerCurrent);
		}

		if (needsMore && sectionVisible) {
			rafId = requestAnimationFrame(tick);
		}
	};

	const schedule = () => {
		if (!rafId && !document.hidden) {
			rafId = requestAnimationFrame(tick);
		}
	};

	const onScroll = () => {
		if (!sectionVisible) return;
		updateTargets(false);
		schedule();
	};

	const observer = new IntersectionObserver(
		(entries) => {
			sectionVisible = entries[0]?.isIntersecting ?? false;
			if (sectionVisible) {
				updateTargets(false);
				schedule();
			} else if (rafId) {
				cancelAnimationFrame(rafId);
				rafId = 0;
			}
		},
		{ rootMargin: "120px 0px" },
	);
	observer.observe(section);

	window.addEventListener("scroll", onScroll, { passive: true, signal });
	window.addEventListener(
		"resize",
		() => {
			updateTargets(true);
		},
		{ passive: true, signal },
	);
	document.addEventListener(
		"visibilitychange",
		() => {
			if (document.hidden && rafId) {
				cancelAnimationFrame(rafId);
				rafId = 0;
			} else if (!document.hidden && sectionVisible) {
				updateTargets(false);
				schedule();
			}
		},
		{ signal },
	);

	updateTargets(true);

	const dispose = () => {
		if (rafId) cancelAnimationFrame(rafId);
		controller.abort();
		observer.disconnect();
	};
	window.addEventListener("pagehide", dispose, { signal });
	disposers.push(dispose);
}

for (const section of document.querySelectorAll<HTMLElement>("[data-project-gallery]")) {
	initProjectGallery(section);
}

if (import.meta.hot) {
	import.meta.hot.dispose(() => {
		for (const dispose of disposers) dispose();
		disposers.length = 0;
	});
}
