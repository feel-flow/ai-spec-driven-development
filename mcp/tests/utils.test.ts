import { describe, it, expect } from 'vitest';
import { splitSections, parseScalar, parseFrontMatter, buildGlossary } from '../src/utils.js';

// ---------- splitSections ----------
describe('splitSections', () => {
  it('空文字列からは1つの空セクションを返す', () => {
    const result = splitSections('');
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('');
  });

  it('## 見出しで正しく分割する', () => {
    const md = `# Title\nIntro text\n## Section A\nContent A\n## Section B\nContent B`;
    const result = splitSections(md);
    expect(result).toHaveLength(3); // intro + A + B
    expect(result[0].title).toBe('');
    expect(result[1].title).toBe('Section A');
    expect(result[1].content).toContain('Content A');
    expect(result[2].title).toBe('Section B');
    expect(result[2].content).toContain('Content B');
  });

  it('## のみの見出し（レベル2）で分割し、### は無視する', () => {
    const md = `## Top\n### Sub\nDetail\n## Another`;
    const result = splitSections(md);
    expect(result).toHaveLength(2);
    expect(result[0].title).toBe('Top');
    expect(result[0].content).toContain('### Sub');
    expect(result[1].title).toBe('Another');
  });

  it('file フィールドは常に空文字列', () => {
    const result = splitSections('## Test\nContent');
    for (const s of result) {
      expect(s.file).toBe('');
    }
  });

  const titles = (md: string): string[] => splitSections(md).map(s => s.title);

  it.each(['```', '~~~', '   ```'])('コードブロック（%j）の中の ## では切らず、閉じた後の ## で切る', fence => {
    const code = `${fence}bash\n## コメント\necho hi\n${fence}`;
    const result = splitSections(`## A\n${code}\n## B\nend`);
    expect(result).toEqual([
      { file: '', title: 'A', content: code },
      { file: '', title: 'B', content: 'end' },
    ]);
  });

  it.each([
    ['開始より短い記号', '````md\n```\n## x\n```\n## y\n````'],
    ['別の種類の記号', '~~~\n```\n## x\n~~~'],
    ['後ろに文字がある記号', '```\n```bash\n## x\n```'],
  ])('%sではコードブロックを閉じない', (_label, code) => {
    expect(titles(`## A\n${code}\n## B`)).toEqual(['A', 'B']);
  });

  it('開始より長い記号でもコードブロックを閉じる', () => {
    expect(titles('## A\n```\n## x\n`````\n## B')).toEqual(['A', 'B']);
  });

  it.each([
    ['1 行で完結する ```x```', '```x```'],
    ['記号が 2 つだけの行', '``'],
    ['4 つ以上の空白の後ろの記号', '    ```'],
  ])('%sはコードブロックの開始とみなさない', (_label, line) => {
    expect(titles(`## A\n${line}\n## B`)).toEqual(['A', 'B']);
  });

  it.each([
    ['リスト記号と同じ行で始まる', '- ~~~\n  code\n  ~~~'],
    ['項目の途中で始まり、終わりの行が深く字下げされている', '\n- item\n\n  ~~~\n  code\n    ~~~'],
    ['番号付きの項目で始まる', '1. ~~~\n   code\n   ~~~'],
    ['閉じ忘れたまま項目が終わる', '- item\n\n  ```\n  code'],
    ['続きの行がタブで字下げされている', '- item\n\n  ~~~\n\tcode\n  ~~~'],
    ['字下げせずに続けた段落の後ろで始まる', '- item\ntext\n\n  ~~~\n  code\n    ~~~'],
  ])('リスト項目の中のコードブロック（%s）は、後ろの ## に影響しない', (_label, list) => {
    expect(titles(`## A\n${list}\n\n## B`)).toEqual(['A', 'B']);
  });

  it('リスト項目の後ろの、行頭から始まるコードブロックの中では切らない', () => {
    expect(titles('## A\n- item\n\n```\n## x\n```\n## B')).toEqual(['A', 'B']);
  });

  it('リスト項目が終わった行から、次のコードブロックを読み直す', () => {
    expect(titles('## A\n- ```\n  code\n```\n## x\n```\n## B')).toEqual(['A', 'B']);
  });

  it.each([
    ['空の項目の直後に、項目に入らない字下げで始まる', '-\n ~~~\n## x\n~~~'],
    ['段落の続きになる番号の後ろで始まる', 'text\n2. foo\n   ```\n## x\n   ```'],
    ['空白入りの区切り線の後ろで始まる', '* * *\n  ```\n## x\n  ```'],
    ['記号と全角空白だけの行を含む', '~~~\n~~~\u3000\n## x\n~~~'],
  ])('リスト項目の外のコードブロック（%s）の中では切らない', (_label, code) => {
    expect(titles(`## A\n${code}\n\n## B`)).toEqual(['A', 'B']);
  });

  it.each([
    ['## ', '## x'],
    ['閉じないコードブロックの記号', '```'],
  ])('HTML コメントの中の%sは、節の区切りに影響しない', (_label, line) => {
    expect(titles(`## A\n<!--\n${line}\n-->\n\n## B`)).toEqual(['A', 'B']);
  });

  it.each([
    ['~~~ で始まる要約', 'summary: >-\n  ~~~ で始まるコード例'],
    ['``` で始まる行のある要約', 'summary: |\n  例\n  ```ts の例'],
    ['<!-- で始まる要約', 'summary: >-\n  <!-- 補足'],
    ['2 行目が空行のときの要約', '\nsummary: >-\n  ~~~ で始まるコード例'],
  ])('front matter の中の %sは、本文の節の区切りに影響しない', (_label, meta) => {
    const front = `---\n${meta}\n---\n`;
    expect(splitSections(`${front}\n## A\n本文`)).toEqual([
      { file: '', title: '', content: front },
      { file: '', title: 'A', content: '本文' },
    ]);
  });

  it.each([
    ['区切り線で始まる文書', '---\n\n## A\n\n---\n\n## B'],
    ['区切り線のすぐ下に本文がある文書', '---\ntext\n\n## A\n\n---\n\n## B'],
    ['区切り線で始まり、コードブロックの中に --- がある文書', '---\n\n## A\n```yaml\n---\nx: 1\n---\n```\n\n## B'],
    ['front matter を閉じる行に空白が付き、本文に区切り線がある文書', '---\ntitle: x\n--- \n\n## A\n\n---\n\n## B'],
  ])('%sでも、見出しを落とさない', (_label, text) => {
    expect(titles(text)).toEqual(['', 'A', 'B']);
  });

  it('単独の CR を含む行があっても、行の数え方がずれない', () => {
    expect(splitSections('a\rb\n## B\nend')).toEqual([
      { file: '', title: '', content: 'a\rb' },
      { file: '', title: 'B', content: 'end' },
    ]);
  });

  it('閉じ忘れたコードブロックの後ろは、文書の末尾まで同じ節になる', () => {
    expect(titles('## A\n```\ncode\n\n## B')).toEqual(['A']);
  });
});

// ---------- parseScalar ----------
describe('parseScalar', () => {
  it('空配列 "[]" を空配列に変換', () => {
    expect(parseScalar('[]')).toEqual([]);
  });

  it('配列 "[a, b, c]" をパース', () => {
    expect(parseScalar('[a, b, c]')).toEqual(['a', 'b', 'c']);
  });

  it('true/false をbooleanに変換', () => {
    expect(parseScalar('true')).toBe(true);
    expect(parseScalar('false')).toBe(false);
  });

  it('数値文字列を数値に変換', () => {
    expect(parseScalar('42')).toBe(42);
    expect(parseScalar('0')).toBe(0);
  });

  it('それ以外は文字列のまま返す', () => {
    expect(parseScalar('hello world')).toBe('hello world');
  });

  it('前後の空白をトリムする', () => {
    expect(parseScalar('  42  ')).toBe(42);
    expect(parseScalar('  true  ')).toBe(true);
  });
});

// ---------- parseFrontMatter ----------
describe('parseFrontMatter', () => {
  it('front matterがない場合は空metaと全体をbodyとして返す', () => {
    const result = parseFrontMatter('Just some text');
    expect(result.meta).toEqual({});
    expect(result.body).toBe('Just some text');
  });

  it('基本的なfront matterをパースする', () => {
    const raw = `---\ntitle: Hello\nstatus: draft\nversion: 1\n---\nBody content`;
    const result = parseFrontMatter(raw);
    expect(result.meta.title).toBe('Hello');
    expect(result.meta.status).toBe('draft');
    expect(result.meta.version).toBe(1);
    expect(result.body).toBe('Body content');
  });

  it('閉じ境界がない場合は空metaを返す', () => {
    const raw = `---\ntitle: Hello\nno closing`;
    const result = parseFrontMatter(raw);
    expect(result.meta).toEqual({});
    expect(result.body).toBe(raw);
  });

  it('配列値をパースする', () => {
    const raw = `---\ntags: [api, backend]\n---\nContent`;
    const result = parseFrontMatter(raw);
    expect(result.meta.tags).toEqual(['api', 'backend']);
  });

  it('リスト形式の配列をパースする', () => {
    const raw = `---\nowners:\n  - alice\n  - bob\n---\nContent`;
    const result = parseFrontMatter(raw);
    expect(result.meta.owners).toEqual(['alice', 'bob']);
  });

  it('空値と >- をパースする', () => {
    const raw = `---\nempty:\nsummary: >-\n---\nContent`;
    const result = parseFrontMatter(raw);
    expect(result.meta.empty).toBe('');
    expect(result.meta.summary).toBe('');
  });

  const metaOf = (...lines: string[]): Record<string, unknown> => parseFrontMatter(['---', ...lines, '---', 'Body'].join('\n')).meta;

  it.each(['>-', '>', '>+'])('%s は続きの行を空白でつなぎ、空行を改行にする', style => {
    expect(metaOf(`summary: ${style}`, '  1 行目', '  2 行目', '', '  次の段落', '', 'riskLevel: medium'))
      .toEqual({ summary: '1 行目 2 行目\n次の段落', riskLevel: 'medium' });
  });

  it.each(['|-', '|', '|+'])('%s は改行と字下げを残す', style => {
    expect(metaOf(`summary: ${style}`, '  1 行目', '    字下げ', '', '  次の段落', '', 'riskLevel: medium'))
      .toEqual({ summary: '1 行目\n  字下げ\n\n次の段落', riskLevel: 'medium' });
  });

  it('複数行の値の中にある「- 」や「key: value」の形の行も、値の一部として読む', () => {
    expect(metaOf('title: T', 'summary: |', '  - 項目', '  status: draft', '  # 見出し', 'tags: [a, b]', 'owners:', '  - alice'))
      .toEqual({ title: 'T', summary: '- 項目\nstatus: draft\n# 見出し', tags: ['a', 'b'], owners: ['alice'] });
  });

  it('front matter の最後にある複数行の値も読み、本文には影響しない', () => {
    expect(parseFrontMatter('---\r\nsummary: >-\r\n  要約\r\n---\r\nBody')).toEqual({ meta: { summary: '要約' }, body: 'Body' });
  });

  it.each(['> 1 行の値', '| 1 行の値', '>-1', 'a > b'])('記号の後ろに文字がある値（%s）は、1 行の値のまま返す', value => {
    expect(metaOf(`summary: ${value}`)).toEqual({ summary: value });
  });
});

// ---------- buildGlossary ----------
describe('buildGlossary', () => {
  it('箇条書き形式の用語をパースする', () => {
    const md = `- SSOT: Single Source of Truth\n- MVP: Minimum Viable Product`;
    const result = buildGlossary(md);
    expect(result['SSOT']).toBe('Single Source of Truth');
    expect(result['MVP']).toBe('Minimum Viable Product');
  });

  it('### 見出し形式の用語をパースする', () => {
    const md = `### API\n\nApplication Programming Interface`;
    const result = buildGlossary(md);
    expect(result['API']).toBe('Application Programming Interface');
  });

  it('括弧付き見出しから用語を抽出する', () => {
    const md = `### SSOT (Single Source of Truth)\n\n唯一の信頼できる情報源`;
    const result = buildGlossary(md);
    expect(result['SSOT']).toBe('唯一の信頼できる情報源');
  });

  it('空文字列からは空のGlossaryを返す', () => {
    const result = buildGlossary('');
    expect(result).toEqual({});
  });

  it('箇条書きと見出しが混在する場合、箇条書きが優先される', () => {
    const md = `- API: REST interface\n\n### API\n\nApplication Programming Interface`;
    const result = buildGlossary(md);
    expect(result['API']).toBe('REST interface');
  });
});
