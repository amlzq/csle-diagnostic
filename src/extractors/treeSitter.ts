import * as path from 'path';
import { Language, Parser, type Tree } from 'web-tree-sitter';

type Grammar = 'css' | 'dart' | 'html' | 'php' | 'python';

const modules = path.resolve(__dirname, '../../node_modules');
const parsers = new Map<Grammar, Promise<Parser>>();
let runtime: Promise<void> | undefined;

function initialize() {
    return runtime ??= Parser.init({
        locateFile: () => path.join(modules, 'web-tree-sitter', 'tree-sitter.wasm'),
    });
}

export async function prewarmTreeSitterRuntime(): Promise<void> {
    try {
        await initialize();
    } catch { /* The extension can still check languages that use other parsers. */ }
}

async function loadParser(grammar: Grammar): Promise<Parser> {
    await initialize();
    const name = 'tree-sitter-' + grammar;
    const language = await Language.load(path.join(modules, name, name + '.wasm'));
    const parser = new Parser();
    parser.setLanguage(language);
    return parser;
}

/** Parsers are shared, but the caller owns the tree and must delete it after traversal. */
export async function parseTree(grammar: Grammar, text: string): Promise<Tree | null> {
    let parser = parsers.get(grammar);
    if (!parser) {
        parser = loadParser(grammar);
        parsers.set(grammar, parser);
    }
    try {
        return (await parser).parse(text);
    } catch {
        return null;
    }
}
