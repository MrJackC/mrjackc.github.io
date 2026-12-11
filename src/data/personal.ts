export interface Website {
	title: string;
	description: string;
	url: string;
	label: string;
	icon: "github" | "compass" | "book" | "spark" | "leaf";
	tone: "sage" | "ink" | "sand" | "blue";
}

export interface TechStackItem {
	id: string;
	name: string;
	short: string;
	category: "后端" | "前端";
	color: string;
	logo: string;
	description: string;
}

export interface PersonalConfig {
	name: string;
	role: string;
	techStack: TechStackItem[];
	initials: string;
	siteName: string;
	headline: string;
	heroLines: [string, string];
	intro: string;
	about: string;
	avatar: string;
	interests: string[];
	email: string;
	github: string;
	wechatQr: string;
	websiteQrTarget: string;
	websiteQrIsDemo: boolean;
	websites: Website[];
}

// This preview uses editable example copy, not a verified personal biography.
// Leave private contact fields empty until you are ready to publish them.
export const personal: PersonalConfig = {
	name: "Jason",
	role: "全栈开发者",
	techStack: [
		{
			id: "java",
			name: "Java",
			short: "Java",
			category: "后端",
			color: "#ed9c62",
			logo: "/tech/java.svg",
			description: "构建服务端逻辑，让业务想法落地。",
		},
		{
			id: "spring",
			name: "Spring",
			short: "SPR",
			category: "后端",
			color: "#8ad66b",
			logo: "/tech/spring.svg",
			description: "组织应用与服务，连接后端的每一层。",
		},
		{
			id: "vue",
			name: "Vue",
			short: "Vue",
			category: "前端",
			color: "#68deb0",
			logo: "/tech/vue.svg",
			description: "将界面拆成组件，让交互自然发生。",
		},
		{
			id: "javascript",
			name: "JavaScript",
			short: "JS",
			category: "前端",
			color: "#ead66a",
			logo: "/tech/javascript.svg",
			description: "连接数据与行为，赋予页面真实反馈。",
		},
		{
			id: "css",
			name: "CSS",
			short: "CSS",
			category: "前端",
			color: "#a69bea",
			logo: "/tech/css.svg",
			description: "打磨布局、光影与动效，让细节到位。",
		},
	],
	initials: "J.",
	siteName: "Jason's Space",
	headline: "保持好奇，持续折腾。",
	heroLines: ["保持好奇", "持续折腾"],
	intro:
		"从 Java / Spring 的后端逻辑，到 Vue / JavaScript / CSS 的前端体验。用全栈技术把想法变成现实，也记录每一次值得分享的折腾。",
	about:
		"一名喜欢折腾的全栈开发者。用 Java 和 Spring 构建后端，以 Vue、JavaScript 和 CSS 打磨前端。对技术保持好奇，也相信最好的学习，是亲手把一个想法做出来。",
	avatar: "",
	interests: ["开源精神", "数字创造", "终身探索", "生活灵感"],
	email: "",
	github: "",
	wechatQr: "/wechat.jpg",
	websiteQrTarget: "https://mrjackc.github.io/",
	websiteQrIsDemo: false,
	websites: [
		{
			title: "电厂大屏",
			description: "探索三维厂区、设备状态与工艺线路，体验智慧电厂运行大屏。",
			url: "/plant/",
			label: "三维交互 · 演示数据",
			icon: "spark",
			tone: "sage",
		},
		{
			title: "我的博客",
			description: "记录、整理与不定期的灵感更新。",
			url: "/blog/",
			label: "文字与思考",
			icon: "book",
			tone: "sage",
		},
		{
			title: "GitHub",
			description: "逛逛开源世界，发现有趣的项目。",
			url: "https://github.com/explore",
			label: "开源发现 · 示例",
			icon: "github",
			tone: "ink",
		},
		{
			title: "Astro",
			description: "这个小站使用的静态网站框架。",
			url: "https://astro.build/",
			label: "网站工具 · 示例",
			icon: "spark",
			tone: "sand",
		},
		{
			title: "我的收藏夹",
			description: "把实用的网站和灵感收进一个地方。",
			url: "/websites/",
			label: "探索更多",
			icon: "compass",
			tone: "blue",
		},
	],
};
