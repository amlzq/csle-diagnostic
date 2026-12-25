<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://csle.zeaon.dev/images/csle-dark.svg">
    <img src="https://csle.zeaon.dev/images/csle.svg" width="120" height="120" alt="Chinese Expression Diagnostic">
  </picture>
</p>

Language: English | [简体中文](./README.zh-CN.md)

Diagnoses whether string literal expressions contain Chinese characters, and can quickly convert them between the usage of different Chinese regions.

[User Guide](https://csle.zeaon.dev/docs/?p=vse)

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
- JavaScript and TypeScript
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

If you want more supported languages, open an [issue](https://github.com/amlzq/csle-diagnostic/issues).

### Select IDE

[VSCode extension](https://marketplace.visualstudio.com/items?itemName=amlzq.csle-diagnostic)

[IntelliJ plugin](https://plugins.jetbrains.com/plugin/26834-chinese-expression-inspection)

### Thanks

[opencc-js](https://github.com/nk2028/opencc-js)

### License

[Apache License 2.0](./LICENSE)
