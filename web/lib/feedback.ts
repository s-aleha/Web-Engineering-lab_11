import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface Feedback {
  id: number;
  name: string;
  message: string;
}

const storePath = path.join(process.cwd(), "data", "feedback.json");

export async function getFeedback(): Promise<Feedback[]> {
  try {
    const raw = await readFile(storePath, "utf8");
    return JSON.parse(raw) as Feedback[];
  } catch (error) {
    // A missing file means no feedback yet. Other errors must not be hidden,
    // or the next save would overwrite the stored messages.
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

// Writes run one after another so two requests cannot overwrite each other.
let writeQueue: Promise<unknown> = Promise.resolve();

export function addFeedback(name: string, message: string): Promise<Feedback> {
  const task = writeQueue.then(async () => {
    const list = await getFeedback();
    // IDs always increase, which the cursor pagination depends on.
    const lastId = list.reduce((max, item) => Math.max(max, item.id), 0);
    const item = { id: Math.max(Date.now(), lastId + 1), name, message };
    list.push(item);
    await writeFile(storePath, JSON.stringify(list, null, 2));
    return item;
  });
  writeQueue = task.catch(() => {});
  return task;
}
