'use strict';
// ZipVoice 的本地词典只收录汉字。只转换送入模型的副本，保留编辑框原文。
(() => {
  const han = '零一二三四五六七八九';
  const digits = (s) => s.replace(/\d/g, (d) => han[d]);
  const letters =
    '诶 比 西 迪 伊 艾弗 吉 艾奇 艾 杰 开 艾勒 艾姆 恩 欧 批 丘 阿尔 艾斯 提 优 维 达不溜 艾克斯 歪 贼德'.split(
      ' ',
    );
  const words = {
    HELLO: '哈喽',
    HI: '嗨',
    OK: '欧凯',
    BYE: '拜',
    WIFI: '歪发艾',
    AI: '诶艾',
    APP: '诶批批',
  };

  function number(n, keepOne = false) {
    if (!n) return han[0];
    if (n >= 10000) {
      const low = n % 10000;
      return (
        number(Math.floor(n / 10000)) +
        '万' +
        (low ? (low < 1000 ? '零' : '') + number(low, true) : '')
      );
    }
    let result = '',
      zero = false;
    for (let place = 3; place >= 0; place--) {
      const d = Math.floor(n / 10 ** place) % 10;
      if (!d) {
        if (result) zero = true;
        continue;
      }
      if (zero) result += han[0];
      if (!(d === 1 && place === 1 && !result && !keepOne)) result += han[d];
      result += ['', '十', '百', '千'][place];
      zero = false;
    }
    return result;
  }

  function normalize(line) {
    return line
      .replace(/[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}/gu, '')
      .replace(/，/g, '、')
      .normalize('NFKC')
      .replace(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/g, '$1年$2月$3日')
      .replace(/\b\d{4}(?=年)/g, digits)
      .replace(/\b0(\d)(?=[月日号])/g, '$1')
      .replace(/(\d{1,2}):([0-5]\d)(?::([0-5]\d))?/g, (_, h, m, s) => {
        const unit = (x) => (+x < 10 && +x > 0 ? '零' : '') + number(+x);
        return number(+h) + '点' + (+m || s ? unit(m) + '分' : '整') + (s ? unit(s) + '秒' : '');
      })
      .replace(/1\d{2}[ -]?\d{4}[ -]?\d{4}|0\d{2,3}[ -]\d{7,8}/g, (s) =>
        digits(s.replace(/[ -]/g, '')),
      )
      .replace(
        /(电话|号码|手机|验证码|编号|热线)([ :是]*)(\d+)/g,
        (_, label, sep, n) => label + sep + digits(n),
      )
      .replace(/\b\d{1,3}(?:,\d{3})+\b/g, (s) => s.replace(/,/g, ''))
      .replace(/(\d)\s*[-~至]\s*(?=\d)/g, '$1至')
      .replace(/(-?)(\d+)(?:\.(\d+))?(%?)/g, (_, sign, n, frac, pct) => {
        const whole = n.length > 8 || n.startsWith('0') ? digits(n) : number(+n);
        return (
          (sign ? '负' : '') + (pct ? '百分之' : '') + whole + (frac ? '点' + digits(frac) : '')
        );
      })
      .replace(/°[Cc]/g, '摄氏度')
      .replace(
        /[a-zA-Z]+/g,
        (word) =>
          words[word.toUpperCase()] ||
          Array.from(word.toUpperCase(), (c) => letters[c.charCodeAt(0) - 65]).join(''),
      )
      .replace(/[,、;:—~]/g, '，')
      .replace(/\./g, '。')
      .replace(/!/g, '！')
      .replace(/\?/g, '？')
      .replace(/[^一-龥。，！？]/g, '')
      .replace(/^[。，！？]+|[。，！？]+(?=[。，！？])/g, '');
  }

  window.speechText = function (raw) {
    const chunks = [];
    for (const line of raw.split(/[\r\n]+/)) {
      let text = normalize(line);
      while (text.length > 38) {
        // 优先在自然停顿处断句，给末尾留足 12 个字。
        const end = Math.min(38, text.length - 12);
        const limit = text.slice(11, end);
        const pause = Math.max(
          limit.lastIndexOf('。'),
          limit.lastIndexOf('！'),
          limit.lastIndexOf('？'),
        );
        const boundary = pause === -1 ? limit.lastIndexOf('，') : pause;
        const cut =
          boundary === -1 ? Math.ceil(text.length / Math.ceil(text.length / 38)) : 12 + boundary;
        chunks.push(text.slice(0, cut));
        text = text.slice(cut);
      }
      if (text) chunks.push(text);
    }
    return chunks;
  };
})();
