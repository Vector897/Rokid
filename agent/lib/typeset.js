// 中文排版：渲染引擎不处理中文标点的断行规则（实测词连接符 U+2060 无效，
// 换行符会被当成空格，样式也不支持 white-space），句末标点会被折到下一行开头。
// 这里按屏幕宽度预先算好每一行，页面把每行放进单独的 <text> 元素显示：
//   - 句末标点不能出现在行首：遇到时把上一行最后一个字一起移到下一行；
//   - 左括号、左引号不能留在行尾；
//   - 连续的英文、数字（如 120、AED、5–8）不拆开。
// 宽度按字号估算：中文和全角符号 1 个字宽，英文数字 0.62，空格 0.34，偏保守，
// 宁可每行少放一点，也不让引擎再自动折一次。

export const NO_BREAK_BEFORE = '，。、；：？！）》」』”’…%';
export const NO_BREAK_AFTER = '（《「『“‘';

// 通用步骤页正文：字号 22px，内容宽 480 - 2×28 = 424px。
export const STEP_TEXT = { fontPx: 22, widthPx: 424 };

const ASCII_RUN = /[A-Za-z0-9.+\-–/%:]/;

export function charWidth(ch) {
  if (ch === ' ') return 0.34;
  const code = ch.codePointAt(0);
  if (code < 0x80) return 0.62;
  return 1;
}

function tokenize(text) {
  const tokens = [];
  let run = '';
  for (const ch of String(text)) {
    if (ASCII_RUN.test(ch)) {
      run += ch;
      continue;
    }
    if (run) {
      tokens.push(run);
      run = '';
    }
    tokens.push(ch);
  }
  if (run) tokens.push(run);
  return tokens;
}

const widthOf = (token) => [...token].reduce((sum, ch) => sum + charWidth(ch), 0);

export function wrapLines(text, { fontPx, widthPx } = STEP_TEXT) {
  if (!text) return [];
  const capacity = widthPx / fontPx;
  const lines = [];
  let line = [];
  let width = 0;
  for (const token of tokenize(text)) {
    const w = widthOf(token);
    if (line.length > 0 && width + w > capacity) {
      let carry = [];
      // 句末标点不放行首：把上一行最后一个字带下来。
      if (NO_BREAK_BEFORE.includes(token) && line.length > 1) carry = [line.pop()];
      // 左括号不留行尾。
      while (line.length > 1 && NO_BREAK_AFTER.includes(line[line.length - 1])) carry.unshift(line.pop());
      lines.push(line.join(''));
      line = carry;
      width = carry.reduce((sum, t) => sum + widthOf(t), 0);
    }
    line.push(token);
    width += w;
  }
  if (line.length) lines.push(line.join(''));
  return lines.map((l) => l.trim()).filter(Boolean);
}

// CPR 页说明文字：字号 16px，内容宽 424px。
export const CPR_TEXT = { fontPx: 16, widthPx: 424 };

// 带示意图的步骤页：左边图 136px，右边正文字号 20px，宽约 270px。
export const STEP_TEXT_WITH_IMAGE = { fontPx: 20, widthPx: 270 };
