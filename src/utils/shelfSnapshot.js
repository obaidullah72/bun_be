export function buildShelfSnapshot(shelf) {
  if (!shelf) {
    return { shelfNameSnapshot: "", shelfPointSnapshot: "" };
  }

  const parts = [shelf.rackNumber, shelf.rowNumber, shelf.pointName].filter(Boolean);
  return {
    shelfNameSnapshot: shelf.shelfName || "",
    shelfPointSnapshot: parts.join(" - ")
  };
}
