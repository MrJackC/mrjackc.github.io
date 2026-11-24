import { projects } from "../data/projects";
import { selectWorkstation, WORKSTATION_SELECTION_EVENT } from "./tech-selection";
import { commandRobot, openWorkstationScreen, robotCommands } from "./workstation-actions";

const host = document.querySelector<HTMLElement>(".workstation-scene");
const selector = document.querySelector<HTMLElement>("[data-screen-selector]");
if (host && selector) {
	const controller = new AbortController();
	const { signal } = controller;
	const technology = selector.querySelector<HTMLButtonElement>("[data-screen-technology]");
	const buttons = [...selector.querySelectorAll<HTMLButtonElement>("[data-screen-project]")];
	const calloutTechButtons = [
		...document.querySelectorAll<HTMLButtonElement>("[data-callout-tech]"),
	];
	const screenButton = selector.querySelector<HTMLButtonElement>("[data-open-screen]");
	screenButton?.addEventListener("click", () => openWorkstationScreen(host, screenButton), {
		signal,
	});
	for (const button of selector.querySelectorAll<HTMLButtonElement>("[data-robot-action]")) {
		button.addEventListener(
			"click",
			() => {
				const command = robotCommands.find((item) => item.id === button.dataset.robotAction);
				if (command) commandRobot(host, command.id);
			},
			{ signal },
		);
	}
	const sync = () => {
		const projectMode = host.dataset.screenMode === "project";
		if (screenButton) screenButton.textContent = projectMode ? "放大屏幕作品 ↗" : "查看当前技术 ↗";
		const project = projects.find((item) => item.id === host.dataset.selectedProject);
		technology?.setAttribute("aria-pressed", String(!projectMode));
		for (const button of buttons)
			button.setAttribute(
				"aria-pressed",
				String(projectMode && button.dataset.screenProject === project?.id),
			);
		for (const button of calloutTechButtons)
			button.setAttribute(
				"aria-pressed",
				String(!projectMode && button.dataset.calloutTech === host.dataset.selectedTech),
			);
		const description = selector.querySelector("[data-screen-description]");
		if (description)
			description.textContent =
				projectMode && project
					? `当前选择：${project.title}${project.sample ? " · 示例概念" : ""}`
					: "当前选择：技术栈 · 在下方卡片中切换";
	};
	selector.hidden = false;
	technology?.addEventListener(
		"click",
		() => selectWorkstation(host, { mode: "technology", id: host.dataset.selectedTech || "" }),
		{ signal },
	);
	for (const button of buttons)
		button.addEventListener(
			"click",
			() => {
				selectWorkstation(host, { mode: "project", id: button.dataset.screenProject || "" });
				// If scrolled into hologram stage, smoothly return to workstation monitor view
				const story = document.querySelector<HTMLElement>("[data-robot-story]");
				if (story && Number(host.dataset.robotStoryProgress || 0) > 0.22) {
					window.scrollTo({
						top: 0,
						behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
							? "instant"
							: "smooth",
					});
				}
			},
			{ signal },
		);
	for (const button of calloutTechButtons)
		button.addEventListener(
			"click",
			() => selectWorkstation(host, { mode: "technology", id: button.dataset.calloutTech || "" }),
			{ signal },
		);
	for (const button of document.querySelectorAll<HTMLButtonElement>("[data-project-project]")) {
		button.hidden = false;
		button.addEventListener(
			"click",
			() => {
				selectWorkstation(host, { mode: "project", id: button.dataset.projectProject || "" });
				window.scrollTo({
					top: 0,
					behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
				});
				buttons
					.find((item) => item.dataset.screenProject === button.dataset.projectProject)
					?.focus({ preventScroll: true });
			},
			{ signal },
		);
	}
	host.addEventListener(WORKSTATION_SELECTION_EVENT, sync, { signal });
	sync();
	if (import.meta.hot) import.meta.hot.dispose(() => controller.abort());
}
