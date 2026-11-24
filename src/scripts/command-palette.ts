import { toggleTheme } from "./theme";
import { navigateTo } from "./anchor-navigation";

const dialog = document.querySelector<HTMLDialogElement>("#command-dialog");
const input = dialog?.querySelector<HTMLInputElement>("#command-input");
if (dialog && input) {
	const controller = new AbortController();
	const { signal } = controller;
	const entries = [...dialog.querySelectorAll<HTMLButtonElement>("[data-command-entry]")];
	const empty = dialog.querySelector<HTMLElement>("[data-command-empty]");
	const count = dialog.querySelector("[data-command-count]");
	let matches = entries;
	let selected = 0;
	let opener: HTMLElement | null = null;
	let composing = false;
	const select = (index: number, scroll = false) => {
		selected = matches.length ? (index + matches.length) % matches.length : -1;
		const current = matches[selected];
		for (const entry of entries) entry.setAttribute("aria-selected", String(entry === current));
		if (current) {
			input.setAttribute("aria-activedescendant", current.id);
			if (scroll) current.scrollIntoView({ block: "nearest", behavior: "instant" });
		} else input.removeAttribute("aria-activedescendant");
	};
	const filter = () => {
		const tokens = input.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
		matches = entries.filter((entry) => {
			const match = tokens.every((token) => entry.dataset.commandSearch?.includes(token));
			entry.hidden = !match;
			return match;
		});
		if (empty) empty.hidden = matches.length > 0;
		if (count) count.textContent = `${matches.length} 个结果`;
		select(0);
		const list = dialog.querySelector("#command-results");
		if (list) list.scrollTop = 0;
	};
	const open = () => {
		if (document.querySelector("dialog[open]")) return;
		opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		composing = false;
		input.value = "";
		filter();
		dialog.showModal();
		input.focus();
	};
	const activate = (entry: HTMLButtonElement | undefined) => {
		if (!entry) return;
		// Navigation gives focus to its destination; dismissal/theme still restore the opener.
		if (entry.dataset.commandHref) opener = null;
		dialog.close();
		if (entry.dataset.commandAction === "theme") toggleTheme();
		else if (entry.dataset.commandHref) navigateTo(entry.dataset.commandHref);
	};
	for (const button of document.querySelectorAll<HTMLButtonElement>("[data-open-command]"))
		button.addEventListener("click", open, { signal });
	for (const entry of entries) entry.addEventListener("click", () => activate(entry), { signal });
	input.addEventListener(
		"input",
		() => {
			if (!composing) filter();
		},
		{ signal },
	);
	input.addEventListener(
		"compositionstart",
		() => {
			composing = true;
		},
		{ signal },
	);
	input.addEventListener(
		"compositionend",
		() => {
			composing = false;
			filter();
		},
		{ signal },
	);
	input.addEventListener(
		"keydown",
		(event) => {
			if (composing || event.isComposing) return;
			if (event.key === "ArrowDown" || event.key === "ArrowUp") {
				event.preventDefault();
				select(selected + (event.key === "ArrowDown" ? 1 : -1), true);
			} else if (event.key === "Enter") {
				event.preventDefault();
				activate(matches[selected]);
			}
		},
		{ signal },
	);
	document.addEventListener(
		"keydown",
		(event) => {
			if (
				event.isComposing ||
				composing ||
				event.altKey ||
				!(event.ctrlKey || event.metaKey) ||
				event.key.toLowerCase() !== "k"
			)
				return;
			if (document.querySelector("dialog[open]") && !dialog.open) return;
			event.preventDefault();
			if (dialog.open) dialog.close();
			else open();
		},
		{ signal },
	);
	dialog
		.querySelector("[data-close-command]")
		?.addEventListener("click", () => dialog.close(), { signal });
	dialog.querySelector("[data-command-reset]")?.addEventListener(
		"click",
		() => {
			input.value = "";
			filter();
			input.focus();
		},
		{ signal },
	);
	dialog.addEventListener(
		"cancel",
		(event) => {
			if (composing) event.preventDefault();
		},
		{ signal },
	);
	dialog.addEventListener(
		"close",
		() => {
			composing = false;
			if (opener?.isConnected) opener.focus({ preventScroll: true });
		},
		{ signal },
	);
	dialog.addEventListener(
		"click",
		(event) => {
			if (event.target !== dialog) return;
			const rect = dialog.getBoundingClientRect();
			if (
				event.clientX < rect.left ||
				event.clientX > rect.right ||
				event.clientY < rect.top ||
				event.clientY > rect.bottom
			)
				dialog.close();
		},
		{ signal },
	);
	const shortcut = document.querySelector("[data-command-shortcut]");
	if (shortcut)
		shortcut.textContent = /Macintosh|iPhone|iPad/.test(navigator.userAgent) ? "⌘ K" : "Ctrl K";
	if (import.meta.hot) import.meta.hot.dispose(() => controller.abort());
}
