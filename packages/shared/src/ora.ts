import process from 'node:process'
import { green } from 'kolorist'

class Ora {
  private message: string
  private interval: NodeJS.Timeout | null
  private frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏']
  private tick = '✔'

  constructor(message: string) {
    this.message = message
    this.interval = null
  }

  start(): Ora {
    let i = 0
    const renderFrame = () => {
      const frame = this.frames[i % this.frames.length]
      process.stdout.write(`\r${green(frame)} ${this.message}`)
      i++
    }
    renderFrame()
    this.interval = setInterval(renderFrame, 100)
    return this
  }

  succeed(message: string): void {
    if (!this.interval)
      return
    clearInterval(this.interval)
    this.interval = null
    const suffix = process.stdout.isTTY ? '\x1B[K' : ''
    process.stdout.write(`\r${green(this.tick)} ${message}${suffix}\n`)
  }
}

export function ora(message: string) {
  return new Ora(message)
}
