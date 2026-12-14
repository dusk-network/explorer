export default class MediaQueryListEvent extends Event {
  /** @param {string} type @param {MediaQueryListEventInit} options */
  constructor(type, options) {
    super(type, options);
    this.matches = options.matches;
    this.media = options.media;
  }
}
