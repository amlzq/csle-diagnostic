<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://csle.zeaon.dev/images/csle-dark.svg">
    <img src="https://csle.zeaon.dev/images/csle.svg" width="120" height="120" alt="中文表达式诊断">
  </picture>
</p>

语言: 简体中文 | [English](./README.md)

诊断字符串字面量表达式是否包含中文汉字，并可以在中文各地区的习惯用语（大陆、台湾、香港）之间快速转换。

[使用文档](https://csle.zeaon.dev/docs/?p=vse)

### 功能

- **实时诊断**：编辑时标出字符串字面量中的中文，也可在支持的语言中检查文档注释。
- **快速转换**：使用快速修复在简体中文、台湾繁体、香港繁体和通用繁体之间转换字形和地区用语。
- **占位符保护**：保留 `{name}`、`%s`、`{{ user }}` 等常见占位符和 `\n` 等转义序列。自定义词典只匹配它们之间的文本。
- **地区设置**：分别选择要检查的地区用语和转换目标，两者需不同。
- **检查规则**：可全局或按语言排除指定的键名、标签和函数调用参数。
- **自定义词典**：按转换目标导入和导出词条，覆盖内置转换规则，并可通过项目仓库与团队共享词典。
- **批量检查**：扫描整个工作区或指定文件夹，可逐条处理或接受全部修改，未保存时可撤销。
- **自动检查**：可在打开项目时自动扫描工作区，默认关闭。

### 支持语言

- CSS
- Dart
- HTML
- JavaScript and TypeScript
- JSON / JSONC
- PHP
- Properties
- Python
- Vue
- XML
- YAML

Vue 单文件组件支持模板静态文本和属性值、JS/TS 脚本（含 `setup`）及 CSS 字符串。跳过插值、指令表达式、CSS `v-bind()`、外部引用块及 Pug、SCSS 等预处理器块。

JSON 和 JSONC 只检查字符串值，可按键名或路径（如 `app.title`）排除。XML 检查文本、CDATA 和属性值，可按元素名排除整个子树，或按属性名排除指定属性。

YAML 和 Properties 只检查值，保留键名和注释。使用 `cslediagnostic.excludeNamesByLanguage` 排除 YAML 键名或路径（如 `app.title`），Properties 按完整键名排除。

如果你想支持更多语言，可以创建 [issue](https://github.com/amlzq/csle-diagnostic/issues)。

### 选择 IDE

[IntelliJ 插件](https://plugins.jetbrains.com/plugin/26834-chinese-expression-inspection)

[VSCode 扩展](https://marketplace.visualstudio.com/items?itemName=amlzq.csle-diagnostic)

### 感谢

[opencc-js](https://github.com/nk2028/opencc-js)

### 许可证

[Apache License 2.0](./LICENSE)
