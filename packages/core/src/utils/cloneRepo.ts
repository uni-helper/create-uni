import type { UnCustomTempValue } from '@create-uni/config/src/type'
import { execFile } from 'node:child_process'
import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import { replaceProjectName } from './setPackageName'

async function removeGitFolder(localPath: string): Promise<void> {
  const gitFolderPath = join(localPath, '.git')
  await fs.rm(gitFolderPath, { recursive: true, force: true })
}

async function clearDirectoryContents(localPath: string): Promise<void> {
  try {
    const entries = await fs.readdir(localPath)
    await Promise.all(entries.map(entry => fs.rm(join(localPath, entry), { recursive: true, force: true })))
  }
  catch {
    // 目录不存在或已清空时忽略
  }
}

async function cloneRepo(gitUrls: string[], localPath: string): Promise<void> {
  let lastError: unknown = null

  for (let i = 0; i < gitUrls.length; i++) {
    const gitUrl = gitUrls[i]
    const timeout = i < gitUrls.length - 1 ? 30_000 : 120_000
    try {
      await new Promise<void>((resolve, reject) => {
        execFile('git', ['clone', '--depth', '1', ...gitUrl.split(' '), localPath], { timeout }, async (error) => {
          if (error) {
            reject(error)
            return
          }

          try {
            await removeGitFolder(localPath)
            resolve()
          }
          catch (error) {
            reject(error)
          }
        })
      })
      return
    }
    catch (error) {
      lastError = error
      await clearDirectoryContents(localPath)
    }
  }

  if (lastError)
    throw lastError instanceof Error ? lastError : new Error(String(lastError))
}

function getRepoUrlList(url: UnCustomTempValue['url']) {
  const { github, gitee } = url
  // 返回一个数组优先使用 gitee，没有则使用 github的镜像地址githubfast.com，最后使用 github
  return [gitee, github?.replace('github.com', 'githubfast.com'), github].filter(Boolean) as string[]
}

export async function dowloadTemplate(data: UnCustomTempValue, name: string, root: string) {
  const repoUrlList = getRepoUrlList(data.url)
  try {
    await cloneRepo(repoUrlList, root)
  }
  catch (error) {
    throw new Error(`模板创建失败！\n${error instanceof Error ? error.message : error}`)
  }

  replaceProjectName(root, name)
}
