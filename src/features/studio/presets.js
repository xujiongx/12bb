export const names = { yier: '一二', bubu: '布布' };
export const examples = [
  [
    '公园野餐',
    ['yier', '布布，今天的阳光好暖呀。我们带上小蛋糕，一起去公园野餐吧！'],
    ['bubu', '一二，我把小蛋糕装好啦。还有你最喜欢的草莓牛奶！'],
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
