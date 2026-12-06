import {
  clipboardImageFiles,
  clipboardImageIssue,
} from "../src/renderer/clipboard-images";

test("extracts only real image files from clipboard items", () => {
  const image = { name: "shot.png", size: 12 } as File;
  expect(
    clipboardImageFiles([
      { kind: "string", type: "text/plain", getAsFile: () => null },
      { kind: "file", type: "application/pdf", getAsFile: () => null },
      { kind: "file", type: "image/png", getAsFile: () => image },
      { kind: "file", type: "image/jpeg", getAsFile: () => null },
    ]),
  ).toEqual([image]);
});

test("enforces clipboard image batch, size and task limits", () => {
  const files = (count: number, size = 1) =>
    Array.from({ length: count }, () => ({ size }) as File);
  expect(clipboardImageIssue(files(11), 0)).toBe("batch-limit");
  expect(clipboardImageIssue(files(1, 20 * 1024 * 1024 + 1), 0)).toBe(
    "batch-limit",
  );
  expect(clipboardImageIssue(files(2), 29)).toBe("task-limit");
  expect(clipboardImageIssue(files(2), 10)).toBeUndefined();
});
