# 江湖有拍 · Vibe Coding 音乐游戏课堂

![江湖有拍，七个席位、二十个声部、四类声音](docs/images/cover.png)

拖一把折扇上擂，扇客登场，合奏就多一层声音。这个项目让你从一个能玩的游戏开始，把自己的想法改进源码：一把扇能换成一条红绸，台上的侠客也能变成一个会甩袖的舞者。

**[在线试玩](https://ssssssanjiu.github.io/jianghu-beats-classroom/?v=1.0.1)　·　[下载课堂源码包 ZIP](https://github.com/ssssssanjiu/jianghu-beats-classroom/releases/latest/download/jianghu-beats-classroom.zip)**　·　[看 20 个角色图鉴](docs/gallery.md)　·　[看红绸舞者素材](examples/red-silk/)

## 第一次打开

1. 下载并**解压 ZIP**。也可以在仓库上方点 **Code → Download ZIP**。
2. 双击文件夹里的 **`play.html`**，用浏览器打开。试玩可以离线进行，无需安装开发工具。
3. 点 **登擂开奏**，选一件物件。点击会直接入座；拖动时，看见角色脚下亮起后松手，就能指定席位。再加入两个不同类别的角色，听听合奏怎么变。想留作业演示，点 **录制视频**。

![角色登擂合奏的游戏实景](docs/images/arena-live.png)

## 开始改第一个角色

把**整个解压后的文件夹**交给你的 AI 编程工具打开。开发预览需要 **Python 3**，只用它自带的功能。Mac 双击 `start.command`，Windows 双击 `start.bat`。浏览器会自动打开本机预览，修改素材后刷新这个页面即可看到结果。

第一次练习用 **06 号折扇口技客**。编号属于物件和声音，可以把他拖到七个席位中的任意一个。打开 [classroom.config.js](classroom.config.js)，找到 `const example = 'off';`，每次只换引号中的一个词。

| 填入 | 托盘里拖什么 | 上擂后看到谁 | 听到什么 |
| --- | --- | --- | --- |
| `off` | 金折扇 | 折扇口技客 | 06 号原声，A、B 两段轮流播放 |
| `visual` | 红绸带 | 甩绸的舞者 | 06 号原声，A、B 两段轮流播放 |
| `audio` | 金折扇 | 折扇口技客 | 舞者的铃声 |
| `both` | 红绸带 | 甩绸的舞者 | 舞者的铃声 |

![同一件物品在原版、只换图、只换声和同时替换四种配置下的对照](docs/images/remix-modes.png)

### 可以直接对 AI 这样说

> 找到第 06 个声部，先帮我改成红绸舞者。我希望托盘里拖的是红绸，拖上去出现完整舞者，声音沿用折扇客原来的 A、B 两段。请先告诉我你打算改哪个文件，等我确认后再改。

> 现在帮我给她换声音。用示例文件夹里的 bells.wav 连续播放两轮，听一下从第八拍回到第一拍时有没有断开。然后告诉我怎么切回之前的版本。

想做自己的主题时，把图片和声音放进 `assets/` 的新子文件夹，再把**要改哪一个角色、拖动前后分别看到什么、应当听到什么**告诉 AI。比如「把折扇客换成机器人鼓手，托盘用鼓槌图，台上用我的机器人全身图，只改这个声部」。自制素材可以与其余十九个默认角色一起演出。

## 找到你要换的素材

| 想改什么 | 去哪里看 | 初次制作的小提示 |
| --- | --- | --- |
| 托盘里可拖的物件 | [物件图](assets/items/) · 配置项 `itemImage` | 透明 PNG 或 SVG。图片里的实际轮廓会影响靠近黑球时的拖放手感。 |
| 台上人物的完整造型 | [舞者全身图](examples/red-silk/dancer.svg) · 配置项 `figure.image` | 一张透明全身图就能随拍起伏。用自己的图片时，把 `width`、`height` 填成原图尺寸。 |
| 独立摆动的袖子或道具 | [身体层](examples/red-silk/body.svg) · [红绸层](examples/red-silk/silk.svg) · `figure.layers`、`motion` | 两张图用同样大小的透明画布。把绸带握柄对准手掌，再围绕握柄旋转。 |
| 一层循环声音 | [20 个声部的原声音频](assets/audio/) · [舞者铃声](examples/red-silk/bells.wav) · 配置项 `audio` | 按 **95 BPM** 录满 **8 拍**，约 **5.05 秒**。配置里填一个文件就重复这段，按顺序填两段就交替播放。 |

游戏默认使用《Incredibox》Wekiddy 的音频，音乐来自 Incredible Polo / So Far So Good。**20 个声部共有 37 段 MP3**。文件名的前两位是声部编号，`a` 和 `b` 代表轮流播放的两段。04、05、13 号各自重复 A 段，其余 17 个声部每八拍换一段。可以让折扇客单独上擂，听完 [06 号 A 段](assets/audio/06a.mp3) 和 [06 号 B 段](assets/audio/06b.mp3) 再加入其他角色。

![红绸舞者使用相同画布的身体层和红绸层合成](docs/images/dancer-layers.png)

**[更多图片与实机效果 →](docs/gallery.md)** 包括武侠声部图鉴、舞者动作，以及 06 号 A、B 两段与舞者铃声的波形对照。

## 把作品交给同学

预览完成后，让 AI 「在项目根目录运行打包脚本，再检查离线版的第 06 号角色和声音」。Mac 指令为 `python3 tools/pack.py`，Windows 指令为 `py -3 tools/pack.py`。生成的新 **`play.html`** 包含本次修改和素材，单独发给同学就能试玩。想让同学接着改，就把整个项目文件夹压缩后分享。

<details>
<summary>改了配置，打开游戏还是旧效果？</summary>

开发时打开启动器显示的本机预览地址，保存配置并刷新；双击的 `play.html` 展示上一次打包时的作品。若启动器没有打开，可以在项目文件夹内让 AI 运行 `python3 tools/serve.py`（Windows 用 `py -3 tools/serve.py`）。保持这个终端窗口打开，即可持续预览。

</details>
