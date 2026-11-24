/** Replace these original concept previews with your own work when ready. */
export interface Project {
	id: string;
	title: string;
	caption: string;
	description: string;
	purpose: string;
	stack: string[];
	preview: string;
	color: string;
	sample: boolean;
	liveUrl?: string;
	sourceUrl?: string;
	problem: string;
	designChoices: { title: string; description: string }[];
	highlights: string[];
	architecture: "fullstack" | "collection" | "interface";
}

export const projects: Project[] = [
	{
		id: "orbit-workspace",
		title: "Orbit · 灵感工作台",
		caption: "A QUIETER PLACE TO CREATE",
		description: "把零散的灵感，整理成下一步可以动手的计划。",
		purpose: "将笔记、任务与项目放进同一个专注空间，让想法有处安放。",
		stack: ["Java", "Spring", "Vue"],
		preview: "/projects/orbit-workspace.svg",
		color: "#8ee6bf",
		sample: true,
		problem:
			"灵感常常散落在便签、收藏和聊天记录里。这个概念想探索：如果记录、整理与下一步行动发生在同一处，工作台能否更安静，也更顺手？",
		designChoices: [
			{
				title: "先看见今天",
				description: "计划用一个每日关注区收拢注意力，把当前最想推进的事放在任务列表之前。",
			},
			{
				title: "用状态连接想法",
				description: "拟用待探索、进行中、已收纳三种状态组织灵感，保留轻量的推进感。",
			},
			{
				title: "前后端各司其职",
				description:
					"方案中由 Vue 呈现交互，Spring 处理请求边界，Java 业务逻辑负责规则；不把界面状态当作保存结果。",
			},
		],
		highlights: [
			"薄荷绿强调正在关注的内容",
			"卡片信息按标题、主题、动作分层",
			"用固定的侧栏给探索过程提供方向感",
		],
		architecture: "fullstack",
	},
	{
		id: "shelf-collection",
		title: "Shelf · 数字收藏室",
		caption: "GOOD FINDS, BEAUTIFULLY KEPT",
		description: "让每一次偶然发现，都能在需要时重新遇见。",
		purpose: "用主题和标签收纳文章、网站与视觉参考，留下一份自己的灵感地图。",
		stack: ["Vue", "JavaScript", "CSS"],
		preview: "/projects/shelf-collection.svg",
		color: "#b7a5f2",
		sample: true,
		problem:
			"收藏链接很容易，重新找到它们却不总是那么简单。Shelf 希望把网址清单变成可浏览的灵感书架，让主题、标签和简短推荐一起帮助回忆。",
		designChoices: [
			{
				title: "让内容有自己的封面",
				description: "拟用有节奏的卡片和简短标题呈现资源，帮助视觉浏览，而不只依赖地址栏文字。",
			},
			{
				title: "从主题逐步缩小范围",
				description: "方案使用分类、标签与关键词组合筛选，空结果提供回到全部收藏的明确入口。",
			},
			{
				title: "从浏览器开始",
				description:
					"先探索 Vue 与 JavaScript 在本地完成筛选的体验；此概念没有假设账号、云同步或后端服务。",
			},
		],
		highlights: [
			"温和的紫色组织不同收藏主题",
			"推荐理由与来源一并呈现",
			"保留链接原始出处，便于继续阅读",
		],
		architecture: "collection",
	},
	{
		id: "form-interface",
		title: "Form · 界面实验室",
		caption: "SMALL DETAILS, BETTER INTERFACES",
		description: "从一枚按钮开始，打磨界面的秩序与触感。",
		purpose: "探索配色、组件与交互状态，构建一套有温度的日常界面语言。",
		stack: ["Vue", "JavaScript", "CSS"],
		preview: "/projects/form-interface.svg",
		color: "#eab791",
		sample: true,
		problem:
			"一个界面的气质，往往藏在颜色、间距和状态反馈之中。Form 想为这些小决定提供一张可以并排观察、反复推敲的实验桌。",
		designChoices: [
			{
				title: "把设计语言放在一起",
				description: "拟将色板、字体与组件并列，观察它们组合后的整体感，而不孤立地挑选一个颜色。",
			},
			{
				title: "让状态清晰可辨",
				description: "方案同时考虑默认、悬停与键盘聚焦状态，让界面的细腻感也体现在可用性上。",
			},
			{
				title: "以组件积累细节",
				description:
					"计划用 Vue 组合界面示例、JavaScript 管理演示状态，CSS 定义统一的颜色与间距；无需后端。",
			},
		],
		highlights: [
			"暖杏色与深绿带来柔和的对比",
			"统一圆角与留白建立视觉秩序",
			"把交互反馈作为设计的一部分",
		],
		architecture: "interface",
	},
];
