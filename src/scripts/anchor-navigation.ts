/** Owners of filtered content can reveal the current hash before generic scrolling. */
export const ANCHOR_NAVIGATION_EVENT = "site:anchor-navigation";

export function navigateTo(href: string) {
	const destination = new URL(href, window.location.href);
	const current = new URL(window.location.href);
	if (
		destination.origin !== current.origin ||
		destination.pathname !== current.pathname ||
		destination.search !== current.search ||
		!destination.hash
	) {
		window.location.assign(destination.href);
		return;
	}
	if (destination.href !== current.href) history.pushState(history.state, "", destination.href);
	// Also emitted when the hash is unchanged: users can filter out a previously visited card.
	if (window.dispatchEvent(new Event(ANCHOR_NAVIGATION_EVENT, { cancelable: true }))) {
		document.getElementById(decodeURIComponent(destination.hash.slice(1)))?.scrollIntoView({
			block: "start",
			behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
		});
	}
}
