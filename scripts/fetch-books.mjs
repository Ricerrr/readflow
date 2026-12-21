/**
 * 从 GitHub 公版中文书库拉取 10 本古典名著全文，聚合切段后写入 server/src/db/books/*.json
 * 用法：node scripts/fetch-books.mjs
 * 数据源：https://github.com/xp44mm/hanchuancaolu（公共领域古籍整理）
 *
 * 采用 curl 子进程下载（对国内网络更稳），支持断点续传：已存在的章节会跳过。
 */
import fs from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import path from 'node:path'

const run = promisify(execFile)
const REPO = 'xp44mm/hanchuancaolu'
const BRANCH = 'master'
const RAW = `https://raw.githubusercontent.com/${REPO}/${BRANCH}/`
const TREE_API = `https://api.github.com/repos/${REPO}/git/trees/${BRANCH}?recursive=1`
const ROOT = path.resolve()
const OUT_DIR = path.join(ROOT, 'server/src/db/books')
const CACHE_DIR = path.join(ROOT, 'scripts/.book-cache')

// 书名目录 -> 展示书名
const BOOKS = {
  '三國演義': '三国演义',
  '水滸傳': '水浒传',
  '西遊記': '西游记',
  '紅樓夢': '红楼梦',
  '封神演义': '封神演义',
  '儒林外史': '儒林外史',
  '喻世明言': '喻世明言',
  '警世通言': '警世通言',
  '醒世恒言': '醒世恒言',
  '老子': '道德经',
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)) }

async function curlText(url) {
  const { stdout } = await run('curl', ['-sL', '--max-time', '30', '--retry', '2', url], {
    maxBuffer: 20 * 1024 * 1024,
    encoding: 'utf8',
  })
  return stdout
}

async function downloadRaw(relPath, dest) {
  try {
    if ((await fs.stat(dest)).size > 0) return true
  } catch { /* 不存在 */ }
  const url = RAW + encodeURI(relPath)
  const { stdout } = await run('curl', ['-sL', '--max-time', '30', '--retry', '3', '-o', dest, url], {
    encoding: 'utf8',
  })
  if (stdout && /404: Not Found/.test(stdout)) return false
  try {
    return (await fs.stat(dest)).size > 0
  } catch { return false }
}

function splitParagraphs(text, chapterTitle) {
  const clean = text
    .replace(/\r/g, '')
    .replace(/　/g, ' ')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n')
  const sentences = clean.split(/(?<=[。！？；!?])/)
  const paras = []
  let buf = ''
  for (const s of sentences) {
    const piece = s.trim()
    if (!piece) continue
    if (buf.length + piece.length > 260 && buf.length >= 120) {
      paras.push(buf)
      buf = piece
    } else {
      buf += piece
    }
  }
  if (buf.trim()) paras.push(buf.trim())
  return paras.length ? paras : [chapterTitle]
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true })
  await fs.mkdir(CACHE_DIR, { recursive: true })
  console.log('拉取文件树…')
  const tree = JSON.parse(await curlText(TREE_API))
  const blobs = (tree.tree || []).filter((t) => t.type === 'blob' && t.path.endsWith('.txt'))

  for (const [dir, title] of Object.entries(BOOKS)) {
    const files = blobs
      .filter((t) => t.path.startsWith(dir + '/') || t.path === dir + '.txt' || t.path === dir)
      .sort((a, b) => a.path.localeCompare(b.path, 'zh-CN'))
    if (!files.length) { console.log('跳过（无文件）:', dir); continue }

    const chapters = []
    for (const f of files) {
      const fileName = decodeURIComponent(f.path.split('/').pop())
      const cacheFile = path.join(CACHE_DIR, `${title}_${chapters.length}.txt`)
      const ok = await downloadRaw(f.path, cacheFile)
      if (!ok) { console.log('  下载失败:', f.path); continue }
      const raw = await fs.readFile(cacheFile, 'utf8')
      const chapterTitle = fileName.replace(/\.txt$/, '').replace(/^\d+\s*/, '')
      chapters.push({ title: chapterTitle, paragraphs: splitParagraphs(raw, chapterTitle) })
      process.stdout.write('.')
      await sleep(100)
    }
    await fs.writeFile(path.join(OUT_DIR, title + '.json'), JSON.stringify({ title, chapters }), 'utf8')
    console.log(`\n✓ ${title}: ${chapters.length} 回`)
  }
  console.log('\n全部完成，输出目录:', OUT_DIR)
}

main().catch((e) => { console.error(e); process.exit(1) })
