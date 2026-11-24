export interface ArchitectureStage {
	id: string;
	technology: string;
	title: string;
	location: string;
	description: string;
	code: string;
}
export interface Architecture {
	id: string;
	title: string;
	description: string;
	result: string;
	stages: ArchitectureStage[];
}

export const architectures: Record<"fullstack" | "collection" | "interface", Architecture> = {
	fullstack: {
		id: "fullstack",
		title: "一个想法，如何走过前后端",
		description: "以 Orbit 的“记录灵感”为例，看看 Vue、Spring 与 Java 如何各司其职。",
		result: "演示完成：示例结果已回到界面。",
		stages: [
			{
				id: "request",
				technology: "Vue",
				title: "发起记录",
				location: "浏览器 · 交互层",
				description:
					"Vue 收集标题并检查是否为空，方案中再将用户意图交给服务端。此处只演示数据的形状。",
				code: 'const idea = { title: "打磨个人空间" };\n// 拟发送给服务端的请求内容\n{ method: "POST", path: "/ideas", body: idea }',
			},
			{
				id: "endpoint",
				technology: "Spring",
				title: "接住请求",
				location: "同一个服务 · 接口层",
				description: "Spring 接口负责接收、校验和转换请求，再调用同一服务内部的业务方法。",
				code: '@PostMapping("/ideas")\nIdeaResult create(@Valid @RequestBody IdeaInput input) {\n  return ideaService.create(input);\n}',
			},
			{
				id: "logic",
				technology: "Java",
				title: "处理规则",
				location: "同一个服务 · 业务层",
				description:
					"Java 是 Spring 应用内部的业务逻辑：例如整理标题、指定初始状态。它不是额外部署的网络服务。",
				code: '// Spring 服务内部的 Java 方法示意\nvar title = input.title().strip();\nreturn new IdeaResult(title, "待探索");',
			},
			{
				id: "result",
				technology: "Vue",
				title: "呈现结果",
				location: "浏览器 · 结果反馈",
				description:
					"收到结果后，Vue 再更新卡片与反馈。演示使用本地示例结果，没有连接接口或保存数据。",
				code: '// 本地示例结果，非真实保存响应\n{ title: "打磨个人空间", state: "待探索" }\n// Vue 根据结果更新界面',
			},
		],
	},
	collection: {
		id: "collection",
		title: "从一个关键词，找到一份灵感",
		description: "Shelf 的起步方案：让分类、标签和搜索在浏览器内协同工作。",
		result: "演示完成：筛选结果已回到卡片列表。",
		stages: [
			{
				id: "query",
				technology: "Vue",
				title: "表达意图",
				location: "浏览器 · 输入",
				description: "先收集关键词和选择的主题，让浏览状态清楚地对应用户意图。",
				code: 'const filters = { query: "设计", tag: "灵感" };',
			},
			{
				id: "source",
				technology: "JavaScript",
				title: "读取条目",
				location: "浏览器 · 本地数据",
				description:
					"使用随页面提供的收藏清单，条目保留标题、推荐理由和来源。这个起步概念不依赖远程接口。",
				code: 'const resource = {\n  title: "界面灵感", tags: ["设计", "灵感"],\n  source: "原始资源网址"\n};',
			},
			{
				id: "filter",
				technology: "JavaScript",
				title: "组合筛选",
				location: "浏览器 · 筛选逻辑",
				description: "先检查分类和标签，再匹配文字，将满足全部条件的条目交给界面。",
				code: "const visible = items.filter(item =>\n  matchesQuery(item, filters.query) &&\n  item.tags.includes(filters.tag)\n);",
			},
			{
				id: "cards",
				technology: "Vue / CSS",
				title: "更新书架",
				location: "浏览器 · 呈现",
				description: "Vue 呈现结果数量与卡片，CSS 保持布局节奏。没有匹配时保留清空入口。",
				code: "// 显示过滤后的条目\n// 无匹配时：提供“清空筛选”入口",
			},
		],
	},
	interface: {
		id: "interface",
		title: "从一个选择，改变界面的气质",
		description: "Form 的前端实验：状态、设计变量与组件预览之间的一次小循环。",
		result: "演示完成：新配色已映射到示例预览。",
		stages: [
			{
				id: "choose",
				technology: "Vue",
				title: "选择配色",
				location: "浏览器 · 交互",
				description: "通过按钮选择预设色板，保留清楚的选中状态和键盘入口。",
				code: 'const selectedPalette = "forest";',
			},
			{
				id: "state",
				technology: "JavaScript",
				title: "更新状态",
				location: "浏览器 · 状态",
				description: "将选择映射成设计变量，界面只维护一份当前配色状态。",
				code: 'const palette = { accent: "#3b5546", surface: "#fbf8f1" };',
			},
			{
				id: "tokens",
				technology: "CSS",
				title: "应用变量",
				location: "浏览器 · 样式",
				description: "按钮、边框与反馈共用颜色变量，让变化保持一致。",
				code: ".preview { --accent: #3b5546; }\n.button { background: var(--accent); }",
			},
			{
				id: "preview",
				technology: "Vue / CSS",
				title: "观察细节",
				location: "浏览器 · 预览",
				description: "一起观察文字、按钮和聚焦反馈。这个概念只在浏览器中演示，不涉及后端。",
				code: "// 对比默认、悬停和聚焦状态\n// 检查文字对比与留白节奏",
			},
		],
	},
};
