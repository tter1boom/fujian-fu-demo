export type Theme = {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  tagline: string;
  short: string;
  description: string;
  detail: string;
  fact: string;
  symbol: string;
  element: string;
  color: string;
  accent: string;
  category: string;
  interaction: string;
  steps: string[];
};

export const themes: Theme[] = [
  {
    id: 'tuan-yuan', code: 'FU-01', name: '团圆福', subtitle: '福州冬至 · 搓米时', tagline: '一碗米时，万家团圆', short: '把团圆揉进一颗米时里',
    description: '冬至，是福州人心中重要的团圆时刻。老福州有冬至搓米时的习俗，一家人围坐在一起，将糯米团搓成圆润的形状，寄托团圆和时来运转的美好愿望。',
    detail: '米时的圆，像一家人围坐的模样。揉、搓、煮，每一个动作都把寻常日子变成节日。热气升腾时，团圆也有了具体的形状。',
    fact: '福州冬至又称“做冬”，搓米时是当地具有代表性的节令习俗。', symbol: '◉', element: '米时', color: '#B94B3D', accent: '#F3C9A0', category: '节令民俗',
    interaction: '点击米时，看看一颗圆子如何从糯米团变成冬至滋味。', steps: ['备好糯米粉与温水', '揉成柔软细腻的米团', '一家人围坐搓成小圆', '煮熟后裹上甜香配料']
  },
  {
    id: 'mo-li', code: 'FU-02', name: '茉莉福', subtitle: '福州茉莉花茶 · 窨制技艺', tagline: '一缕茉莉，满城茶香', short: '让一朵花，住进一盏茶',
    description: '福州茉莉花茶以茶为骨、茉莉为香。花与茶在窨制过程中相互交融，茶叶吸纳花香，形成清鲜持久的独特风味，也留下了福州人与花、茶相伴的生活记忆。',
    detail: '花开时采，茶香中窨。茉莉花茶的香气不是简单混合，而是时间与手艺共同完成的作品。',
    fact: '福州是茉莉花茶的重要发源地，福州茉莉花茶窨制工艺具有鲜明的地方特色。', symbol: '✿', element: '茉莉', color: '#6F9277', accent: '#DCE8C9', category: '非遗技艺',
    interaction: '轻触花苞，查看茉莉花茶窨制的几个步骤。', steps: ['茶坯准备', '鲜花养护', '茶花拌和窨制', '通花散热与起花', '复窨提香与匀堆装箱']
  },
  {
    id: 'jiang-xin', code: 'FU-03', name: '匠心福', subtitle: '闽都工艺 · 非遗传承', tagline: '方寸之间，匠心千年', short: '把时间雕进一件作品',
    description: '寿山石雕、福州脱胎漆器、软木画，是闽都工艺中极具辨识度的代表。石有温润，漆有流光，木有万象，匠人以耐心和巧思，让材料生长出新的生命。',
    detail: '一刀一刻、一层一髹、一片一拼，传统工艺不是静止的古物，而是仍在被双手延续的创造。',
    fact: '寿山石雕、福州脱胎漆器髹饰技艺和软木画均是福州具有代表性的传统工艺项目。', symbol: '◇', element: '石雕', color: '#A77A4E', accent: '#E7D1A7', category: '传统工艺',
    interaction: '滑动工艺进度，感受从原材料到作品的变化。', steps: ['识材：读懂材料纹理', '构思：确定造型与主题', '制作：雕刻、髹饰或拼接', '修整：打磨细节与质感']
  },
  {
    id: 'min-wei', code: 'FU-04', name: '闽味福', subtitle: '福州味道 · 街巷烟火', tagline: '一城风味，百味人间', short: '用一口热气，记住一座城',
    description: '鱼丸、肉燕、佛跳墙……福州味道藏在街巷与家常餐桌里。食材、手艺和口味代代相传，一道道熟悉的滋味，连接着城市记忆，也连接着远行的人与故乡。',
    detail: '从一颗鱼丸的弹润，到肉燕皮的薄韧，再到佛跳墙的醇厚，福州饮食文化讲究鲜、香、细与层次。',
    fact: '同利肉燕制作技艺、漳港鱼丸制作技艺和佛跳墙制作技艺均是福州饮食文化的重要代表。', symbol: '♨', element: '鱼丸', color: '#C17A45', accent: '#F3D4A6', category: '饮食文化',
    interaction: '点选一道福州味道，解锁它背后的文化小知识。', steps: ['鱼丸：鱼肉打浆，包入鲜香馅料', '肉燕：肉与薯粉制皮，薄韧有弹性', '佛跳墙：多种食材汇聚，慢火成味']
  },
  {
    id: 'min-yun', code: 'FU-05', name: '闽韵福', subtitle: '闽剧 · 福州传统艺术', tagline: '一腔闽韵，千年回响', short: '让古老唱腔，再一次被听见',
    description: '闽剧、福州评话、十番音乐，是福州传统艺术的不同表达。唱腔、说表、丝竹与锣鼓，承载着闽都人的审美与生活，也让地方文化在舞台和街巷之间继续回响。',
    detail: '传统艺术不只属于过去。一次演出、一段唱腔、一件戏服，都能让今天的人重新靠近这座城市的文化脉搏。',
    fact: '闽剧是福建地方戏曲的重要剧种，福州评话和十番音乐也具有鲜明的地域文化特色。', symbol: '♪', element: '闽剧', color: '#80669A', accent: '#DCD0EA', category: '传统艺术',
    interaction: '点击音符，试听一段传统戏曲氛围音效（演示音效）。', steps: ['看身段：理解舞台程式', '听唱腔：感受地方韵味', '识戏服：观察色彩与纹样', '读故事：了解剧目与人物']
  }
];

export const getTheme = (id?: string | null) => themes.find((theme) => theme.id === id || theme.code === id) ?? themes[0];
export const parseCardCode = (raw: string) => {
  const match = raw.match(/FU[-_:]?0?([1-5])/i) || raw.match(/FUJIAN_FU_CARD[:=](?:fu-)?0?([1-5])/i);
  if (!match) return null;
  return themes[Number(match[1]) - 1] ?? null;
};
