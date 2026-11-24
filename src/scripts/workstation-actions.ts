import { openProjectPreview } from "./project-preview";

export const ROBOT_COMMAND_EVENT = "workstation:robot-command";
export { robotCommands } from "../data/robot";
import { robotCommands, type RobotCommand } from "../data/robot";
export type RobotPhase = "queued" | "running" | "paused" | "complete" | "cancelled";

export function readRobotCommand(host: HTMLElement) {
	const command = robotCommands.find((item) => item.id === host.dataset.robotCommand);
	return command
		? { id: command.id, sequence: Number(host.dataset.robotCommandSequence || 0) }
		: undefined;
}

export function reportRobotPhase(host: HTMLElement, phase: RobotPhase, sequence: number) {
	if (sequence !== Number(host.dataset.robotCommandSequence || 0)) return;
	host.dataset.robotPhase = phase;
	const command = robotCommands.find((item) => item.id === host.dataset.robotCommand);
	const feedback = document.querySelector<HTMLElement>("[data-scene-feedback]");
	if (feedback && phase === "cancelled") {
		feedback.textContent = "已切换展示内容。";
	} else if (feedback && command) {
		feedback.textContent =
			phase === "paused"
				? `${command.label} · 定格展示，播放动画可继续`
				: phase === "complete"
					? `${command.label}完成 · ${command.message}`
					: phase === "queued"
						? `${command.label}已选择 · ${command.message}`
						: command.message;
	}
	for (const button of document.querySelectorAll<HTMLButtonElement>("[data-robot-action]")) {
		button.setAttribute(
			"aria-pressed",
			String(
				phase !== "complete" && phase !== "cancelled" && button.dataset.robotAction === command?.id,
			),
		);
	}
}

/** Selection can supersede an action even before the lazy renderer is available. */
export function cancelRobotCommand(host: HTMLElement) {
	if (
		!host.dataset.robotCommand ||
		["complete", "cancelled"].includes(host.dataset.robotPhase || "")
	)
		return;
	reportRobotPhase(host, "cancelled", Number(host.dataset.robotCommandSequence || 0));
}

export function commandRobot(host: HTMLElement, command: RobotCommand) {
	host.dataset.robotCommand = command;
	const sequence = Number(host.dataset.robotCommandSequence || 0) + 1;
	host.dataset.robotCommandSequence = String(sequence);
	reportRobotPhase(host, "queued", sequence);
	host.dispatchEvent(new Event(ROBOT_COMMAND_EVENT));
}

export function greetWorkstation(host: HTMLElement) {
	host.dataset.greetingCount = String(Number(host.dataset.greetingCount || 0) + 1);
	commandRobot(host, "wave");
}

export function openWorkstationScreen(host: HTMLElement, trigger?: HTMLElement) {
	if (host.dataset.screenMode === "project" && host.dataset.selectedProject) {
		openProjectPreview(host.dataset.selectedProject, trigger);
		return;
	}
	const card = [...document.querySelectorAll<HTMLButtonElement>("[data-tech-id]")].find(
		(item) => item.dataset.techId === host.dataset.selectedTech,
	);
	card?.focus();
	const feedback = document.querySelector<HTMLElement>("[data-scene-feedback]");
	if (feedback) feedback.textContent = "在技术卡片中选择一项，或切换作品后点击屏幕查看大图。";
}
