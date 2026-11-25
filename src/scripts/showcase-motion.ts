// All HTML is visible by default. Animate only once an element is actually in view.
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const controller = new AbortController();
const { signal } = controller;
const active = new Map<Element, Animation>();
const targets = document.querySelectorAll<HTMLElement>(
	"[data-reveal], .tech-deck-heading, .tech-card, .now-tile, .bento-grid > article, .latest-section .section-heading, .posts-grid > article",
);
const observer = new IntersectionObserver(
	(entries) => {
		let stagger = 0;
		for (const entry of entries) {
			if (!entry.isIntersecting) continue;
			observer.unobserve(entry.target);
			if (reducedMotion.matches || entry.target.contains(document.activeElement)) continue;
			const animation = entry.target.animate(
				[
					{ opacity: 0.55, transform: "translateY(18px)" },
					{ opacity: 1, transform: "translateY(0)" },
				],
				{
					duration: 620,
					delay: Math.min(stagger++ * 65, 195),
					easing: "cubic-bezier(.2,.7,.2,1)",
					fill: "backwards",
				},
			);
			active.set(entry.target, animation);
			animation.onfinish = () => active.delete(entry.target);
		}
	},
	{ threshold: 0.12 },
);
for (const target of targets) observer.observe(target);
document.addEventListener(
	"focusin",
	(event) => {
		for (const [element, animation] of active) {
			if (event.target instanceof Node && element.contains(event.target)) {
				animation.finish();
				active.delete(element);
			}
		}
	},
	{ signal },
);

const project = document.querySelector<HTMLElement>(".project-section");
const decoration = document.querySelector<HTMLElement>("[data-project-parallax]");
let frame = 0;
let visible = false;
const update = () => {
	frame = 0;
	if (!project || !decoration || !visible || reducedMotion.matches || document.hidden) return;
	const center = project.getBoundingClientRect().top + project.offsetHeight / 2;
	const offset = Math.max(-16, Math.min(16, (innerHeight / 2 - center) * 0.025));
	decoration.style.transform = `translateY(${offset}px)`;
};
const schedule = () => {
	if (!frame && visible && !reducedMotion.matches && !document.hidden)
		frame = requestAnimationFrame(update);
};
const projectObserver = new IntersectionObserver((entries) => {
	visible = entries[0].isIntersecting;
	schedule();
});
if (project) projectObserver.observe(project);
window.addEventListener("scroll", schedule, { passive: true, signal });
window.addEventListener("resize", schedule, { passive: true, signal });
reducedMotion.addEventListener(
	"change",
	() => {
		for (const animation of active.values()) animation.finish();
		active.clear();
		if (decoration) decoration.style.transform = "none";
		if (frame) cancelAnimationFrame(frame);
		frame = 0;
		schedule();
	},
	{ signal },
);
const dispose = () => {
	controller.abort();
	observer.disconnect();
	projectObserver.disconnect();
	if (frame) cancelAnimationFrame(frame);
	for (const animation of active.values()) animation.cancel();
	active.clear();
};
window.addEventListener(
	"pagehide",
	(event) => {
		if (!event.persisted) dispose();
	},
	{ signal },
);
if (import.meta.hot) import.meta.hot.dispose(dispose);
