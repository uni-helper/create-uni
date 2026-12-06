export class Cancelled extends Error {
  constructor() {
    super('操作已取消')
  }
}
