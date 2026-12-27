# 仓库角色

在换装屋先选左侧或右侧演员，打开「角色库」，点「新角色」复制一个可编辑的角色。设置名字、身体模板、毛色、关联音色与出场动作，点「保存并上场」。选择服饰、配色和动作后重新打开「角色库」，点「导出角色包」即可取出这套造型。

把自定义角色的 `*.character.json` 放进这个目录，重新构建后会作为只读角色出现在换装屋。ID 与名字应唯一。内置角色、仓库角色、本机角色依次优先。冲突的本机记录仍保留在浏览器，移走冲突的仓库文件并重建即可恢复显示。

## 第一版角色包示例

```json
{
  "type": "12bb-character",
  "version": 1,
  "id": "c-peach",
  "name": "桃桃",
  "template": "cat",
  "color": "#f7c497",
  "voiceId": "nova",
  "choices": [[8, 5], [8, 5], [8, 5]],
  "action": 1
}
```

- `id` 是 1 至 64 位的小写字母、数字或连字符，首位为字母。
- `template` 可取 `panda`、`bear`、`rabbit`、`cat`、`puppy`、`fawn`、`fox`、`otter`、`dragon`。毛色为六位十六进制 RGB，保留开头的井号。
- `choices` 中三对整数依次表示服装、头饰、配件。每对依次为单品编号与配色编号。单品编号 0 表示还原，配色仍需有效。动作与单品的编号以工具包中的 `catalog.json` 为准，数组序号从 0 开始。
- `voiceId` 记录音色 ID，无关联时设为 `null`。角色包不含录音。自定义音色请从声音库另行导出到邻近的 `voices` 目录，核对授权后再分发。

模板、默认角色和字段校验见 [profiles.js](../../src/characters/profiles.js)，独立渲染入口为 [runtime.js](../../src/characters/runtime.js)。
