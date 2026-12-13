// Exercise rules and question generation, independent of the site interface.
const exercises = {
  search: {
    title: '持续专注', game: '星星搜寻', icon: 'Search', tone: 'violet', time: '约 1 分钟',
    desc: '在不同图形里找星星，练习持续观察。',
    rules: '从第一排开始，按顺序扫一遍。看到星星就点一下，把其他图形留在原处。',
    transfer: '换到纸上，读完或做完一排就移到下一排。家长可以轻声提示「看看刚才做到哪一排」。',
    levels: [
      { rounds: 4, cells: 12, targets: 3, ms: 14000 },
      { rounds: 5, cells: 16, targets: 4, ms: 13000 },
      { rounds: 6, cells: 20, targets: 5, ms: 12000 },
    ],
  },
  memory: {
    title: '工作记忆', game: '数字接力', icon: 'Brain', tone: 'green', time: '约 2 分钟',
    desc: '记住一串数字，再把它们按顺序排出来。',
    rules: '先看屏幕上的数字。数字藏起来后，再按刚才的顺序点出来。',
    transfer: '家长先说一条短指令，请孩子用自己的话说一遍再做。熟练后，再试着按顺序完成两步。',
    levels: [
      { lengths: [2, 2, 3, 3, 3] },
      { lengths: [3, 3, 4, 4, 4] },
      { lengths: [4, 4, 5, 5, 6] },
    ],
  },
  control: {
    title: '反应控制', game: '红灯绿灯', icon: 'Hand', tone: 'orange', time: '约 1 分钟',
    desc: '绿灯点一下，红灯等一等。',
    rules: '看到绿灯时，点一下「反应」或按空格。看到红灯时，安静等下一盏灯。每轮只需要点一次。',
    transfer: '在家玩「停一停」：听到「拍手」拍一下，听到「等一等」就等下一条指令。',
    levels: [
      { rounds: 18, stops: 6, ms: 2300 },
      { rounds: 24, stops: 8, ms: 1950 },
      { rounds: 30, stops: 10, ms: 1600 },
    ],
  },
  exam: {
    title: '考试节奏', game: '限时答题', icon: 'Hourglass', tone: 'yellow',
    rules: '先做会做的题。遇到卡住的题，点「标记稍后」继续。完成后，用答题卡回到标记的题。',
    transfer: '用一小段纸面作业再练一次。卡住时，在题号旁做个记号，做完会做的题再回来看。',
    levels: [
      { rounds: 8, ms: 120000 },
      { rounds: 12, ms: 180000 },
      { rounds: 16, ms: 300000 },
    ],
  },
};

const trainingTypes = ['search', 'memory', 'control'];
const levelNames = ['入门', '进阶', '挑战'];
const topics = {
  math: { title: '数学口算', note: '100 以内加减法', icon: 'Calculator' },
  reading: { title: '读题找条件', note: '读短句，挑出有用的信息', icon: 'BookOpen' },
};
const shapes = { Star: '星星', Circle: '圆形', Square: '方形', Triangle: '三角形', Moon: '月亮' };

function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const next = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[next]] = [shuffled[next], shuffled[index]];
  }
  return shuffled;
}

function randomInt(minimum, maximum) {
  return minimum + Math.floor(Math.random() * (maximum - minimum + 1));
}

function makeQuestion(stem, correct, distractors) {
  const choices = shuffle([correct, ...distractors]);
  return { stem, choices, correct: choices.indexOf(correct) };
}

function makeExamDemo(topic) {
  const examples = topic === 'math' ? [
    ['8 ＋ 5 ＝ ？', '13', '12', '14', '15'],
    ['43 － 17 ＝ ？', '26', '24', '27', '36'],
    ['10 ＋ 7 ＝ ？', '17', '15', '16', '18'],
  ] : [readingBank[0], readingBank[6], readingBank[1]];
  return examples.map(([stem, correct, ...distractors]) => makeQuestion(stem, correct, distractors));
}

function makeMathQuestions(count) {
  const questions = [];
  const seen = new Set();
  while (questions.length < count) {
    const addition = questions.length % 2 === 0;
    const left = randomInt(12, addition ? 70 : 99);
    const right = randomInt(5, Math.min(55, addition ? 100 - left : left - 1));
    const answer = addition ? left + right : left - right;
    const stem = `${left} ${addition ? '＋' : '－'} ${right} ＝ ？`;
    if (seen.has(stem)) continue;
    seen.add(stem);
    const alternatives = [1, -1, 2, -2, 10, -10].map(step => answer + step);
    const distractors = shuffle(alternatives.filter(value => value >= 0 && value <= 100)).slice(0, 3);
    questions.push(makeQuestion(stem, String(answer), distractors.map(String)));
  }
  return questions;
}

const readingBank = [
  ['一本书有 32 页，小雨已经读了 12 页。她今天 7 点起床。\n要算还剩几页没读，需要知道哪两个数？', '32 和 12', '12 和 7', '32 和 7', '只要知道 12'],
  ['盒里原有 18 支铅笔，小乐拿出 5 支，又放进 3 支。\n「原有」说的是多少支？', '18 支', '5 支', '3 支', '20 支'],
  ['美术课要用 4 张蓝纸和 6 张红纸，每张纸一样大。\n题目如果问一共要用几张纸，应该怎么列式？', '4 ＋ 6', '6 － 4', '4 ＋ 4', '6 ＋ 6'],
  ['小安有 26 张贴纸，送给同学 8 张。另有 3 支彩笔。\n算剩下的贴纸时，哪条信息可以先放一边？', '有 3 支彩笔', '原有 26 张贴纸', '送出 8 张贴纸', '问剩下的贴纸'],
  ['操场上先来了 15 人，后来又来了 9 人。\n哪句话表示人数增加了？', '后来又来了 9 人', '先来了 15 人', '操场很宽', '大家站成一排'],
  ['书架上有故事书 28 本，画册 14 本。\n「故事书比画册多几本」问的是什么？', '两种书的数量差', '两种书的总数', '故事书的本数', '画册的本数'],
  ['一件玩具原价 38 元，现在便宜了 6 元。\n要算现在的价格，应该怎么列式？', '38 － 6', '38 ＋ 6', '6 ＋ 6', '38 － 8'],
  ['小方上午折了 11 只纸鹤，下午折了 13 只。\n哪一项是在问两次合起来的数量？', '今天一共折了几只？', '上午折了几只？', '下午折了几只？', '下午比上午多折几只？'],
  ['花篮里有 17 朵黄花和 12 朵白花。桌上还有两本书。\n算两种花相差几朵，应该用哪两个数？', '17 和 12', '17 和 2', '12 和 2', '只要知道 17'],
  ['小希带了 50 元，买本子花掉 16 元。\n「花掉」表示手里的钱发生了什么变化？', '变少了', '变多了', '保持原来一样', '变成 16 元'],
  ['一楼有 23 个座位，二楼比一楼多 5 个座位。\n求二楼的座位数，应该怎么列式？', '23 ＋ 5', '23 － 5', '5 ＋ 5', '23 ＋ 23'],
  ['一筐有 24 个橙子，分出去 9 个，剩下的放进袋子。\n如果问袋子里有几个，应该怎么列式？', '24 － 9', '24 ＋ 9', '24 － 4', '9 ＋ 9'],
  ['小言在周一读了 9 页，周二读了 11 页，周三读了 12 页。\n算前两天一共读了几页，需要用到哪两天？', '周一和周二', '周二和周三', '周一和周三', '只用周三'],
  ['小满做了 22 道题，答对了 18 道，其他的都答错了。\n算答错的题数，需要用哪两个数？', '22 和 18', '22 和 4', '只要知道 18', '18 和 4'],
  ['教室有 31 把椅子，借给隔壁教室 6 把，后来归还了这 6 把。\n「归还」以后，椅子比刚借出时多了几把？', '6 把', '31 把', '25 把', '37 把'],
  ['一袋里有 20 颗糖。小月先吃了 2 颗，又送给同学 5 颗。\n题目问「一共少了几颗」，该用哪两个数？', '2 和 5', '20 和 5', '20 和 2', '只要知道 20'],
  ['门口有 14 辆自行车和 8 辆滑板车。车棚一共有 30 个车位。\n只算有多少辆车，应该怎么列式？', '14 ＋ 8', '30 － 14', '30 － 8', '14 － 8'],
  ['小冬比小秋多做了 6 朵纸花。小秋做了 14 朵。\n要算小冬做了几朵，应该怎么列式？', '14 ＋ 6', '14 － 6', '14 ＋ 14', '6 ＋ 6'],
];

function makeItems(type, level, topic) {
  const config = exercises[type].levels[level];
  switch (type) {
    case 'search': {
      const distractors = Object.keys(shapes).filter(shape => shape !== 'Star');
      return Array.from({ length: config.rounds }, () => shuffle([
        ...Array(config.targets).fill('Star'),
        ...Array.from({ length: config.cells - config.targets }, () => distractors[randomInt(0, distractors.length - 1)]),
      ]));
    }
    case 'memory':
      return config.lengths.map(length => Array.from({ length }, () => randomInt(1, 9)));
    case 'control':
      return shuffle([...Array(config.rounds - config.stops).fill(true), ...Array(config.stops).fill(false)]);
    case 'exam':
      return topic === 'reading'
        ? shuffle(readingBank).slice(0, config.rounds).map(([stem, correct, ...distractors]) => makeQuestion(stem, correct, distractors))
        : makeMathQuestions(config.rounds);
  }
}

function examStats(items, answers, flags) {
  let attempted = 0;
  let correct = 0;
  const review = [];
  for (const [index, item] of items.entries()) {
    const answer = answers[index];
    if (answer !== undefined) attempted += 1;
    if (answer === item.correct) {
      correct += 1;
    } else {
      review.push({ ...item, index, answer });
    }
  }
  return {
    correct, attempted, total: items.length, flagged: flags.size,
    accuracy: attempted ? Math.round((correct / attempted) * 100) : null,
    review,
  };
}
