#!/usr/bin/env python3
# Builds subs.ass for the 1440x1080 (4:3) cut.
Y = r"{\c&H4DE1FF&}"   # yellow highlight
R = r"{\c&H3E4BFF&}"   # red highlight
W = r"{\c&HFFFFFF&}"

def ts(t):
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"

subs = [
    (4.42, 6.29, f"对付澳大利亚这种{R}绞肉机防线"),
    (6.29, 7.87, f"{Y}小罗{W}在后场拿球后没有黏球"),
    (7.87, 10.02, f"而是一脚极具穿透力的{Y}手术刀直塞"),
    (10.02, 12.32, f"准确撕开防线，找到了禁区弧顶的{Y}大罗"),
    (12.66, 13.70, f"球一到{Y}大罗{W}脚下"),
    (13.70, 15.20, f"澳大利亚后防{R}3人瞬间包夹"),
    (15.54, 17.20, f"但{Y}大罗{W}根本没打算硬干"),
    (17.20, 19.30, f"他顺势停球后，跌跌撞撞地{Y}踩起了单车"),
    (19.60, 20.40, "为什么看着怪怪的？"),
    (20.78, 22.90, "你想想，这根本不是为了提速突破"),
    (22.90, 25.08, f"而是一次极具欺骗性的{Y}“视线诱导”！"),
    (25.60, 27.20, "就这几下看似踉跄的晃动"),
    (27.20, 29.28, f"直接把整条防线的{R}重心全骗到了右侧"),
    (29.68, 30.92, "这时候如果强行起脚？"),
    (31.32, 32.12, f"好像{R}没有空间"),
    (32.42, 34.40, f"于是{Y}大罗{W}极其隐蔽地把球横敲给了"),
    (34.40, 36.30, f"左侧禁区线上的{Y}阿德里亚诺"),
    (36.60, 37.44, f"球到了{Y}阿德{W}脚下"),
    (37.74, 38.80, "澳大利亚后卫立刻扑上来"),
    (38.80, 40.02, f"{R}封死{W}他的黄金左脚"),
    (40.30, 42.32, f"阿德接球后，顺势用{Y}左脚往前一领"),
    (42.78, 43.58, "不仅躲开了逼抢"),
    (43.88, 44.90, "更是强行给自己"),
    (44.90, 46.24, f"扯出了一个左脚的{Y}射门空间"),
    (46.62, 48.52, f"阿德极其果断，打出一记{Y}贴地斩！"),
    (48.82, 50.20, "球速极快，角度刁钻"),
    (50.50, 52.44, f"门将{R}施瓦泽{W}连扑救动作都没做完整"),
    (52.72, 53.84, "皮球已经应声入网"),
    (54.20, 56.12, f"从{Y}小罗{W}后场的上帝视角发牌"),
    (56.12, 57.24, f"到{Y}大罗{W}造出空间"),
    (57.24, 58.68, f"再到{Y}阿德{W}的极限终结"),
    (58.68, 61.71, "面对这种把空间和重心算计到骨子里的巨星连招"),
]

# keyword callouts, top-left: (start, end, text, style)
tags = [
    (4.40, 6.40, "绞肉机防线", "TagR"),
    (8.00, 12.30, "手术刀直塞", "TagY"),
    (13.70, 15.35, "三人包夹", "TagR"),
    (19.55, 20.70, "为什么怪？", "TagW"),
    (22.90, 25.35, "视线诱导", "TagY"),
    (27.20, 29.45, "重心被骗", "TagR"),
    (29.70, 32.30, "没有射门空间", "TagR"),
    (32.45, 36.45, "横敲 · 阿德里亚诺", "TagY"),
    (37.75, 40.20, "封死左脚", "TagR"),
    (40.30, 42.60, "左脚一领", "TagY"),
    (43.90, 46.35, "射门空间", "TagY"),
    (46.60, 49.75, "贴地斩", "TagY"),
    (50.50, 52.50, "门将 施瓦泽", "TagW"),
]

head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1440
PlayResY: 1080
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Noto Sans SC Black,60,&H00FFFFFF,&H00FFFFFF,&H00000000,&H96000000,0,0,0,0,100,100,1,0,1,5,2,2,60,60,64,1
Style: TagY,Noto Sans SC Black,50,&H00111111,&H00111111,&H004DE1FF,&H00000000,0,0,0,0,100,100,2,0,3,13,0,7,70,70,62,1
Style: TagR,Noto Sans SC Black,50,&H00FFFFFF,&H00FFFFFF,&H003E4BFF,&H00000000,0,0,0,0,100,100,2,0,3,13,0,7,70,70,62,1
Style: TagW,Noto Sans SC Black,50,&H00111111,&H00111111,&H00FFFFFF,&H00000000,0,0,0,0,100,100,2,0,3,13,0,7,70,70,62,1
Style: Title,Noto Sans SC Black,108,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,3,0,1,8,4,5,60,60,0,1
Style: Chip,Noto Sans SC Black,56,&H00FFFFFF,&H00FFFFFF,&H50000000,&H00000000,0,0,0,0,100,100,2,0,3,16,0,4,90,60,0,1
Style: Dim,Noto Sans SC Black,10,&H00000000,&H00000000,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
ev = []
def add(layer, a, b, style, text):
    ev.append(f"Dialogue: {layer},{ts(a)},{ts(b)},{style},,0,0,0,,{text}")

DIM = r"{\an7\pos(0,0)\bord0\shad0\1a&H70&\p1}m 0 0 l 1440 0 1440 1080 0 1080{\p0}"
# hook
pass  # add(0, 0.0, 4.3, "Dim", r"{\fad(0,250)}" + DIM)
0 and add(1, 0.05, 2.15, "Title", r"{\an5\pos(720,500)\fscx135\fscy135\t(0,230,\fscx100\fscy100)\fad(60,120)}为什么" + Y + "大罗踩单车" + W + r"\N总感觉怪怪的？")
0 and add(1, 2.20, 4.25, "Title", r"{\an5\pos(720,500)\fscx135\fscy135\t(0,230,\fscx100\fscy100)\fad(60,200)}却能让" + R + "整条防线" + W + r"\N集体宕机？")
# subtitles
for a, b, t in ([] if True else subs):
    add(2, a, b, "Sub", r"{\fad(60,60)}" + t)
# callouts slide in from the left edge
for a, b, t, st in []:
    add(3, a, b, st, r"{\move(30,62,70,62,0,180)\fad(120,160)}" + t)
# ending combo chips
chips = [(54.20, "①  " + Y + "小罗" + W + " · 上帝视角发牌", 400), (56.12, "②  " + Y + "大罗" + W + " · 踩单车造空间", 500), (57.24, "③  " + Y + "阿德" + W + " · 左脚极限终结", 600)]
for a, t, y in []:
    add(4, a, 61.55, "Chip", r"{\move(40,%d,90,%d,0,220)\fad(150,250)}" % (y, y) + t)
0 and add(5, 61.6, 63.2, "Dim", r"{\fad(200,0)}" + DIM)
0 and add(6, 61.65, 63.2, "Title", r"{\an5\pos(720,520)\fscx140\fscy140\t(0,260,\fscx100\fscy100)\fad(80,0)}你让澳大利亚" + r"\N" + Y + "怎么防？")

open(__file__.replace("make_ass.py", "subs.ass"), "w").write(head + "\n".join(ev) + "\n")
print(len(ev), "events")
