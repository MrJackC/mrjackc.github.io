import { cancelRobotCommand } from "./workstation-actions";

/** The host dataset is the durable bridge while the 3D module is still loading. */
export const WORKSTATION_SELECTION_EVENT = "workstation:selection";

export type WorkstationSelection =
	{ mode: "technology"; id: string } | { mode: "project"; id: string };

/** Host state survives the lazy renderer, context loss and changes made while paused. */
export function selectWorkstation(host: HTMLElement, selection: WorkstationSelection) {
	cancelRobotCommand(host);
	host.dataset.screenMode = selection.mode;
	switch (selection.mode) {
		case "technology":
			host.dataset.selectedTech = selection.id;
			break;
		case "project":
			host.dataset.selectedProject = selection.id;
			break;
	}
	host.dispatchEvent(new Event(WORKSTATION_SELECTION_EVENT));
}
