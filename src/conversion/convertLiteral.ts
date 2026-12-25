// Keep placeholders and escapes out of both dictionary matching and OpenCC.
// Language parsers handle nested expressions before this formatting step.
const protectedToken = /\\(?:u\{[\da-f]+\}|u[\da-f]{4}|x[\da-f]{2}|[\s\S])|\$\{[^{}\r\n]*\}|\{\{[^{}\r\n]*\}\}|\{[\p{L}\p{N}_.-]+(?::[^{}\r\n]*)?\}|%(?:\([^)\r\n]+\)|\d+\$)?[-+0 #]*\d*(?:\.\d+)?[a-z%]|\$[\p{L}_][\p{L}\p{N}_]*/giu;

function convertText(text: string, converter: (value: string) => string): string {
    let result = '';
    let start = 0;
    for (const match of text.matchAll(protectedToken)) {
        if (match.index! > start) {result += converter(text.slice(start, match.index));}
        result += match[0];
        start = match.index! + match[0].length;
    }
    return start < text.length ? result + converter(text.slice(start)) : result;
}

/** Shared by Quick Fix and workspace scans. Only convert the literal body. */
export function convertLiteral(original: string, converter: (text: string) => string): string {
    if (original.startsWith('<<<')) {
        const first = original.indexOf('\n');
        const last = original.lastIndexOf('\n');
        if (first < 0 || last <= first) {return original;}
        return original.slice(0, first + 1) + convertText(original.slice(first + 1, last), converter)
            + original.slice(last);
    }
    const prefix = /^(?:r)?("""|'''|["'`])/.exec(original);
    if (prefix && original.endsWith(prefix[1]) && original.length >= prefix[0].length + prefix[1].length) {
        return prefix[0] + convertText(original.slice(prefix[0].length, -prefix[1].length), converter) + prefix[1];
    }
    return convertText(original, converter);
}
