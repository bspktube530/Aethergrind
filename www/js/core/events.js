export class Events {
  constructor() { this.handlers = {}; }
  on(name, fn) { (this.handlers[name] ||= []).push(fn); }
  emit(name, data = {}) { for (const fn of this.handlers[name] || []) fn(data); }
}
