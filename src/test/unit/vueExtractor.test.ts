import * as assert from 'assert';
import { createTextDocument } from '../mock/vscode';
import { extractVueStrings } from '../../utils/vueExtractor';
import type { ExtractOptions } from '../../utils/stringExtractor';

async function extract(source: string, options?: ExtractOptions) {
    const doc = createTextDocument(source, 'vue');
    return (await extractVueStrings(doc, options)).map(match => doc.getText(match.range));
}

suite('Vue single-file components', () => {
    test('static text and attributes only, including nested templates', async () => {
        const source = `<template><p title="简体" :id="'绑定'" @click="打开('测试')">😀欢迎{{ 用户.姓名 }}登录</p>
            <!--注释--><template v-if="显示"><span>网络</span></template></template>`;
        assert.deepStrictEqual(await extract(source), ['"简体"', '😀欢迎', '登录', '网络']);
        assert.deepStrictEqual(await extract(source, { excludeNames: ['title', 'span'] }), ['😀欢迎', '登录']);
    });
    test('script and setup use original offsets and preserve expressions', async () => {
        const source = '<script>const a = "简体"</script>\r\n<script setup lang="ts">/** 文档 */ const b: string = `欢迎${用户名}登录`</script>';
        assert.deepStrictEqual(await extract(source), ['"简体"', '欢迎', '登录']);
        assert.deepStrictEqual(await extract(source, { includeLiteralExpression: false, includeDocComment: true }), ['/** 文档 */']);
    });
    test('multiple CSS blocks omit bindings and comments', async () => {
        const source = '<style scoped>.a{content:"网络";color:v-bind("主题.颜色")}</style><style>/*注释*/.b{content:"软件"}</style>';
        assert.deepStrictEqual(await extract(source, { includeDocComment: true }), ['"网络"', '"软件"']);
    });
    test('unsupported blocks, external sources and incomplete templates', async () => {
        assert.deepStrictEqual(await extract('<template lang="pug">p 简体</template><script src="软件.js"/><style lang="scss">a{content:"测试"}</style><i18n>软件</i18n>'), []);
        assert.deepStrictEqual(await extract('<template>简体{{ 测试</template>'), []);
    });
});
