const disposers: (() => void)[] = [];

function initRequestLab(
	host: HTMLElement,
	controller: AbortController,
	setRunCleanup: (cleanup: () => void) => void,
) {
	const { signal } = controller;
	const lab = host.querySelector<HTMLElement>("[data-request-lab]");
	const fallback = host.querySelector<HTMLElement>(".trace-noscript");
	if (!lab) return;

	const nodes = [...lab.querySelectorAll<HTMLButtonElement>("[data-flow-node]")];
	const entries = [...lab.querySelectorAll<HTMLElement>("[data-trace-entry]")];
	const wires = [...lab.querySelectorAll<SVGPathElement>("[data-trace-wire]")];
	const packets = [...lab.querySelectorAll<SVGPathElement>("[data-trace-packet]")];
	const laneTags = [...lab.querySelectorAll<HTMLElement>("[data-lane-tag]")];
	const laneResLabel = lab.querySelector<HTMLElement>("[data-lane-res-label]");
	const steppers = [...lab.querySelectorAll<HTMLElement>("[data-stepper]")];
	const scenarioButtons = [...lab.querySelectorAll<HTMLButtonElement>("[data-scenario-option]")];
	const form = lab.querySelector<HTMLFormElement>("[data-request-form]");
	const titleInput = lab.querySelector<HTMLInputElement>("[data-request-title]");
	const traceRequest = lab.querySelector<HTMLElement>("[data-trace-request-body]");
	const traceResponse = lab.querySelector<HTMLElement>("[data-trace-response-body]");
	const inspectorTitle = lab.querySelector<HTMLElement>("[data-trace-stage-title]");
	const inspectorLocation = lab.querySelector<HTMLElement>("[data-trace-location]");
	const inspectorDescription = lab.querySelector<HTMLElement>("[data-trace-description]");
	const inspectorCode = lab.querySelector<HTMLElement>("[data-trace-code]");
	const inspectorStagePill = lab.querySelector<HTMLElement>("[data-trace-stage-pill]");
	const traceId = lab.querySelector<HTMLElement>("[data-trace-id]");
	const statusCode = lab.querySelector<HTMLElement>("[data-trace-status-code]");
	const requestState = lab.querySelector<HTMLElement>("[data-trace-request-state]");
	const responseState = lab.querySelector<HTMLElement>("[data-trace-response-state]");
	const status = lab.querySelector<HTMLElement>("[data-flow-status]");
	const send = lab.querySelector<HTMLButtonElement>("[data-request-send]");
	const livePreview = lab.querySelector<HTMLElement>("[data-live-ui-preview]");
	const livePreviewText = lab.querySelector<HTMLElement>("[data-live-ui-text]");

	if (!form || !titleInput || !traceRequest || !traceResponse) return;

	const stageLabels = ["STAGE 01 / VUE", "STAGE 02 / SPRING", "STAGE 03 / JAVA", "STAGE 04 / VUE"];
	let timer: ReturnType<typeof setTimeout> | undefined;
	let sequence = 0;
	let runCount = 0;
	let running = false;
	let composing = false;
	let currentScenario: "success" | "validation" | "rejection" = "success";
	let responseText = "// 点击「发射请求」观察本地模拟响应";

	const setScenario = (next: "success" | "validation" | "rejection") => {
		currentScenario = next;
		host.dataset.flowScenario = next;
		for (const btn of scenarioButtons) {
			btn.setAttribute("aria-pressed", String(btn.dataset.scenarioOption === next));
		}
	};

	const setResult = (result: string) => {
		host.dataset.flowResult = result;
		traceResponse.dataset.traceResult = result;
		if (statusCode) statusCode.dataset.statusTone = result;
		if (livePreview) livePreview.dataset.previewState = result;
	};

	const setStatus = (message: string) => {
		if (status) status.textContent = message;
	};

	const bodyText = () => JSON.stringify({ title: titleInput.value }, null, 2);
	const commentBody = () =>
		bodyText()
			.split("\n")
			.map((line) => `// ${line}`)
			.join("\n");

	const stageCode = (index: number) => {
		const node = nodes[index];
		let code = node?.dataset.flowCode || "";
		const sampleTitle = JSON.stringify("打磨个人空间");
		const currentTitle = JSON.stringify(titleInput.value);
		code = code.split(sampleTitle).join(currentTitle);
		if (index === 1 || index === 2) return `${code}\n\n// 本次模拟请求体：\n${commentBody()}`;
		if (index === 3 && !responseText.startsWith("//")) {
			const response = responseText
				.split("\n")
				.map((line) => `// ${line}`)
				.join("\n");
			return `// 本地追踪响应\n${response}\n\n// Vue 根据响应刷新界面卡片`;
		}
		return code;
	};

	const updateRequest = () => {
		const body = bodyText();
		if (!running) traceRequest.textContent = body;
		if (inspectorCode) inspectorCode.textContent = stageCode(Number(host.dataset.flowStep || 0));
	};

	const selectStage = (index: number) => {
		for (const [stageIndex, node] of nodes.entries())
			node.setAttribute("aria-pressed", String(stageIndex === index));
		const node = nodes[index];
		if (!node) return;
		if (inspectorTitle) inspectorTitle.textContent = node.dataset.flowTitle || "";
		if (inspectorLocation) inspectorLocation.textContent = node.dataset.flowLocation || "";
		if (inspectorDescription) inspectorDescription.textContent = node.dataset.flowDescription || "";
		if (inspectorStagePill) inspectorStagePill.textContent = stageLabels[index] || "";
		if (inspectorCode) inspectorCode.textContent = stageCode(index);
		host.dataset.flowStep = String(index);
	};

	const syncBadgesAndSteppers = () => {
		for (const [idx, entry] of entries.entries()) {
			const state = entry.dataset.traceState || "idle";
			const badge = lab.querySelector<HTMLElement>(`[data-node-badge="${idx}"]`);
			if (badge) {
				badge.textContent =
					state === "active"
						? "RUN"
						: state === "complete"
							? "OK"
							: state === "skipped"
								? "SKIP"
								: state === "error"
									? "ERR"
									: state === "cancelled"
										? "STOP"
										: `0${idx + 1}`;
			}
			const chip = steppers[idx];
			if (chip) chip.dataset.stepState = state;
		}
	};

	const clearTravel = () => {
		for (const wire of wires) wire.classList.remove("is-active");
		for (const packet of packets) packet.classList.remove("is-travelling");
		for (const tag of laneTags) tag.classList.remove("is-active");
		lab.classList.remove("trace-is-running");
	};

	const stop = () => {
		const wasRunning = running;
		sequence++;
		if (timer) clearTimeout(timer);
		timer = undefined;
		running = false;
		host.dataset.flowRunning = "false";
		if (wasRunning) {
			responseText = "// 追踪已取消";
			traceResponse.textContent = responseText;
			for (const entry of entries) {
				if (entry.dataset.traceState === "active") entry.dataset.traceState = "cancelled";
			}
			if (responseState) responseState.textContent = "CANCELLED";
			if (statusCode) statusCode.textContent = "追踪已取消";
			if (requestState) requestState.textContent = "CANCELLED";
			if (livePreviewText) livePreviewText.textContent = "演示已暂停，可随时重新发射";
			setResult("cancelled");
			syncBadgesAndSteppers();
		}
		if (send) send.disabled = false;
		clearTravel();
	};
	setRunCleanup(stop);

	const clearHistory = () => {
		for (const node of nodes) node.classList.remove("is-complete");
		for (const entry of entries) {
			entry.dataset.traceState = "idle";
			entry.dataset.traceVisited = "false";
		}
		for (const wire of wires) wire.classList.remove("is-complete", "is-warn", "is-err");
		for (const packet of packets) packet.classList.remove("is-warn", "is-err");
		for (const tag of laneTags) tag.classList.remove("is-complete", "is-warn", "is-err");
		if (laneResLabel) laneResLabel.textContent = "HTTP RESPONSE";
		clearTravel();
		syncBadgesAndSteppers();
	};

	const clearResult = () => {
		responseText = "// 点击「发射请求」观察本地模拟响应";
		traceResponse.textContent = responseText;
		setResult("ready");
		if (responseState) responseState.textContent = "WAITING";
		if (statusCode) statusCode.textContent = "等待请求";
		if (requestState) requestState.textContent = "READY";
		if (traceId) traceId.textContent = "TRACE · READY";
		if (livePreviewText) livePreviewText.textContent = "等待响应渲染界面卡片…";
		updateRequest();
	};

	const reset = (resetEditor = false) => {
		stop();
		clearHistory();
		if (resetEditor) {
			setScenario("success");
			titleInput.value = "打磨个人空间";
		}
		clearResult();
		selectStage(0);
		setStatus("输入想法标题或切换场景，点击「发射请求」观察前后端双向流转。");
	};

	const composeEdit = () => {
		if (running) stop();
		clearHistory();
		clearResult();
		setStatus("请求内容已更新 · 点击「发射请求」或按 Enter 开始本地追踪。");
	};

	const finishResponse = (
		body: unknown,
		code: number,
		label: string,
		result: string,
		uiPreview: string,
	) => {
		responseText = JSON.stringify(body, null, 2);
		traceResponse.textContent = responseText;
		setResult(result);
		if (responseState) responseState.textContent = `${code} ${label}`;
		if (statusCode) statusCode.textContent = `${code} · ${label}`;
		if (livePreviewText) livePreviewText.textContent = uiPreview;
	};

	const trace = (
		indices: number[],
		segments: number[],
		outcome: {
			body: unknown;
			code: number;
			label: string;
			message: string;
			result: "success" | "validation" | "rejection";
			uiPreview: string;
		},
	) => {
		stop();
		clearHistory();
		runCount++;
		host.dataset.flowSequence = String(runCount);
		const runId = sequence;
		running = true;
		host.dataset.flowRunning = "true";
		setResult("pending");
		responseText = "// 请求正在全栈链路中流转…";
		traceResponse.textContent = responseText;
		if (responseState) responseState.textContent = "IN FLIGHT";
		if (statusCode) statusCode.textContent = "IN FLIGHT";
		if (requestState) requestState.textContent = "POST";
		if (traceId) traceId.textContent = `TRACE #${String(runCount).padStart(3, "0")}`;
		if (livePreviewText) livePreviewText.textContent = "请求正在传输中…";
		if (laneResLabel) {
			laneResLabel.textContent =
				outcome.result === "validation"
					? "HTTP RESPONSE"
					: outcome.result === "rejection"
						? "422 业务规则拒绝"
						: "201 Created · 返回结果";
		}
		if (send) send.disabled = true;

		const toneClass =
			outcome.result === "validation"
				? "is-warn"
				: outcome.result === "rejection"
					? "is-err"
					: "";

		const visit = (cursor: number) => {
			if (runId !== sequence || !host.isConnected) return;
			const index = indices[cursor];
			const entry = entries[index];
			if (entry) {
				entry.dataset.traceState = "active";
				entry.dataset.traceVisited = "true";
			}
			selectStage(index);
			const node = nodes[index];
			setStatus(
				`正在经过 ${node.dataset.flowTitle || "请求阶段"} · ${node.dataset.flowLocation || ""}`,
			);
			clearTravel();

			if (cursor > 0) {
				const previousIndex = indices[cursor - 1];
				nodes[previousIndex].classList.add("is-complete");
				if (entries[previousIndex]) {
					entries[previousIndex].dataset.traceState =
						(outcome.result === "validation" && previousIndex === 1) ||
						(outcome.result === "rejection" && previousIndex === 2)
							? "error"
							: "complete";
				}
				const completedSegment = segments[cursor - 1];
				if (completedSegment !== undefined) {
					wires[completedSegment]?.classList.add("is-complete");
					laneTags[completedSegment]?.classList.add("is-complete");
					if (toneClass && (completedSegment === 2 || completedSegment === 3)) {
						wires[completedSegment]?.classList.add(toneClass);
						laneTags[completedSegment]?.classList.add(toneClass);
					}
				}
			}

			const segment = segments[cursor];
			if (segment !== undefined) {
				const wire = wires[segment];
				const packet = packets[segment];
				const tag = laneTags[segment];
				wire?.classList.add("is-active");
				tag?.classList.add("is-active");
				if (toneClass && (segment === 2 || segment === 3)) {
					wire?.classList.add(toneClass);
					packet?.classList.add(toneClass);
					tag?.classList.add(toneClass);
				}
				if (packet) {
					// Restart stroke-dashoffset travel cleanly on every hop
					packet.classList.remove("is-travelling");
					void packet.getBoundingClientRect();
					packet.classList.add("is-travelling");
				}
				lab.classList.add("trace-is-running");
			}

			if (index === 3) {
				finishResponse(
					outcome.body,
					outcome.code,
					outcome.label,
					outcome.result,
					outcome.uiPreview,
				);
				if (requestState) requestState.textContent = "SENT";
				selectStage(index);
				node.classList.add("is-complete");
				if (entry) {
					entry.dataset.traceState = outcome.result === "success" ? "complete" : "error";
				}
				for (const [entryIndex, traceEntry] of entries.entries()) {
					if (!indices.includes(entryIndex)) traceEntry.dataset.traceState = "skipped";
				}
				syncBadgesAndSteppers();
				running = false;
				host.dataset.flowRunning = "false";
				if (send) send.disabled = false;
				setStatus(outcome.message);
				return;
			}

			syncBadgesAndSteppers();
			timer = setTimeout(() => visit(cursor + 1), 740);
		};
		visit(0);
	};

	const submit = () => {
		const title = titleInput.value.trim();
		traceRequest.textContent = JSON.stringify({ title: titleInput.value }, null, 2);
		if (!title) {
			setScenario("validation");
			// Segment 0 (Vue->Spring) then Segment 3 (Spring short-circuit curved bounce -> Vue!)
			trace([0, 1, 3], [0, 3], {
				body: { status: 400, error: "Bad Request", message: "title 不能为空" },
				code: 400,
				label: "VALIDATION",
				message: "400 校验拦截 · Spring 直接短路返回，Java 业务层未被调用。",
				result: "validation",
				uiPreview: "400 提示：标题不能为空，请补充后重试",
			});
			return;
		}
		if (currentScenario === "rejection") {
			trace([0, 1, 2, 3], [0, 1, 2], {
				body: { code: "IDEA_REJECTED", message: "此标题被当前示例业务规则拒绝。" },
				code: 422,
				label: "REJECTED",
				message: "422 业务规则拒绝 · Java 领域校验返回错误至 Vue 界面。",
				result: "rejection",
				uiPreview: `422 业务拒绝：「${title}」未通过规则校验`,
			});
			return;
		}
		setScenario("success");
		trace([0, 1, 2, 3], [0, 1, 2], {
			body: { id: "local-preview", title, state: "待探索" },
			code: 201,
			label: "CREATED",
			message: "201 Created · 本地示例结果已返回并渲染至 Vue 卡片。",
			result: "success",
			uiPreview: `✓ 已创建：「${title}」 · 状态：待探索`,
		});
	};

	const presets: Record<"success" | "validation" | "rejection", string> = {
		success: "打磨个人空间",
		validation: "",
		rejection: "请拒绝此灵感",
	};

	for (const btn of scenarioButtons) {
		btn.addEventListener(
			"click",
			() => {
				const value = btn.dataset.scenarioOption as
					| "success"
					| "validation"
					| "rejection"
					| undefined;
				if (!value) return;
				setScenario(value);
				titleInput.value = presets[value];
				composeEdit();
			},
			{ signal },
		);
	}

	const onSubmit = (event: SubmitEvent) => {
		event.preventDefault();
		if (!composing) submit();
	};
	const onEdit = () => {
		const trimmed = titleInput.value.trim();
		if (!trimmed && currentScenario !== "validation") setScenario("validation");
		else if (trimmed && currentScenario === "validation") setScenario("success");
		updateRequest();
		composeEdit();
	};
	const onNode = (event: Event) => {
		const button = event.currentTarget as HTMLButtonElement;
		const index = Number(button.dataset.flowNode);
		if (running) {
			stop();
			setStatus("追踪已暂停 · 正在检视所选层级；点击「发射请求」可重新运行。");
		} else setStatus(`正在检视：${button.dataset.flowTitle || "处理阶段"}`);
		selectStage(index);
	};

	form.addEventListener("submit", onSubmit, { signal });
	titleInput.addEventListener("input", onEdit, { signal });
	titleInput.addEventListener(
		"compositionstart",
		() => {
			composing = true;
		},
		{ signal },
	);
	titleInput.addEventListener(
		"compositionend",
		() => {
			composing = false;
			updateRequest();
		},
		{ signal },
	);
	for (const node of nodes) node.addEventListener("click", onNode, { signal });
	for (const button of lab.querySelectorAll<HTMLButtonElement>("[data-request-reset]"))
		button.addEventListener("click", () => reset(true), { signal });

	const onHidden = () => {
		if (document.hidden && running) {
			stop();
			setStatus("标签页隐藏，追踪已暂停。返回后可重新发射。");
		}
	};
	document.addEventListener("visibilitychange", onHidden, { signal });

	host.dataset.flowRunning = "false";
	host.dataset.flowStep = "0";
	host.dataset.flowResult = "ready";
	setScenario("success");
	lab.hidden = false;
	if (fallback) fallback.hidden = true;
	updateRequest();
	selectStage(0);
	syncBadgesAndSteppers();
	setStatus("输入想法标题或切换场景，点击「发射请求」观察前后端双向流转。");
}

function initFrontendFlow(host: HTMLElement, controller: AbortController) {
	const { signal } = controller;
	const nodes = [...host.querySelectorAll<HTMLButtonElement>("[data-flow-node]")];
	const panels = [...host.querySelectorAll<HTMLElement>("[data-flow-panel]")];
	const paths = [...host.querySelectorAll<SVGElement>("[data-flow-connector]")];
	const controls = host.querySelector<HTMLElement>("[data-flow-controls]");
	const run = host.querySelector<HTMLButtonElement>("[data-flow-run]");
	const status = host.querySelector<HTMLElement>("[data-flow-status]");
	let timer: ReturnType<typeof setTimeout> | undefined;
	let sequence = 0;
	let running = false;
	const setStatus = (message: string) => {
		if (status) status.textContent = message;
	};
	const select = (index: number) => {
		nodes.forEach((node, i) => {
			node.setAttribute("aria-pressed", String(i === index));
		});
		panels.forEach((panel, i) => {
			panel.hidden = i !== index;
		});
		host.dataset.flowStep = String(index);
	};
	const stop = () => {
		sequence++;
		if (timer) clearTimeout(timer);
		timer = undefined;
		running = false;
		host.dataset.flowRunning = "false";
		paths.forEach((path) => {
			path.classList.remove("is-travelling");
		});
	};
	const reset = () => {
		stop();
		nodes.forEach((node) => {
			node.classList.remove("is-complete");
		});
		paths.forEach((path) => {
			path.classList.remove("is-complete");
		});
		select(0);
		if (run) run.textContent = "运行一次演示 →";
		setStatus("点击节点查看说明，或运行完整流程。");
	};
	const start = () => {
		reset();
		running = true;
		host.dataset.flowRunning = "true";
		if (run) run.textContent = "重新演示 ↺";
		const current = sequence;
		const step = (index: number) => {
			if (current !== sequence) return;
			select(index);
			setStatus(
				`步骤 ${index + 1} / ${nodes.length}：${nodes[index].querySelector("strong")?.textContent || ""}`,
			);
			if (index > 0) paths[index - 1].classList.remove("is-travelling");
			if (index === nodes.length - 1) {
				nodes[index].classList.add("is-complete");
				running = false;
				host.dataset.flowRunning = "false";
				setStatus(host.dataset.result || "演示完成。");
				return;
			}
			nodes[index].classList.add("is-complete");
			paths[index].classList.add("is-complete");
			paths[index].classList.add("is-travelling");
			timer = setTimeout(() => step(index + 1), 1000);
		};
		step(0);
	};
	if (controls) controls.hidden = false;
	for (const [index, node] of nodes.entries())
		node.addEventListener(
			"click",
			() => {
				stop();
				select(index);
				setStatus(`正在查看：${node.querySelector("strong")?.textContent || ""}`);
			},
			{ signal },
		);
	run?.addEventListener("click", start, { signal });
	host.querySelector("[data-flow-reset]")?.addEventListener("click", reset, { signal });
	const onHidden = () => {
		if (document.hidden && running) {
			stop();
			setStatus("演示已暂停，可重新运行。");
		}
	};
	document.addEventListener("visibilitychange", onHidden, { signal });
	reset();
	return () => {
		if (timer) clearTimeout(timer);
		controller.abort();
	};
}

for (const host of document.querySelectorAll<HTMLElement>("[data-architecture]")) {
	const controller = new AbortController();
	let runCleanup = () => {};
	let observer: MutationObserver | undefined;
	let disposed = false;
	const dispose = () => {
		if (disposed) return;
		disposed = true;
		runCleanup();
		controller.abort();
		observer?.disconnect();
	};
	if (host.dataset.architectureId === "fullstack" && host.dataset.interactiveRequestLab === "true")
		initRequestLab(host, controller, (cleanup) => {
			runCleanup = cleanup;
		});
	else runCleanup = initFrontendFlow(host, controller);
	observer = new MutationObserver(() => {
		if (!host.isConnected) dispose();
	});
	observer.observe(document.body, { childList: true, subtree: true });
	window.addEventListener("pagehide", dispose, { signal: controller.signal });
	disposers.push(dispose);
}
if (import.meta.hot)
	import.meta.hot.dispose(() =>
		disposers.forEach((dispose) => {
			dispose();
		}),
	);
