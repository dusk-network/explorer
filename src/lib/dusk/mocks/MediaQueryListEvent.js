export default class MediaQueryListEvent extends Event {
  #matches;

  #media;

  /**
   * @param {string} type
   * @param {MediaQueryListEventInit} options
   */
  constructor(type, options) {
    const { bubbles, cancelable, composed } = options;

    super(type, { bubbles, cancelable, composed });

    this.#matches = options.matches;
    this.#media = options.media;
  }

  get matches() {
    return this.#matches;
  }

  get media() {
    return this.#media;
  }
}
