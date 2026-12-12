"""把 agent/assets/guides/*.svg 的线条转成 Lottie，并给需要动的部分加关键帧。

用法：python scripts/build-lottie.py
输出：agent/assets/lottie/<示意图名>.json，以及反馈动画 check.json、sending.json。
只支持本项目 SVG 用到的子集：path（M L H V Q Z，绝对坐标）、rect、circle、ellipse。
"""
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GUIDES = ROOT / 'agent' / 'assets' / 'guides'
OUT = ROOT / 'agent' / 'assets' / 'lottie'
GREEN = [0.251, 1, 0.369, 1]
FR = 30
NS = '{http://www.w3.org/2000/svg}'


# ---------- 基础构件 ----------
def ease(n=1):
    return {'i': {'x': [0.4] * n, 'y': [1] * n}, 'o': {'x': [0.6] * n, 'y': [0] * n}}


def anim(frames, n):
    """frames: [(t, value), ...]，value 为数字或列表。最后一帧不带缓动。"""
    out = []
    for k, (t, v) in enumerate(frames):
        v = v if isinstance(v, list) else [v]
        item = {'t': t, 's': v}
        if k < len(frames) - 1:
            item.update(ease(n))
        out.append(item)
    return {'a': 1, 'k': out}


def static(v):
    return {'a': 0, 'k': v}


def transform():
    return {'ty': 'tr', 'p': static([0, 0]), 'a': static([0, 0]), 's': static([100, 100]),
            'r': static(0), 'o': static(100), 'sk': static(0), 'sa': static(0)}


def stroke(width=3, dash=None):
    st = {'ty': 'st', 'c': static(GREEN), 'o': static(100), 'w': static(width), 'lc': 2, 'lj': 2, 'ml': 4}
    if dash:
        st['d'] = [{'n': 'd', 'nm': 'dash', 'v': static(dash[0])}, {'n': 'g', 'nm': 'gap', 'v': static(dash[1])}]
    return st


def fill():
    return {'ty': 'fl', 'c': static(GREEN), 'o': static(100), 'r': 1}


def group(items, name='g'):
    return {'ty': 'gr', 'nm': name, 'it': items + [transform()]}


def layer(ind, name, shapes, op, p=None, o=None, s=None, r=None, a=None):
    ks = {
        'o': o or static(100),
        'r': r or static(0),
        'p': p or static([0, 0, 0]),
        'a': a or static([0, 0, 0]),
        's': s or static([100, 100, 100]),
    }
    return {'ddd': 0, 'ind': ind, 'ty': 4, 'nm': name, 'sr': 1, 'ks': ks, 'ao': 0,
            'shapes': shapes, 'ip': 0, 'op': op, 'st': 0, 'bm': 0}


def doc(name, layers, op):
    for l in layers:
        l['op'] = op
    return {'v': '5.7.4', 'fr': FR, 'ip': 0, 'op': op, 'w': 120, 'h': 120, 'nm': name,
            'ddd': 0, 'assets': [], 'layers': layers}


# ---------- SVG 转换 ----------
def path_shapes(d):
    tokens = re.findall(r'[MLHVQZ]|-?\d*\.?\d+', d)
    subpaths, cur, closed = [], None, False
    pos = (0.0, 0.0)
    i = 0

    def num():
        nonlocal i
        v = float(tokens[i])
        i += 1
        return v

    cmd = None
    while i < len(tokens):
        t = tokens[i]
        if re.match(r'[MLHVQZ]', t):
            cmd = t
            i += 1
            if cmd == 'Z':
                if cur:
                    subpaths.append((cur, True))
                cur = None
                continue
        if cmd == 'M':
            if cur:
                subpaths.append((cur, False))
            pos = (num(), num())
            cur = {'v': [list(pos)], 'i': [[0, 0]], 'o': [[0, 0]]}
            cmd = 'L'
        elif cmd in 'LHV':
            if cmd == 'L':
                pos = (num(), num())
            elif cmd == 'H':
                pos = (num(), pos[1])
            else:
                pos = (pos[0], num())
            cur['v'].append(list(pos)); cur['i'].append([0, 0]); cur['o'].append([0, 0])
        elif cmd == 'Q':
            qx, qy, x, y = num(), num(), num(), num()
            p0 = pos
            c1 = (p0[0] + 2 / 3 * (qx - p0[0]), p0[1] + 2 / 3 * (qy - p0[1]))
            c2 = (x + 2 / 3 * (qx - x), y + 2 / 3 * (qy - y))
            cur['o'][-1] = [c1[0] - p0[0], c1[1] - p0[1]]
            cur['v'].append([x, y]); cur['i'].append([c2[0] - x, c2[1] - y]); cur['o'].append([0, 0])
            pos = (x, y)
    if cur:
        subpaths.append((cur, False))
    out = []
    for sp, c in subpaths:
        if c and len(sp['v']) > 1 and sp['v'][0] == sp['v'][-1]:
            sp['i'][0] = sp['i'][-1]
            for key in 'vio':
                sp[key].pop()
        out.append({'ty': 'sh', 'ks': static({'i': sp['i'], 'o': sp['o'], 'v': sp['v'], 'c': c})})
    return out


def element_group(el, idx):
    tag = el.tag.replace(NS, '')
    width = float(el.get('stroke-width', 3))
    dash = el.get('stroke-dasharray')
    dash = [float(x) for x in dash.split()] if dash else None
    shapes = []
    if tag == 'path':
        shapes = path_shapes(el.get('d'))
    elif tag == 'rect':
        x, y, w, h = (float(el.get(k)) for k in ('x', 'y', 'width', 'height'))
        shapes = [{'ty': 'rc', 'd': 1, 'p': static([x + w / 2, y + h / 2]), 's': static([w, h]), 'r': static(float(el.get('rx', 0)))}]
    elif tag in ('circle', 'ellipse'):
        cx, cy = float(el.get('cx')), float(el.get('cy'))
        rx = float(el.get('r') or el.get('rx'))
        ry = float(el.get('r') or el.get('ry'))
        shapes = [{'ty': 'el', 'd': 1, 'p': static([cx, cy]), 's': static([rx * 2, ry * 2])}]
    items = shapes + [stroke(width, dash)]
    if el.get('fill') and el.get('fill') != 'none':
        items.append(fill())
    # 每个元素单独成组，避免相邻图形被连成一条线。
    return group(items, f'e{idx}')


def svg_elements(name):
    tree = ET.parse(GUIDES / f'{name}.svg')
    g = tree.getroot().find(f'{NS}g')
    return list(g)


def svg_layer(name, ind, pick=None, **kw):
    els = svg_elements(name)
    chosen = [e for k, e in enumerate(els) if pick is None or k in pick]
    return layer(ind, f'{name}-{ind}', [element_group(e, k) for k, e in enumerate(chosen)], 0, **kw)


def rest(name, moving):
    return [k for k in range(len(svg_elements(name))) if k not in moving]


# ---------- 各示意图的动画 ----------
def bob(dy, period, beats=1):
    """上下点按：period 帧内完成 beats 次。"""
    frames, step = [], period / beats
    for b in range(beats):
        t0 = round(b * step)
        frames += [(t0, [0, 0, 0]), (round(t0 + step * 0.35), [0, dy, 0]), (round(t0 + step * 0.7), [0, 0, 0])]
    frames.append((period, [0, 0, 0]))
    return anim(frames, 3)


def pulse_opacity(period, low=25, delay=0):
    f = [(0, low), (min(period, delay + round(period * 0.3)), 100), (min(period, delay + round(period * 0.7)), low), (period, low)]
    if delay:
        f.insert(1, (delay, low))
    return anim(f, 1)


def build_all():
    out = {}
    # 拍双肩：两只手连拍两下，声波闪动。元素：0 头 1 肩 2 左手 3 右手 4-7 声波 8 虚线
    n = 'tap-shoulders'
    out[n] = doc(n, [
        svg_layer(n, 1, [2, 3], p=bob(4, 30, 2)),
        svg_layer(n, 2, [4, 6], o=pulse_opacity(30)),
        svg_layer(n, 3, [5, 7], o=pulse_opacity(30, delay=8)),
        svg_layer(n, 4, rest(n, [2, 3, 4, 5, 6, 7])),
    ], 30)
    # 看呼吸：胸口缓慢起伏（4 秒一次），表针转动。元素：0 地面 1 胸口 2 箭头 3 表盘 4 表针
    n = 'check-breathing'
    out[n] = doc(n, [
        svg_layer(n, 1, [1], a=static([60, 92, 0]), p=static([60, 92, 0]),
                  s=anim([(0, [100, 100, 100]), (60, [100, 125, 100]), (120, [100, 100, 100])], 3)),
        svg_layer(n, 2, [4], a=static([94, 28, 0]), p=static([94, 28, 0]), r=anim([(0, 0), (120, 360)], 1)),
        svg_layer(n, 3, [0, 2, 3]),
    ], 120)
    # 拨打 120：声波由内向外闪。元素：0 机身 1 听筒 2-4 数字 5 内波 6 外波 7 按键
    n = 'call-120'
    out[n] = doc(n, [
        svg_layer(n, 1, [5], o=pulse_opacity(36)),
        svg_layer(n, 2, [6], o=pulse_opacity(36, delay=10)),
        svg_layer(n, 3, rest(n, [5, 6])),
    ], 36)
    # 按压手位：目标点扩散。元素：0-1 颈部和躯干 2 胸骨线 3-4 乳头 5-6 双手 7 目标点
    n = 'cpr-hands'
    out[n] = doc(n, [
        svg_layer(n, 1, [7], a=static([60, 51, 0]), p=static([60, 51, 0]),
                  s=anim([(0, [100, 100, 100]), (12, [220, 220, 100]), (30, [100, 100, 100])], 3),
                  o=anim([(0, 100), (12, 30), (30, 100)], 1)),
        svg_layer(n, 2, [5, 6], p=bob(3, 30)),
        svg_layer(n, 3, rest(n, [5, 6, 7])),
    ], 30)
    # AED 贴片：先贴右胸上方，再贴左侧腋下，最后连线。元素：0-1 躯干 2 贴片一 3 贴片二 4-5 导线 6-7 AED
    n = 'aed-pads'
    hold = 90
    out[n] = doc(n, [
        svg_layer(n, 1, [2], o=anim([(0, 0), (12, 100), (hold, 100), (hold + 6, 0), (hold + 10, 0)], 1)),
        svg_layer(n, 2, [3], o=anim([(0, 0), (24, 0), (36, 100), (hold, 100), (hold + 6, 0), (hold + 10, 0)], 1)),
        svg_layer(n, 3, [4, 5, 6, 7], o=anim([(0, 0), (48, 0), (60, 100), (hold, 100), (hold + 6, 0), (hold + 10, 0)], 1)),
        svg_layer(n, 4, [0, 1]),
    ], hold + 10)
    # 侧卧：上面那条腿和手臂轻轻闪动，提示要弯曲。元素：0 地面 1 头 2 躯干 3 下臂 4 上臂 5 下腿 6 上腿
    n = 'recovery'
    out[n] = doc(n, [
        svg_layer(n, 1, [6], o=pulse_opacity(45, low=35)),
        svg_layer(n, 2, rest(n, [6])),
    ], 45)
    # 海姆立克：拳头向内向上推，箭头上升。元素：0-1 躯干 2 肚脐 3 拳头 4 虚线 5 箭头
    n = 'heimlich-fist'
    out[n] = doc(n, [
        svg_layer(n, 1, [3], p=anim([(0, [0, 0, 0]), (8, [0, -8, 0]), (14, [0, -8, 0]), (24, [0, 0, 0]), (30, [0, 0, 0])], 3)),
        svg_layer(n, 2, [5], p=anim([(0, [0, 14, 0]), (14, [0, -4, 0]), (30, [0, -4, 0])], 3),
                  o=anim([(0, 0), (6, 100), (20, 100), (28, 0), (30, 0)], 1)),
        svg_layer(n, 3, [0, 1, 2, 4]),
    ], 30)
    # 婴儿拍背：手掌拍下。元素：0 前臂 1 头 2 身体 3 手掌 4 箭头 5 动作线
    n = 'infant-back'
    out[n] = doc(n, [
        svg_layer(n, 1, [3, 4], p=bob(10, 24)),
        svg_layer(n, 2, [5], o=pulse_opacity(24)),
        svg_layer(n, 3, [0, 1, 2]),
    ], 24)
    # 按压止血：手掌持续用力往下压。元素：0 手臂 1 纱布 2 手掌 3 手指 4 箭头
    n = 'press-wound'
    out[n] = doc(n, [
        svg_layer(n, 1, [2, 3], p=anim([(0, [0, 0, 0]), (12, [0, 6, 0]), (36, [0, 6, 0]), (45, [0, 0, 0])], 3)),
        svg_layer(n, 2, [4], o=pulse_opacity(45, low=40)),
        svg_layer(n, 3, [0, 1]),
    ], 45)
    # 冲凉水：水流不断往下落。元素：0 水管 1 阀门 2 水流 3 水滴 4 手臂 5 手指
    n = 'cool-water'
    out[n] = doc(n, [
        svg_layer(n, 1, [2, 3], p=anim([(0, [0, -8, 0]), (18, [0, 8, 0])], 3),
                  o=anim([(0, 0), (4, 100), (14, 100), (18, 0)], 1)),
        svg_layer(n, 2, [0, 1, 4, 5]),
    ], 18)
    return out


# ---------- 反馈动画 ----------
def check_anim():
    ring = group([{'ty': 'el', 'd': 1, 'p': static([60, 60]), 's': static([84, 84])}, stroke(6)], 'ring')
    tick = group([{'ty': 'sh', 'ks': static({'i': [[0, 0]] * 3, 'o': [[0, 0]] * 3, 'v': [[38, 62], [53, 76], [82, 46]], 'c': False})}, stroke(8)], 'tick')
    return doc('check', [
        layer(1, 'check', [ring, tick], 0, a=static([60, 60, 0]), p=static([60, 60, 0]),
              s=anim([(0, [40, 40, 100]), (8, [112, 112, 100]), (14, [100, 100, 100]), (40, [100, 100, 100])], 3),
              o=anim([(0, 0), (6, 100), (40, 100)], 1)),
    ], 40)


def sending_anim():
    dots = []
    for k, x in enumerate([30, 60, 90]):
        dot = group([{'ty': 'el', 'd': 1, 'p': static([0, 0]), 's': static([16, 16])}, fill()], f'd{k}')
        delay = k * 6
        dots.append(layer(k + 1, f'dot{k}', [dot], 0, p=static([x, 60, 0]),
                          o=anim([(0, 30), (delay, 30), (delay + 8, 100), (delay + 16, 30), (36, 30)], 1),
                          s=anim([(0, [80, 80, 100]), (delay, [80, 80, 100]), (delay + 8, [130, 130, 100]), (delay + 16, [80, 80, 100]), (36, [80, 80, 100])], 3)))
    return doc('sending', dots, 36)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    files = build_all()
    files['check'] = check_anim()
    files['sending'] = sending_anim()
    for name, data in files.items():
        (OUT / f'{name}.json').write_text(json.dumps(data, separators=(',', ':')), encoding='utf-8')
    old = OUT / 'thrust.json'
    if old.exists():
        old.unlink()
    for name in sorted(files):
        print(f'{name}.json  {(OUT / (name + ".json")).stat().st_size} B')


if __name__ == '__main__':
    main()
