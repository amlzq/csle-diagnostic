# Unreleased

- Refresh diagnostics when conversion settings or dictionaries change during a scan, and ignore unrelated settings changes.

- Clear old entries when switching dictionary folders. Preserve unrelated edits made while adding an entry and stop writes when reading the dictionary fails.

## 1.0.0

- Read region settings saved in English, Simplified Chinese or Traditional Chinese regardless of the current display language. Matching source and target regions now consistently skip conversion.
- Exclude local logs, development files and unused native parser binaries from the extension package.

- Reduce repeated work and release parser memory during workspace scans. Report completed files accurately and stop sooner on cancellation.
- Keep results available when applying edits fails. Report how many files could not be saved after edits were applied.

- Preserve common placeholders and escapes during conversion, including custom dictionary matching. Skip nested expressions in JavaScript/TypeScript, Dart, Python and PHP interpolation. Avoid unchanged suggestions and keep PHP statement terminators outside edits.

- Check Vue template text and static attributes, JS/TS scripts and CSS strings in the editor and workspace scans. Preserve interpolations, directives and CSS bindings.

- Check XML text, CDATA and attribute values in the editor and workspace scans. Exclude elements or attributes by name.
- Support JSONC comments and trailing commas. Check only string values in JSON and JSONC, preserving keys.
- Check YAML and Properties values in the editor and workspace scans. Exclude YAML keys or dotted paths and Properties keys.

- Updated the extension icon.

# 0.4.0

- Simplified the README descriptions.
- Updated the extension's marketplace listing.
- Removed the dictionary file path from the dictionary panel.

# 0.3.0

- Added a custom dictionary: define your own word conversions, add entries from the right-click menu or quick fix, and manage them in one panel. Custom entries take priority over the built-in conversion, and the dictionary can be shared with your team.
- Added the "Exclude Names By Language" setting to skip names in one language only.
- Removed the old `excludeMethods` setting; use "Exclude Names" instead.

# 0.2.0

- Added "Diagnostic All Files" to check a whole project or folder at once, review the results, and accept all changes in one click, with an optional auto-check when a project opens.

# 0.1.1

- Internal: split integration tests by language and add a unit test suite.
- Internal: remove stale test artifact and clean `out` before compile/publish to avoid duplicate test runs.
- Internal: downgrade AST parse error log to debug level to reduce noise.

# 0.1.0

- Support checking and converting Documentation Comment.
- Support checking and converting HTML tags in HTML files.
- Support checking and converting CSS tags in CSS files.
- Support checking and converting JSON values in JSON files.

# 0.0.4

- Improve parser initialization stability for Dart / PHP / Python (tree-sitter runtime prewarm + error recovery).

# 0.0.3

- Support checking and converting tag attribute values in JSX/TSX files.

# 0.0.2

- Fixed bugs.

# 0.0.1

- Added basic features of plugins: diagnoses, quick fix, and setting.
