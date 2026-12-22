/** リポジトリ内のパスの扱い（公開する相対パスの形と、読んでよい範囲の判定）。 */
import fs from 'fs';
import path from 'path';

/** root からの相対パス。区切りは OS によらず `/` にする（Windows でも `docs/a.md` の形で公開する）。 */
export const toRepoPath = (root: string, abs: string, p: Pick<path.PlatformPath, 'relative' | 'sep'> = path): string =>
  p.relative(root, abs).split(p.sep).join('/');

/**
 * root 配下にある Markdown の実体の絶対パスを返す。範囲外、Markdown 以外、存在しない場合は null。
 * リンクをたどった先で判定するので、リポジトリ内のリンク経由でも外のファイルや .env などは読めない。
 */
export const resolveRepoMarkdown = (root: string, file: string): string | null => {
  let realRoot: string;
  let realFile: string;
  try {
    realRoot = fs.realpathSync(root);
    realFile = fs.realpathSync(path.join(root, file));
  } catch {
    return null;
  }
  const rel = path.relative(realRoot, realFile);
  // `..notes.md` のような名前は範囲内なので、親ディレクトリを指す `..` だけを外とみなす
  const isInside = rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
  return isInside && rel.toLowerCase().endsWith('.md') ? realFile : null;
};
