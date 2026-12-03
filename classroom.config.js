// 课堂改造入口。编号代表声音与角色的配对，上擂顺序由玩家决定。
// 图片与声音的路径都从项目根目录起算。保存后刷新开发预览即可。
(() => {
  const roles = [
    // 节奏
    {"id": 1, "character": "斗笠客", "object": "荧光斗笠", "itemImage": "assets/items/01.svg", "audio": ["assets/audio/01a.mp3", "assets/audio/01b.mp3"]},
    {"id": 2, "character": "腰鼓手", "object": "红腰鼓", "itemImage": "assets/items/02.svg", "audio": ["assets/audio/02a.mp3", "assets/audio/02b.mp3"]},
    {"id": 3, "character": "绿巾拳师", "object": "绿纹头巾", "itemImage": "assets/items/03.svg", "audio": ["assets/audio/03a.mp3", "assets/audio/03b.mp3"]},
    {"id": 4, "character": "快板说书人", "object": "蓝漆快板", "itemImage": "assets/items/04.svg", "audio": "assets/audio/04a.mp3"},
    {"id": 5, "character": "天外令使", "object": "天外令旗", "itemImage": "assets/items/05.svg", "audio": "assets/audio/05a.mp3"},
    // 音效
    {"id": 6, "character": "折扇口技客", "object": "金折扇", "itemImage": "assets/items/06.svg", "audio": ["assets/audio/06a.mp3", "assets/audio/06b.mp3"]},
    {"id": 7, "character": "挎囊游商", "object": "如意结挎囊", "itemImage": "assets/items/07.svg", "audio": ["assets/audio/07a.mp3", "assets/audio/07b.mp3"]},
    {"id": 8, "character": "金锣手", "object": "金锣", "itemImage": "assets/items/08.svg", "audio": ["assets/audio/08a.mp3", "assets/audio/08b.mp3"]},
    {"id": 9, "character": "机关甲士", "object": "机关护额", "itemImage": "assets/items/09.svg", "audio": ["assets/audio/09a.mp3", "assets/audio/09b.mp3"]},
    {"id": 10, "character": "醉吟酒客", "object": "酒葫芦", "itemImage": "assets/items/10.svg", "audio": ["assets/audio/10a.mp3", "assets/audio/10b.mp3"]},
    // 旋律
    {"id": 11, "character": "蓝巾轻功客", "object": "轻功额带", "itemImage": "assets/items/11.svg", "audio": ["assets/audio/11a.mp3", "assets/audio/11b.mp3"]},
    {"id": 12, "character": "机关匠", "object": "摇杆街机", "itemImage": "assets/items/12.svg", "audio": ["assets/audio/12a.mp3", "assets/audio/12b.mp3"]},
    {"id": 13, "character": "灵兽面具客", "object": "灵兽面具", "itemImage": "assets/items/13.svg", "audio": "assets/audio/13a.mp3"},
    {"id": 14, "character": "玉印掌事", "object": "像素玉印", "itemImage": "assets/items/14.svg", "audio": ["assets/audio/14a.mp3", "assets/audio/14b.mp3"]},
    {"id": 15, "character": "快吟歌伶", "object": "玫红圆镜", "itemImage": "assets/items/15.svg", "audio": ["assets/audio/15a.mp3", "assets/audio/15b.mp3"]},
    // 人声
    {"id": 16, "character": "红帽说唱客", "object": "红色反戴帽", "itemImage": "assets/items/16.svg", "audio": ["assets/audio/16a.mp3", "assets/audio/16b.mp3"]},
    {"id": 17, "character": "传令旗手", "object": "闪电令旗", "itemImage": "assets/items/17.svg", "audio": ["assets/audio/17a.mp3", "assets/audio/17b.mp3"]},
    {"id": 18, "character": "长髯领唱", "object": "金方框眼镜", "itemImage": "assets/items/18.svg", "audio": ["assets/audio/18a.mp3", "assets/audio/18b.mp3"]},
    {"id": 19, "character": "披风长啸客", "object": "朱红披风", "itemImage": "assets/items/19.svg", "audio": ["assets/audio/19a.mp3", "assets/audio/19b.mp3"]},
    {"id": 20, "character": "墨镜游吟客", "object": "回声墨镜", "itemImage": "assets/items/20.svg", "audio": ["assets/audio/20a.mp3", "assets/audio/20b.mp3"]},
  ];

  // 舞者练习：off 原版 / visual 只换造型 / audio 只换声音 / both 全部替换。
  const example = 'off';
  if (!['off', 'visual', 'audio', 'both'].includes(example)) {
    throw new Error('请把 example 设为 off、visual、audio 或 both。');
  }
  const performer = roles[5]; // 编号 06，原来的折扇口技客
  if (example === 'visual' || example === 'both') {
    Object.assign(performer, {
      character: '红绸舞者',
      object: '红绸带',
      itemImage: 'examples/red-silk/ribbon.svg',
      figure: {
        image: 'examples/red-silk/body.svg', width: 320, height: 320,
        layers: [{part: 'sleeve', image: 'examples/red-silk/silk.svg', pivot: [82, 138]}]
      },
      motion: 'ribbon'
    });
  }
  if (example === 'audio' || example === 'both') {
    performer.audio = 'examples/red-silk/bells.wav';
  }
  window.ClassroomConfig = {roles, idleImage: null};
})();
