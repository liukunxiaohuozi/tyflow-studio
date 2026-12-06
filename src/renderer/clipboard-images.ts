type ClipboardItemLike = Pick<DataTransferItem, "kind" | "type" | "getAsFile">;

export function clipboardImageFiles(
  items: ArrayLike<ClipboardItemLike> | ClipboardItemLike[],
) {
  return Array.from(items)
    .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
    .map((item) => item.getAsFile())
    .filter((file): file is File => Boolean(file));
}

export function clipboardImageIssue(files: File[], existingCount: number) {
  if (files.length > 10 || files.some((file) => file.size > 20 * 1024 * 1024))
    return "batch-limit" as const;
  if (existingCount + files.length > 30) return "task-limit" as const;
  return undefined;
}
