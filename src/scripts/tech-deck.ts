import { selectWorkstation, WORKSTATION_SELECTION_EVENT } from "./tech-selection";

const deck = document.querySelector<HTMLElement>("[data-tech-deck]");
if (deck) {
	const controller = new AbortController();
	const { signal } = controller;
	const cards = [...deck.querySelectorAll<HTMLButtonElement>("[data-tech-id]")];
	const host = document.querySelector<HTMLElement>(".workstation-scene");
	const detail = deck.querySelector<HTMLElement>("#technology-detail");
	const select = (card: HTMLButtonElement, notify = true) => {
		for (const item of cards) item.setAttribute("aria-pressed", String(item === card));
		const name = deck.querySelector("[data-tech-detail-name]");
		const description = deck.querySelector("[data-tech-detail-description]");
		const category = deck.querySelector("[data-tech-detail-category]");
		if (name) name.textContent = card.dataset.techName || "";
		if (description) description.textContent = card.dataset.techDescription || "";
		if (category) category.textContent = card.dataset.techCategory || "";
		detail?.style.setProperty("--tech-color", card.dataset.techColor || "");
		deck.dataset.selectedTech = card.dataset.techId;
		if (host && notify) {
			selectWorkstation(host, { mode: "technology", id: card.dataset.techId || "" });
		}
	};
	for (const [index, card] of cards.entries()) {
		card.addEventListener("click", () => select(card), { signal });
		card.addEventListener(
			"keydown",
			(event) => {
				let next = index;
				if (event.key === "ArrowRight") next = (index + 1) % cards.length;
				else if (event.key === "ArrowLeft") next = (index - 1 + cards.length) % cards.length;
				else if (event.key === "Home") next = 0;
				else if (event.key === "End") next = cards.length - 1;
				else return;
				event.preventDefault();
				cards[next].focus();
				select(cards[next]);
			},
			{ signal },
		);
		card.addEventListener(
			"pointermove",
			(event) => {
				if (
					!matchMedia("(hover: hover) and (pointer: fine)").matches ||
					matchMedia("(prefers-reduced-motion: reduce)").matches
				)
					return;
				const rect = card.getBoundingClientRect();
				card.style.setProperty(
					"--pointer-x",
					`${((event.clientX - rect.left) / rect.width) * 100}%`,
				);
				card.style.setProperty(
					"--pointer-y",
					`${((event.clientY - rect.top) / rect.height) * 100}%`,
				);
			},
			{ signal },
		);
	}
	const initial =
		cards.find((card) => card.dataset.techId === host?.dataset.selectedTech) || cards[0];
	if (initial) select(initial, false);
	host?.addEventListener(
		WORKSTATION_SELECTION_EVENT,
		() => {
			const selected = cards.find((card) => card.dataset.techId === host.dataset.selectedTech);
			if (selected) select(selected, false);
		},
		{ signal },
	);
	if (import.meta.hot) import.meta.hot.dispose(() => controller.abort());
}
