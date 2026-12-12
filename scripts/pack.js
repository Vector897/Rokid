// 打包眼镜安装包：在临时目录里用 configuration.local.js（本机地址和口令）替换模板，再调用 aix pack。
// 用法：node scripts/pack.js [输出文件，默认 first-aid.aix]
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const agent = fileURLToPath(new URL('../agent/', import.meta.url));
const local = path.join(agent, 'configuration.local.js');
if (!existsSync(local)) {
  console.error('缺少 agent/configuration.local.js：先从 agent/configuration.js 复制，填好 backendURL 和口令。');
  process.exit(1);
}
const output = path.resolve(process.argv[2] || 'first-aid.aix');
const stage = await mkdtemp(path.join(tmpdir(), 'first-aid-'));
try {
  await cp(agent, stage, { recursive: true, filter: (src) => !src.endsWith('configuration.local.js') });
  await copyFile(local, path.join(stage, 'configuration.js'));
  const aixId = fileURLToPath(new URL('../.aix/', import.meta.url));
  if (existsSync(aixId)) await cp(aixId, path.join(stage, '.aix'), { recursive: true });
  execFileSync('aix', ['pack', stage, '-o', output, '-O'], { stdio: 'inherit', shell: process.platform === 'win32' });
  console.log(`已生成 ${output}`);
} finally {
  await rm(stage, { recursive: true, force: true });
}
