export interface CuratedResource {
	id: string;
	title: string;
	publisher: string;
	url: string;
	category: "前端" | "后端" | "创作工具";
	tags: string[];
	description: string;
	recommendation: string;
	mark: string;
	color: string;
}

export const collections: CuratedResource[] = [
	{
		id: "vue-guide",
		title: "Vue.js 官方指南",
		publisher: "Vue.js 团队",
		url: "https://cn.vuejs.org/guide/introduction",
		category: "前端",
		tags: ["Vue", "框架", "中文"],
		description: "从声明式渲染到组件组织，认识 Vue 的核心概念。",
		recommendation: "适合边读边做小例子，遇到框架行为疑问时也值得回到这里。",
		mark: "Vue",
		color: "#8ee6bf",
	},
	{
		id: "spring-boot",
		title: "Spring Boot 官方文档",
		publisher: "Spring",
		url: "https://docs.spring.io/spring-boot/index.html",
		category: "后端",
		tags: ["Java", "Spring", "框架"],
		description: "Spring Boot 的入门、配置与功能参考。",
		recommendation: "按当前项目版本查阅配置和行为，把文档作为方案选择的依据。",
		mark: "Sp",
		color: "#b2dc88",
	},
	{
		id: "mdn-javascript",
		title: "MDN · JavaScript 指南",
		publisher: "MDN Web Docs",
		url: "https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide",
		category: "前端",
		tags: ["JavaScript", "基础", "中文"],
		description: "梳理 JavaScript 语法、对象、异步等语言基础。",
		recommendation: "适合补齐语言知识，也适合在抽象概念与实际代码之间来回对照。",
		mark: "JS",
		color: "#e8d58e",
	},
	{
		id: "mdn-css",
		title: "MDN · CSS 参考",
		publisher: "MDN Web Docs",
		url: "https://developer.mozilla.org/zh-CN/docs/Web/CSS",
		category: "前端",
		tags: ["CSS", "基础", "中文"],
		description: "布局、选择器、属性与浏览器支持情况的参考入口。",
		recommendation: "布局卡住时，从属性定义和兼容信息出发，比不断试数值更有方向。",
		mark: "CSS",
		color: "#b4a6ee",
	},
	{
		id: "three-docs",
		title: "Three.js 文档",
		publisher: "Three.js",
		url: "https://threejs.org/docs/",
		category: "创作工具",
		tags: ["3D", "JavaScript", "视觉"],
		description: "浏览器三维创作中的场景、材质、灯光与交互参考。",
		recommendation: "从官方示例和基础对象入手，逐步理解画面背后的空间关系。",
		mark: "3D",
		color: "#9ed9dc",
	},
	{
		id: "vite-guide",
		title: "Vite 官方指南",
		publisher: "Vite",
		url: "https://cn.vite.dev/guide/",
		category: "创作工具",
		tags: ["构建", "前端工具", "中文"],
		description: "了解现代前端开发与构建流程的起点。",
		recommendation: "从项目实际需要的配置开始，顺着文档弄清开发与生产的差异。",
		mark: "V",
		color: "#c1a0ec",
	},
	{
		id: "fuwari-source",
		title: "Fuwari · 博客主题",
		publisher: "saicaca / Fuwari",
		url: "https://github.com/saicaca/fuwari",
		category: "创作工具",
		tags: ["博客", "开源", "Astro"],
		description: "基于 Astro 的开源博客主题，也是这个小站的基础。",
		recommendation: "适合从现成的内容结构起步，再逐渐定制自己的展示与阅读体验。",
		mark: "Fw",
		color: "#e3ad92",
	},
];
