import { transcripts } from '../../audio/transcripts.js';

export const names = { yier: '一二', bubu: '布布' };
export const examples = [
  [
    '公园野餐',
    ['yier', '布布，今天的阳光好暖呀。我们带上小蛋糕，一起去公园野餐吧！'],
    ['bubu', '一二，我把小蛋糕装好啦。还有你最喜欢的草莓牛奶！'],
  ],
  [
    '自助餐',
    ['bubu', '一二一二，去自助餐怎么吃才容易回本呀？'],
    ['yier', '嘿嘿布布，记住顺序很重要哦！先别着急吃主食和甜品。'],
    ['bubu', '那我们先吃什么？'],
    ['yier', '优先海鲜、烤肉这些贵的硬菜，少量多次，不要一下子堆满盘子。'],
    ['bubu', '原来是这样！那汤、炒饭、面条要放后面吗？'],
    ['yier', '对啦！主食很容易吃饱，留到最后想吃再吃，甜品水果当收尾。'],
    ['bubu', '哇，学到啦，那我们今晚就去吃自助餐！'],
    ['yier', '哈哈，但是也不要暴饮暴食，吃得开心最重要～'],
  ],
  [
    '星光森林 · 三人对话',
    ['moss', transcripts.moss],
    ['bolt', transcripts.bolt],
    ['nova', transcripts.nova],
  ],
  [
    '云朵来信 · 三人对话',
    ['yoyo', transcripts.yoyo],
    ['bobo', transcripts.bobo],
    ['sprout', transcripts.sprout],
  ],
  ['早安电台', ['yier', '早上好呀！今天是晴天，记得把好心情也一起带出门哦。']],
  ['布布的晚安', ['bubu', '忙了一天，辛苦啦。把今天的烦恼交给我，祝你做个甜甜的梦。']],
  [
    '奶茶暗号',
    ['bubu', '一二，你猜猜我把什么藏在了身后？'],
    ['yier', '我闻到奶茶的香味啦，是不是还加了小珍珠？'],
    ['bubu', '答对了！你的那杯加了双份珍珠。'],
  ],
];

// Keep each edited script independent of the bundled examples.
export const preset = (index = 0) => examples[index].slice(1).map(([who, text]) => ({ who, text }));
