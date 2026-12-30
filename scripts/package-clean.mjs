import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=process.argv[2]?path.resolve(process.argv[2]):path.join(path.dirname(root),'塔科夫助手-纯净版');
if(fs.existsSync(output))throw Error('纯净版目录已存在，请保留或移走旧目录后再打包：'+output);
const app=path.join(output,'tarkov-integrated');
fs.mkdirSync(app,{recursive:true});
const excluded=new Set(['.git','.nuxt','.cache','.vscode','.vs','bin','obj','coverage','playwright-report','test-results']);
function include(file){
 const parts=path.relative(root,file).split(path.sep),name=path.basename(file);
 if(parts.some(part=>excluded.has(part)))return false;
 if(parts[0]==='source' && parts.includes('node_modules') && !parts.includes('.output'))return false;
 if(name.startsWith('.env') && name!=='.env.example')return false;
 return !/\.(log|jsonl|pdb|map|user|suo)$/.test(name) && name!=='test-report.junit.xml';
}
for(const folder of ['runtime','node_modules','source','native','desktop','scripts','tests']){
 fs.cpSync(path.join(root,folder),path.join(app,folder),{recursive:true,dereference:true,filter:include});
}
for(const name of ['.gitignore','README.md','CHANGELOG.md','NOTICE','LICENSE','THIRD-PARTY-NOTICES.md','package.json','package-lock.json','启动整合助手.cmd','管理员启动.cmd','更新公开数据.cmd']){
 fs.copyFileSync(path.join(root,name),path.join(app,name));
}
fs.copyFileSync(path.join(root,'runtime/launcher/launcher.exe'),path.join(output,'启动塔科夫助手.exe'));
// Personal data is never copied: only named public metadata files enter the new data directory.
const data=path.join(app,'data');fs.mkdirSync(path.join(data,'catalog'),{recursive:true});
for(const name of ['maps.json','published-editions.json','published-prestige.json']){
 fs.copyFileSync(path.join(root,'data',name),path.join(data,name));
}
for(const name of ['bootstrap','editions','hideout','items-lite','map-spawns','prestige','screenshot-task-supplements','verified-pve-task-supplements','sources','tasks-core','tasks-objectives','tasks-rewards']){
 fs.copyFileSync(path.join(root,'data/catalog',name+'.json'),path.join(data,'catalog',name+'.json'));
}
const blank={settings:{logsPath:'',screenshotsPath:'',hotkey:'F11',opacity:85,interval:5,autoScreenshot:false,cleanupScreenshots:false,follow:true},selectedProfile:'',profiles:{},ui:{}};
fs.writeFileSync(path.join(data,'companion.json'),JSON.stringify(blank,null,2)+'\n');
const instructions=`# leaf0329 · 塔科夫助手纯净便携版

适用于 Windows 10/11 64 位、官方塔科夫 PvE / PvP。运行组件已附带，普通使用无需安装 Node.js 或 .NET SDK。

日志自动识别 PvE、普通 PvP 和 PvP 赛季角色。PvP 仅提供实时地图，位置和朝向在每次截图后更新；切回 PvE 沿用原有 PvE 任务进度。

1. 先完整解压到可写文件夹或 U 盘，保留启动程序与 tarkov-integrated 文件夹的相对位置。
2. 双击外面的“启动塔科夫助手.exe”。程序带管理员权限声明，Windows 提示时确认启动。
3. 首次打开进入“本地设置”。选择这台电脑的游戏 Logs 目录和 Screenshots 目录，点击“保存全部设置”。Steam 版的日志目录通常在游戏 build/Logs；以实际文件夹为准。
4. 通过顶部“实时地图”“任务 / 任务树”进入对应界面；F11 显示或隐藏置顶小地图。已有其他程序占用 F11 时可在本地设置中更改。
5. 游戏截图键需要设为 Insert。首次使用默认关闭自动截图；需要定位时在主地图或小地图开启。读取后删除游戏截图的选项也默认关闭，可在本地设置中自行开启。

同一任务的所有未完成目标点会同时显示。勾选完成一个目标只移除该目标的点位，其他目标继续显示。

2026-12-30 更新（2.6.0）：修复“更新公开数据”对上游 @tt: 词条占位符的还原支持并刷新至 1.4.0.0 / 1.4.0.1（overlay 1.245）：登记新地图 End_of_line（官译“末路”，同步日志名单）、藏身处冬季圣诞树（30 项节日配方）、森林通往末路的 2 处新转移点及新撤离点（含 7 处 UN ... V-Ex 与被淹没的地下室 / Flooded Basement 降水位/无包说明）。破冰船更新为 tarkov.dev 新版 13 层校准瓦片（Engine Room (-3) 至 Bridge Roof (9)）并修复稀疏瓦片边缘 404 导致底图消失的问题。末路底图尚待校准发布，选中时在主窗与小窗显示已公开的撤离点与撤离条件、转移点与钥匙摘要。地图「图层 → 第二赛季文件」已更新为第二赛季（UNTAR Control）10 张地图共 250 处已核实参考刷点（含 73 处多类混合多色点与点击中文「点位提示」/状态；101 处沿用官方三维坐标的重合点，149 处由社区图与官方锚点平面校准，配准 RMS 0.45m–5.38m，已剔除存疑点并移除空心旧参考点；破冰船、迷宫与末路暂不猜测标注）。主窗口顶部“活动攻略”升级为多标签页，新增 1.4.0.0 / 1.4.0.1 末路新图与「指引（The Guiding Hand）」、第二赛季「UNTAR Control」（含仅 PvP 赛季服的 UNTAR 规则、15 项任务与 800 万升燃料跳蚤市场解锁说明）及冬季活动攻略，保留 2026 万圣节归档。个人任务、藏身处、截图和目录设置保留。

2026-11-23 更新（2.5.0）：新增“图层 → 第一赛季文件”，默认关闭。收录 11 张地图的 333 处公开参考位置，8 类常规通行证文件使用不同颜色，7 处混合位置使用多色点；图例收在图层菜单内，文件名称仅在点击后显示。点位随楼层筛选，主窗口与小地图同步开关，并记住本机选择。点位于 2026-11-23 与公开资料 1.185 核对，PvE/PvP 坐标一致。破冰船的公开接口未收录文件坐标，社区数据存在明显越界坐标和楼层冲突，本版暂不导入；未把不确定点位当成确定刷点。参考位置不代表本局已刷新。个人任务、藏身处、截图和目录设置保留。

2026-11-18 更新（2.4.0）：在“图层”中开启“邪教徒”，以淡红色范围圈查看海关、森林、海岸线、夜间工厂和中心区 21+ 的公开参考位置；名称仅在点击后出现，详情含时段和来源。红圈不代表本局已经刷新，也不显示 NPC 实时位置。工厂、实验室、立交桥、中心区地面、迷宫和灯塔提供已对齐的插画底图，默认开启“地形底图”；工厂、实验室与立交桥已拆分楼层。未支持的楼层沿用原楼层底图。海关、森林、海岸线、储备站、街区的资料包原图可在“图层 → 资料包原图”中全屏查阅、拖动和缩放；这五张原图尚未可靠校准，定位与任务点继续使用主地图。开启跟随时按截图高度切层，关闭跟随可自由规划。灯塔使用 RE3MR v1.7，其来源标注为约 20 米精度的初步校准；其他新图也未在真实战局逐点验收。插画印刷的物资、撤离文字可能早于当前游戏，动态任务与撤离资料仍以主地图点位详情和游戏提示为准。

2026-11-15 更新（2.3.0）：补入「逐光而行」缺失的 10 项任务，并修正其与「邂逅」的前后置关系；另补 BTR 司机任务、「买票上船！」及 PvE 第 2–6 次转生的「新起点」。完整目标、钥匙选择关系和有来源的参考点位已附带。公开资料刷新会保留仍未由上游提供的真实任务补充。新位置尚未在真实战局逐点验收，未把临时活动或竞技场独立任务当作常驻任务导入。

2026-10-30 更新：地图中可选择工厂疫区与实验室疫区。主窗口顶部“活动攻略”提供四项万圣节任务的完整目标、前置与社区来源，核对日期为 2026-10-30；尚未核实的编号、模式和精确坐标会注明，不改动个人进度。活动地图的装修和点位未逐处实战验收。

工具栏新增默认开启的“转移点”开关。紫色箭头标注“转移至目的地图”，按楼层显示；点击可查看该点的目的地、楼层和公开条件。未翻译的条件编号不会作为说明显示，也不会被误写成无条件。转移点资料于 2026-11-03 与公开接口复核，未伪造活动地图的转移点。

小地图顶部改为紧凑两行；转移点、钥匙房、撤离阵营、出生点、配色和地图设置默认收进“图层”菜单。点击“图层”展开，点回地图或按 Esc 收起；重新显示小窗时也会收起。地图和楼层选择保留在顶栏，长名称省略显示，缩小窗口时不再挤成多行。

地图工具栏的“钥匙房”按钮可开关当前楼层的钥匙房标点，点击钥匙可查看所需钥匙和楼层。点击撤离点名称或圆点，可查看撤离条件、阵营和所在楼层；未收录的限制会明确提示。以游戏本局撤离列表确认是否开放。

左键拖动地图，滚轮缩放，Ctrl + 滚轮或顶部楼层菜单切换楼层。关闭“跟随”即可规划路线，右下角重置按钮显示全图。点击商人头像和任务名称查看当前点位对应的目标、地点名称和任务钥匙；点击“展开完整任务”可查看其他目标。关闭主窗口会停止本助手服务，小地图的关闭按钮仅隐藏小地图。

任务和藏身处进度均为空白，不含原使用者的游戏角色、目录设置、浏览器缓存、截图、诊断日志或备份。使用后，自己的进度和设置保存在 tarkov-integrated/data，移动到其他电脑后重新选择日志和截图目录。分享给下一个人时请使用原始纯净压缩包。

小窗输入组件位于 runtime/overlay/CompanionOverlay.dll，源码为 native/overlay-input.c。需要重新编译时运行 scripts/build-overlay.ps1，构建电脑需有 Microsoft C++ Build Tools（x64）与 Windows 10 SDK。普通使用已附带编译结果，无需安装构建工具。

公开任务资料和 SVG 地图已附带；部分地图瓦片、头像与资料链接需要联网。可通过“更新公开数据.cmd”更新公开游戏资料。

保留 leaf0329 标识和完整来源声明。本地整合源码采用 AGPL-3.0-only，见 tarkov-integrated/LICENSE；第三方代码与素材的许可见 THIRD-PARTY-NOTICES.md。源码位于 source、native、desktop，构建和数据脚本位于 scripts；未附带开发依赖缓存和 .NET SDK。前端构建要求见 source/tracker/package.json，日志组件构建文件为 native/LocalMonitor.csproj。
`;
fs.writeFileSync(path.join(output,'使用说明.md'),instructions);
fs.writeFileSync(path.join(app,'使用说明.md'),instructions);
let files=0,bytes=0;
function inspect(folder){for(const entry of fs.readdirSync(folder,{withFileTypes:true})){const file=path.join(folder,entry.name);if(entry.isDirectory())inspect(file);else{files++;bytes+=fs.statSync(file).size;}}}
inspect(output);
console.log(JSON.stringify({output,files,MiB:Math.round(bytes/1024/1024*10)/10,profiles:0,automaticScreenshots:false,automaticDeletion:false}));
