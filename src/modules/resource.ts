import type { Librus } from '../librus.js'

/** Group of API methods */
export class Resource {
  /**
   * @param api Client which makes the requests
   */
  constructor(protected readonly api: Librus) {}
}
