export const robotCommands = [
	{ id: "wave", label: "挥手", symbol: "↗", message: "嘿，很高兴见到你！" },
	{ id: "high-five", label: "击掌", symbol: "✋", message: "击个掌，一起做点有趣的事。" },
	{ id: "spin", label: "转一圈", symbol: "↻", message: "换个角度，看看这个世界。" },
	{ id: "charge", label: "能量蓄力", symbol: "ϟ", message: "正在收集灵感能量。" },
] as const;
export type RobotCommand = (typeof robotCommands)[number]["id"];
