import { useRef, useState, type ClipboardEvent } from "react";
import type { StudioAPI, Task } from "../shared/contracts";
import { Modal, Notice } from "./components";
import { I18nT } from "./i18n";
import AttachmentImages, { isImageAttachment } from "./AttachmentImages";
import { clipboardImageFiles, clipboardImageIssue } from "./clipboard-images";
import { canRecheckDevelopment } from "../shared/development-checks";
export default function SupplementDialog({
  api,
  task,
  onTask,
  report,
  close,
  continueWith,
}: {
  api: StudioAPI;
  task: Task;
  onTask: (task: Task) => void;
  report: (message: string, error?: boolean) => void;
  close: () => void;
  continueWith?: "analyze";
}) {
  const [text, setText] = useState("");
  const [assets, setAssets] = useState<Task["assets"]>([]);
  const recheckDevelopment = canRecheckDevelopment(task);
  const [revisePlan, setRevisePlan] = useState(!recheckDevelopment);
  const [busy, setBusy] = useState(false);
  const pasteLock = useRef(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const resume =
    ["failed", "stopped"].includes(task.status) &&
    task.failure?.checkpointId !== "delivery:push";
  async function upload() {
    setBusy(true);
    try {
      const incoming = await api.importFiles("attachment");
      setAssets((old) => [
        ...old,
        ...incoming.filter((a) => !old.some((b) => a.id === b.id)),
      ]);
    } catch (error) {
      report((error as Error).message, true);
    } finally {
      setBusy(false);
    }
  }
  async function pasteImages(event: ClipboardEvent<HTMLTextAreaElement>) {
    const files = clipboardImageFiles(event.clipboardData.items);
    if (!files.length) return;
    event.preventDefault();
    if (busy || pasteLock.current) return;
    const area = event.currentTarget;
    const pastedText = event.clipboardData.getData("text/plain");
    if (pastedText)
      setText(
        (
          area.value.slice(0, area.selectionStart) +
          pastedText +
          area.value.slice(area.selectionEnd)
        ).slice(0, 8000),
      );
    const issue = clipboardImageIssue(
      files,
      task.assets.length + assets.length,
    );
    if (issue === "batch-limit")
      return report(
        I18nT(
          "每次最多粘贴 10 张截图，单张不超过 20 MB。",
          "Paste up to 10 screenshots at a time, each up to 20 MB.",
        ),
        true,
      );
    if (issue === "task-limit")
      return report(
        I18nT(
          "每个任务最多保留 30 个文件，请先移除不需要的附件。",
          "Each task supports up to 30 files. Remove unused attachments first.",
        ),
        true,
      );
    pasteLock.current = true;
    setBusy(true);
    try {
      for (const file of files) {
        const asset = await api.importImage(
          new Uint8Array(await file.arrayBuffer()),
        );
        setAssets((old) =>
          old.some(
            (item) => item.id === asset.id || item.sha256 === asset.sha256,
          )
            ? old
            : [...old, asset],
        );
      }
      report(
        I18nT(
          `已粘贴 ${files.length} 张截图，可继续补充说明。`,
          `${files.length} screenshot(s) added. Continue adding details.`,
        ),
      );
    } catch (error) {
      report((error as Error).message, true);
    } finally {
      pasteLock.current = false;
      setBusy(false);
      requestAnimationFrame(() => textRef.current?.focus());
    }
  }
  async function save(analyzeAfter = true) {
    if (!text.trim() && !assets.length) {
      report(
        I18nT("请填写补充说明或添加附件。", "Add details or attachments."),
        true,
      );
      return;
    }
    setBusy(true);
    try {
      const updated = await api.taskAction(
        task.id,
        revisePlan ? "supplement" : resume ? "retry" : "supplement",
        {
          supplement: {
            text,
            assetIds: assets.map((a) => a.id),
            revisePlan,
          },
        },
      );
      onTask(updated);
      if ((revisePlan && analyzeAfter) || continueWith === "analyze")
        onTask(await api.taskAction(updated.id, "analyze"));
      if (revisePlan && !analyzeAfter) {
        setText("");
        setAssets([]);
        report(
          I18nT(
            "本次补充已暂存。可以继续补充；全部完成后再统一更新计划与用例。",
            "This addition is staged. Add more, then update the plan and tests once.",
          ),
        );
      } else close();
    } catch (error) {
      report((error as Error).message, true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={I18nT("追加阶段信息", "Add stage context")}
      close={() => !busy && close()}
    >
      <div className="supplement-modal">
        <Notice>
          {I18nT(
            "已有代码、日志和检查点都会保留。涉及新增需求、计划或测试用例时，Studio 会先更新计划和用例并让你重新确认；仅补充日志或截图时可关闭下方选项直接继续。",
            "Existing code, logs, and checkpoints are retained. Requirement, plan, or test changes trigger a revised plan for approval; turn the option off for evidence-only logs or screenshots.",
          )}
        </Notice>
        <label className="field">
          <span>{I18nT("补充说明", "Additional details")}</span>
          <textarea
            ref={textRef}
            autoFocus
            rows={7}
            maxLength={8000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onPaste={(event) => void pasteImages(event)}
          />
          <small className="muted">
            {I18nT(
              "支持 Ctrl+V / ⌘V 直接粘贴截图。",
              "Paste screenshots directly with Ctrl+V / ⌘V.",
            )}
          </small>
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={revisePlan}
            onChange={(event) => setRevisePlan(event.target.checked)}
          />
          <span>
            {I18nT(
              "补充内容涉及需求、开发计划或测试用例，需要更新后重新确认",
              "This changes requirements, implementation plan, or test cases and needs renewed approval",
            )}
          </span>
        </label>
        <button disabled={busy} onClick={() => void upload()}>
          {I18nT("添加截图、日志或文本", "Attach screenshots, logs, or text")}
        </button>
        <AttachmentImages
          assets={assets}
          api={api}
          report={report}
          remove={(id) => setAssets((old) => old.filter((a) => a.id !== id))}
        />
        <ul className="supplement-assets">
          {assets
            .filter((asset) => !isImageAttachment(asset))
            .map((a) => (
              <li key={a.id}>
                {a.name}
                <button
                  disabled={busy}
                  onClick={() =>
                    setAssets((old) => old.filter((b) => b.id !== a.id))
                  }
                >
                  {I18nT("移除", "Remove")}
                </button>
              </li>
            ))}
        </ul>
        <div className="modal-actions">
          <button disabled={busy} onClick={close}>
            {I18nT("取消", "Cancel")}
          </button>
          {revisePlan && (
            <button disabled={busy} onClick={() => void save(false)}>
              {I18nT("暂存并继续补充", "Stage and keep adding")}
            </button>
          )}
          <button
            className="primary"
            disabled={busy}
            onClick={() => void save(true)}
          >
            {revisePlan
              ? I18nT(
                  "补充完成，更新计划与用例",
                  "Finish additions and revise plan/tests",
                )
              : continueWith === "analyze"
                ? I18nT("保存补充并继续分析", "Save and continue analysis")
                : resume && recheckDevelopment
                  ? I18nT(
                      "保存补充并重跑开发检查",
                      "Save and rerun development checks",
                    )
                  : resume
                  ? I18nT(
                      "保存补充并继续当前阶段",
                      "Save and resume current stage",
                    )
                  : I18nT("保存补充信息", "Save additional context")}
          </button>
        </div>
      </div>
    </Modal>
  );
}
