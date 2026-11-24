import { projects } from "../data/projects";
import { url } from "../utils/url-utils";

let opener: HTMLElement | null = null;

/** Shared by image links, keyboard controls and monitor picking. */
export function openProjectPreview(id: string, trigger?: HTMLElement): boolean {
	const dialog = document.querySelector<HTMLDialogElement>("#project-dialog");
	const image = dialog?.querySelector<HTMLImageElement>("[data-project-dialog-image]");
	const project = projects.find((item) => item.id === id);
	if (!dialog || !image || !project || document.querySelector("dialog[open]")) return false;
	opener =
		trigger || (document.activeElement instanceof HTMLElement ? document.activeElement : null);
	const title = dialog.querySelector("#project-dialog-title");
	const purpose = dialog.querySelector("[data-project-dialog-purpose]");
	const stack = dialog.querySelector("[data-project-dialog-stack]");
	const sample = dialog.querySelector<HTMLElement>("[data-project-dialog-sample]");
	const error = dialog.querySelector<HTMLElement>("[data-project-image-error]");
	if (title) title.textContent = project.title;
	if (purpose) purpose.textContent = project.purpose;
	if (sample) sample.hidden = !project.sample;
	stack?.replaceChildren(
		...project.stack.map((tech) => {
			const item = document.createElement("li");
			item.textContent = tech;
			return item;
		}),
	);
	if (error) error.hidden = true;
	image.hidden = false;
	image.alt = `${project.title}${project.sample ? "，原创概念界面" : "，项目界面"}`;
	image.src = url(project.preview);
	dialog.showModal();
	return true;
}

const dialog = document.querySelector<HTMLDialogElement>("#project-dialog");
if (dialog) {
	const controller = new AbortController();
	const { signal } = controller;
	const image = dialog.querySelector<HTMLImageElement>("[data-project-dialog-image]");
	const error = dialog.querySelector<HTMLElement>("[data-project-image-error]");
	for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-project-preview]")) {
		link.addEventListener(
			"click",
			(event) => {
				if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
				if (openProjectPreview(link.dataset.projectPreview || "", link)) event.preventDefault();
			},
			{ signal },
		);
	}
	image?.addEventListener(
		"error",
		() => {
			image.hidden = true;
			if (error) error.hidden = false;
		},
		{ signal },
	);
	dialog
		.querySelector("[data-close-project]")
		?.addEventListener("click", () => dialog.close(), { signal });
	dialog.addEventListener("close", () => opener?.focus({ preventScroll: true }), { signal });
	dialog.addEventListener(
		"click",
		(event) => {
			if (event.target !== dialog) return;
			const box = dialog.getBoundingClientRect();
			if (
				event.clientX < box.left ||
				event.clientX > box.right ||
				event.clientY < box.top ||
				event.clientY > box.bottom
			)
				dialog.close();
		},
		{ signal },
	);
	if (import.meta.hot) import.meta.hot.dispose(() => controller.abort());
}
