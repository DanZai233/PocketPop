# PocketPop 口袋音乐键盘

[在线弹奏](https://pocketpop.danzaii.cn/) · [浏览共享曲库](https://pocketpop.danzaii.cn/?library=public) · [试玩《铃狐夜市》](https://pocketpop.danzaii.cn/?play=pop-3)

PocketPop 是一台能在手机和电脑上弹的 25 键口袋琴。用手指、电脑键盘或外接 MIDI 键盘演奏，切换皮肤和音色，还能把自己的演奏录成 MIDI。

想学一首新歌，可以在「跟练」里逐音弹，弹对了再往下走。想试试能连击多少次，就选「节奏挑战」。看琴键上的两圈提示，哪个圈先缩到键边就先按哪个。漏了一拍也可以从下一拍接上。

[![PocketPop 的未来薄荷皮肤，带音名与电脑键位标记的 25 键琴和两个旋钮](docs/pocketpop.png)](https://pocketpop.danzaii.cn/)

## 本地运行

使用 Node.js 22 和 npm。

```sh
git clone https://github.com/DanZai233/PocketPop.git
cd PocketPop
npm ci
npm run dev
```

打开 [http://127.0.0.1:5217/](http://127.0.0.1:5217/)。也可以运行 `npm run build`，直接打开生成的 `standalone/PocketPop.html`。网页版的共享曲库独立存放，仓库不打包线上用户曲谱。可用内置练习曲或自己的 MIDI 体验跟练和节奏挑战。

## 搜索和跟练

- 「MIDI 曲库」默认打开「二次元」。先试试《铃狐夜市》或《汽水信号》。点共享谱歌名或「音游」直接玩节奏挑战，点「跟练」按对才前进。紫色按钮用于选择你已有的 MIDI。8 首原创练习曲每首 16 小节，默认练主旋律，可切换伴奏或合并音轨。
- 「春日影」「MyGO 春日影」和「Haruhikage」会找到同一首歌。「神的随波逐流」「神的隨波逐流」「神のまにまに」与「Kami no Manimani」也能互相匹配。已导入的不同版本会分别列出，已有文件无需重复导入。同一搜索框也可输入「春日影 神的随波逐流」同时匹配两个歌名。
- 内置 45 首 VOCALOID 和 46 首动漫歌曲的多语种名称、作者或演唱者。按回车或点「在线查歌名」从日区 iTunes 和适用的 [VocaDB 公共接口](https://wiki.vocadb.net/docs/public-api) 查询曲名和作者，单文件版使用 VocaDB。点「去爱给搜 MIDI」会带着歌名打开[爱给 MIDI 分类](https://www.aigei.com/music/midi/)。线上查询只提供曲目信息。已有共享文件的作品可以直接跟练，其他作品请选取自己有权使用的 MIDI 文件。
- 「导入 MIDI」支持多选和拖放。浏览器支持选择目录时还可以用「导入 MIDI 文件夹」批量匹配。每个文件最大 5 MB，每次最多 150 个且合计不超过 64 MB。曲谱与录音保存在本浏览器的 IndexedDB 中，不上传文件。切换域名、电脑或浏览器之前，请从「我的琴谱」下载备份。
- 「古典曲库」可按中英文曲名、作曲家、作品号搜索公版乐谱，试试「肖邦革命练习曲」「BWV 565」或「枫叶拉格」。选「导入跟练」后自动保存。
- 普通跟练的第一音随时可以按，后续按谱面间隔收圈，橙色光环合到键边时按下，紫色虚线圈预告下一音。按对才会前进。点曲名展开完整琴谱，点音组可跳转。单音模式保留每组的最高音，和弦模式允许同时或分次弹奏。超过键盘范围的音会折回，示范保留原音高。
- 「节奏挑战」从当前位置自动播放主旋律和较轻的伴奏。当前音和下一音都有同色的收缩光圈，哪个圈先缩到键边就按哪个键。同一键上有两个圈时，先按内圈，再按外圈。按键只参与判定，避免听到两次同一个音。漏拍时音乐和光圈照常前进。结束后显示命中、精准和最高连击。调整倍速时声音和光圈会一起变速。点「退出」可回到普通跟练。
- 支持标准 MIDI 0 型和 1 型文件，使用节拍计时，跳过鼓通道。录音保留音高、力度、起音时间和按键时长，用当前网页音色回放。外接键盘需支持 Web MIDI 的浏览器、系统权限和 HTTPS 或本机安全上下文。

## 共享琴谱

打开[二次元曲库](https://pocketpop.danzaii.cn/?library=anime)可检索歌名、本站曲谱和自己的文件。曲库每页显示 40 条，页码可直接输入，搜索覆盖整个目录。点[只看共享谱](https://pocketpop.danzaii.cn/?library=public)只显示可以直接导入的曲目，点击下载图标可保存 MIDI。点链接图标默认复制音游链接，例如[《铃狐夜市》节奏挑战](https://pocketpop.danzaii.cn/?play=pop-3)。接收者打开后可调整速度，点「开始挑战」再计时。要分享普通跟练，在复制提示里点「复制跟练链接」。普通访客导入的本地文件、录音和浏览器收藏不会自动公开。

### 自建共享曲库

本地开发服务器可以从 `SCORES_DIR` 读取曲谱。下面的命令先创建目录并写入 8 首原创练习曲，再启动预览。

```sh
node scripts/publish-midi.mjs ./local-scores --builtin
SCORES_DIR=./local-scores npm run dev
```

要添加自己创作或有权公开分发的曲谱，可在另一个终端运行以下命令。每个文件最大 5 MB，文件名会用作公开标题。工具会检查文件并按内容去重，相同文件保留原来的分享链接。

```sh
node scripts/publish-midi.mjs ./local-scores --add /path/to/your-own.mid
```

正式部署时，把曲库目录只读挂载到 `/scores/`，提供 `index.json` 和索引中的 MIDI 文件。网页没有匿名上传入口。请将 `publicLibrary.js` 中的 `liveRoot` 和 `scripts/publish-midi.mjs` 中的分享域名换成自己的站点，并把该域名加入 `publicLibrary.js` 的同源域名列表，再重新构建。

## 演奏和音色

点右上角全屏图标可单独显示整台口袋琴，保留皮肤、旋钮、扬声器、琴键和跟练光圈。拖动左右旋钮调整音量和音色。双击空白处或按 Esc 返回，演奏和跟练进度会保留。浏览器不支持原生全屏时，琴身会居中显示在网页可用区域内。

电脑用 QWERT、ASDFG、ZXCVB 三排字母键。数字行的 1、2、4、5、6、7、8、9、0 和减号为半音。独立数字小键盘 1–7 可输入音阶，按住 Shift 提高一个八度。空格为延音。左、右旋钮分别调整音量和切换音色，点按可打开相应面板。点击节拍器开关节拍，点击 BPM 调节速度。

点下方音色名称或右旋钮，点喇叭试听，点名称选用。共 80 个选项，包括 23 个联名乐器、10 个一键和弦、5 组音效语音、26 个经典乐器和 16 个民族乐器。联名乐器第一项为 MIKU「LA」歌声，第六项为三味线。LA 用实时共振峰、人声单音和颤音合成。乐器使用 Web Audio 合成与单音采样。这里没有官方声库或原机录音，听感会有差异。

音效页提供 25 种趣音、25 种白噪音与打击音、15 条中文和 15 条日文语录及 6 条问候。语句为仿写，由系统语音朗读，依赖设备安装的语言包。公开清单的白噪音部分只列出 15 个名称，其余 10 个键采用补充自然音。「Miku」和「搓碟」分开设置。

## 构建和维护

运行 `npm test` 测试按键、计时、MIDI 解析、曲库和分享流程。运行 `npm run build` 后，可用 `node scripts/validate-artifact.mjs` 验证服务器模块。

- `standalone/PocketPop.html` 是可直接打开的单文件版。在线查询使用固定版本的 jsDelivr 镜像，构建时可匹配 254 首公版乐谱。断网时保留 16 首精选公版曲目、8 首原创练习曲和已经保存在本机的曲谱。
- `dist/server/index.js` 包含界面以及搜索和 MIDI 服务。`preview.mjs` 适配 Node HTTP，监听回环地址，端口可用 PORT 指定。歌名服务与古典曲库共用 `/api/search`，使用 `scope=titles` 和 `q` 参数仅返回曲目信息。
- `GET /api/search?q=肖邦&page=1` 返回每页 20 首作品、总数和来源。`GET /api/midi/mutopia-743` 只接受目录中的曲目 ID。服务在后台更新 [Mutopia Project](https://www.mutopiaproject.org/) 元数据，并保留可用目录。筛选条件包括公版标注和 1930 年及以前的可辨认历史乐谱版本。构建时目录共 467 首。运行 `npm run refresh` 可同步备用目录和镜像索引。
- `studio.js` 处理演奏、录音与 MIDI 交互，`music.js` 负责读写和存储。`banks.js` 定义音色组，`synth.js`、`world.js`、`special.js`、`classic.js`、`fx.js` 实现音源。`originals.js` 生成 8 首原创双轨练习曲。`anime.js` 负责本地文件匹配和曲名查询。

## 参考资料和授权

[联名款音色资料](https://www.vgover.com/news/232153) · [EASYPLAY 1S 说明书](https://docs.cubyfun.com/ep-serials/easyplay-1s/manual) · [Web MIDI](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/requestMIDIAccess)

部分单音源自 Frank Wen 的 FluidR3 GM，由 [MIDI.js Soundfonts](https://github.com/gleitz/midi-js-soundfonts) 渲染，采用 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/us/) 许可。项目对 104 个单音做了剪裁、转码、响度调整、移调或循环处理。字体和前端依赖的许可随 HTML 附带。公版作品的版本和排版者可在曲目旁的来源链接中查看。线上歌名资料由 [VocaDB](https://vocadb.net/) 提供，详见[署名与许可](https://wiki.vocadb.net/docs/license)。
