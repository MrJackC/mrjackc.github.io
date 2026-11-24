import { ANCHOR_NAVIGATION_EVENT } from "./anchor-navigation";

const host = document.querySelector<HTMLElement>("[data-collections]");
if (host) {
	const controller = new AbortController();
	const { signal } = controller;
	const categories = [...host.querySelectorAll<HTMLButtonElement>("[data-resource-category]")];
	const search = host.querySelector<HTMLInputElement>("[data-resource-search]");
	const tags = host.querySelector<HTMLSelectElement>("[data-resource-tag]");
	const cards = [...host.querySelectorAll<HTMLElement>("[data-resource-card]")].map((card) => ({
		card,
		tags: JSON.parse(card.dataset.tags || "[]") as string[],
	}));
	const empty = host.querySelector<HTMLElement>("[data-resource-empty]");
	const count = host.querySelector("[data-resource-count]");
	let category = "";
	const filter = () => {
		const words = (search?.value || "").toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
		let matches = 0;
		for (const item of cards) {
			const match =
				(!category || item.card.dataset.category === category) &&
				(!tags?.value || item.tags.includes(tags.value)) &&
				words.every((word) => item.card.dataset.search?.includes(word));
			item.card.hidden = !match;
			if (match) matches++;
		}
		for (const button of categories)
			button.setAttribute("aria-pressed", String(button.dataset.resourceCategory === category));
		if (count) count.textContent = `${matches} / ${cards.length} 个资源`;
		if (empty) empty.hidden = matches > 0;
	};
	const reset = () => {
		category = "";
		if (search) search.value = "";
		if (tags) tags.value = "";
		filter();
	};
	const revealAnchor = (event?: Event) => {
		const target = cards.find(({ card }) => `#${card.id}` === window.location.hash)?.card;
		if (!target) return;
		event?.preventDefault();
		if (target.hidden) reset();
		target.tabIndex = -1;
		target.focus({ preventScroll: true });
		target.scrollIntoView({
			block: "start",
			behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
		});
	};
	for (const button of categories)
		button.addEventListener(
			"click",
			() => {
				category = button.dataset.resourceCategory || "";
				filter();
			},
			{ signal },
		);
	search?.addEventListener("input", filter, { signal });
	tags?.addEventListener("change", filter, { signal });
	for (const button of host.querySelectorAll<HTMLButtonElement>("[data-resource-reset]"))
		button.addEventListener(
			"click",
			() => {
				reset();
				search?.focus({ preventScroll: true });
			},
			{ signal },
		);
	const controls = host.querySelector<HTMLElement>("[data-collection-filters]");
	if (controls) controls.hidden = false;
	filter();
	window.addEventListener("hashchange", revealAnchor, { signal });
	window.addEventListener(ANCHOR_NAVIGATION_EVENT, revealAnchor, { signal });
	revealAnchor();
	if (import.meta.hot) import.meta.hot.dispose(() => controller.abort());
}
