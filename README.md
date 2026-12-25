<p align="center">
  <img src="./icon.png" width="120" height="120" alt="Chinese Expression Diagnostic">
</p>

Language: English | [简体中文](./README.zh-CN.md)

Check Chinese text in code and resource files. Convert 软件和网络 to 軟體和網路 for Taiwan or 軟件和網絡 for Hong Kong.

[User guide](https://csle.zeaon.dev/docs/?p=vse) · [Install the extension](https://marketplace.visualstudio.com/items?itemName=amlzq.csle-diagnostic)

### Quick start

1. Install the extension in VS Code 1.75 or later. The default conversion is Simplified Chinese to Chinese (Taiwan).
2. Enter `const label = "网络";` in a JavaScript file. Place the cursor on 网络 and press `Ctrl+.` (`⌘.` on macOS). Choose the conversion to get `"網路"`.
3. Search settings for `@ext:amlzq.csle-diagnostic` to change regions. To review workspace edits, enable `cslediagnostic.previewBeforeApply` and run **Diagnostic All Files** from the Command Palette. Automatic saving is off by default.

![Quick fix](./screenshots/quick-fix.png)

### Features

- **Live diagnostics**: Flag Chinese characters in string literals as you type and optionally check documentation comments in supported languages.
- **Quick fixes**: Convert characters and regional wording between Simplified Chinese, Traditional Chinese (Taiwan or Hong Kong), and general Traditional Chinese.
- **Placeholder protection** preserves common placeholders such as `{name}`, `%s`, `{{ user }}` and escape sequences such as `\n`. Dictionary entries match only within the surrounding text.
- **Regional settings**: Choose one variant to check and a different one to convert to.
- **Exclusion rules**: Skip specific keys, tags, and function arguments globally or by language.
- **Custom dictionary**: Override built-in mappings for each target variant, import and export entries, and share dictionaries through the project repository.
- **Batch checks**: Review workspace or folder results individually or accept all changes at once, with undo available before saving.
- **Automatic checks**: Optionally scan the workspace when a project opens (off by default).

### Supported languages

- CSS
- Dart
- HTML
- JavaScript / TypeScript (JSX / TSX)
- JSON / JSONC
- PHP
- Properties
- Python
- Vue
- XML
- YAML

Vue single-file components support static template text and attributes, JS/TS scripts (including `setup`), and CSS strings. Interpolations, directive expressions and CSS `v-bind()` are skipped. External blocks and non-HTML/CSS preprocessors are skipped.

JSON and JSONC check string values only. Exclude keys or dotted paths such as `app.title`. XML checks text, CDATA and attributes. Exclude an element by name to skip its subtree, or exclude an attribute by name.

YAML and Properties checks preserve keys and comments. Use `cslediagnostic.excludeNamesByLanguage` to exclude YAML keys or dotted paths and full Properties keys.

### Workspace example

Add these settings to `.vscode/settings.json` to exclude names by language and preview batch edits.

```json
{
  "cslediagnostic.excludeNamesByLanguage": {
    "javascript": "console.log",
    "yaml": "app.title",
    "properties": "app.title",
    "vue": "id, class"
  },
  "cslediagnostic.previewBeforeApply": true
}
```

![Workspace results](./screenshots/check-all-files.png)

If you want more supported languages, open an [issue](https://github.com/amlzq/csle-diagnostic/issues).

### Select IDE

[VSCode extension](https://marketplace.visualstudio.com/items?itemName=amlzq.csle-diagnostic)

[IntelliJ plugin](https://plugins.jetbrains.com/plugin/26834-chinese-expression-inspection)

### Thanks

[opencc-js](https://github.com/nk2028/opencc-js)

### License

[Apache License 2.0](./LICENSE)
