// 时间线保存在应用私有存储（OPFS）里；存储不可用时只保存在内存中。
import { createTimeline, serialize, deserialize } from './timeline.js';

const FILE = 'timeline.json';

async function root() {
  if (typeof navigator === 'undefined' || !navigator.storage || !navigator.storage.getDirectory) return null;
  return navigator.storage.getDirectory();
}

export async function loadTimeline() {
  try {
    const dir = await root();
    if (!dir) return createTimeline();
    const handle = await dir.getFileHandle(FILE, { create: false });
    const file = await handle.getFile();
    const text = new TextDecoder().decode(await file.arrayBuffer());
    return deserialize(text);
  } catch (e) {
    return createTimeline();
  }
}

export async function saveTimeline(timeline) {
  try {
    const dir = await root();
    if (!dir) return false;
    const handle = await dir.getFileHandle(FILE, { create: true });
    const writer = await handle.createWritable();
    await writer.write(serialize(timeline));
    await writer.close();
    return true;
  } catch (e) {
    return false;
  }
}
