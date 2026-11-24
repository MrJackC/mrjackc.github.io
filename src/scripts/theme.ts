export function updateThemeButton() {
	const dark = document.documentElement.dataset.theme === "dark";
	for (const button of document.querySelectorAll(".theme-toggle")) {
		button.setAttribute("aria-pressed", String(dark));
		button.setAttribute("aria-label", dark ? "切换浅色模式" : "切换深色模式");
	}
}

export function toggleTheme() {
	const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
	document.documentElement.dataset.theme = theme;
	try {
		localStorage.setItem("jason-theme", theme);
	} catch {
		// Theme remains usable when browser storage is unavailable.
	}
	updateThemeButton();
}
