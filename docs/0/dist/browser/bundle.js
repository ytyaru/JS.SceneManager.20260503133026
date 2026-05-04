(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  function __accessProp(key) {
    return this[key];
  }
  var __toCommonJS = (from) => {
    var entry = (__moduleCache ??= new WeakMap).get(from), desc;
    if (entry)
      return entry;
    entry = __defProp({}, "__esModule", { value: true });
    if (from && typeof from === "object" || typeof from === "function") {
      for (var key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(entry, key))
          __defProp(entry, key, {
            get: __accessProp.bind(from, key),
            enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
          });
    }
    __moduleCache.set(from, entry);
    return entry;
  };
  var __moduleCache;
  var __returnValue = (v) => v;
  function __exportSetter(name, newValue) {
    this[name] = __returnValue.bind(null, newValue);
  }
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, {
        get: all[name],
        enumerable: true,
        configurable: true,
        set: __exportSetter.bind(all, name)
      });
  };

  // ../src/js/scene.js
  var exports_scene = {};
  __export(exports_scene, {
    SceneManager: () => SceneManager
  });

  // ../src/lib/typer/dist/esm/ja/bundle.js
  var getObjectType = (v) => {
    if (Object.getPrototypeOf(v) === null)
      return Object;
    if (!("constructor" in v)) {
      throw new TypeError(`想定外の型です。constructorを持っていません。`);
    }
    if (!("name" in v.constructor)) {
      throw new TypeError(`想定外の型です。constructorはnameを持っていません。`);
    }
    return Object === v.constructor ? Object : v.constructor;
  };

  class TypeValue {
    static #primTypes = [Boolean, Number, BigInt, String, Symbol];
    static #primitives = Object.freeze(this.#primTypes.reduce((o, t) => o[t.name.toLowerCase()] = t, {}));
    static get #prims() {
      return this.#primitives;
    }
    static #getPrimType(v) {
      for (let [name, type] of Object.entries(this.#prims)) {
        if (name === typeof v) {
          return type;
        }
      }
      return null;
    }
    static #isConstantType(v) {
      if ([null, undefined].map((x) => x === v))
        return true;
      if (Number.isNaN(v))
        return true;
      return false;
    }
    static valid(v) {
      if (Number.isNaN(v))
        return true;
      if ([null, undefined].some((x) => x === v))
        return true;
      if (typeof v === "function")
        return true;
      throw new TypeError(`型指示値TypeValueはNaN,null,undefinedまたはコンストラクタ関数であるべきです。`);
    }
    static get(v) {
      this.valid(v);
      if (this.#isConstantType(v))
        return v;
      const p = this.#getPrimType(v);
      if (p)
        return p;
      if (Array.isArray(v))
        return Array;
      if (typeof v === "function")
        return Function;
      return getObjectType(v);
    }
    static getName(v) {
      this.valid(v);
      if (v === null)
        return "Null";
      if (v === undefined)
        return "Undefined";
      if (Number.isNaN(v))
        return "NaN";
      return v.name;
    }
  }

  class ValueType {
    static #getTag(v) {
      return Object.prototype.toString.call(v).slice(8, -1);
    }
    static getName(v) {
      if (Number.isNaN(v))
        return "NaN";
      const tag = this.#getTag(v);
      if (tag === "Object")
        return getObjectType(v).name;
      return tag;
    }
  }

  class Typer {
    static get type() {
      return TypeValue;
    }
    static get value() {
      return ValueType;
    }
    static is(type, value, name) {
      this.type.valid(type);
      const typName = this.type.getName(type);
      const valName = this.value.getName(value);
      if (typName !== valName) {
        throw new TypeError(`${typeof name === "string" ? `"${name}" の` : ""}型が不正です。期待: ${typName}, 実際: ${valName}。`);
      }
      return true;
    }
  }

  // ../src/js/scene.js
  class SceneError extends Error {
    constructor(message, options) {
      super(message, options);
      this.name = "SceneError";
    }
  }

  class SceneItem {
    #id;
    #el;
    #build;
    #render;
    constructor(conf) {
      Typer.is(Object, conf, "SceneItem config");
      Typer.is(String, conf.id, "id");
      Typer.is(HTMLElement, conf.el, "el");
      if (conf.build)
        Typer.is(Function, conf.build, "build");
      if (conf.render)
        Typer.is(Function, conf.render, "render");
      this.#id = conf.id;
      this.#el = conf.el;
      this.#build = conf.build;
      this.#render = conf.render;
      this.#el.setAttribute("data-scene-parts-id", this.#id);
      if (this.#build)
        this.#build(this.#el);
    }
    get id() {
      return this.#id;
    }
    get el() {
      return this.#el;
    }
    render(...args) {
      if (this.#render)
        this.#render(this.#el, ...args);
    }
  }

  class Scene {
    #id;
    #el;
    #build;
    #render;
    #setup;
    #items = new Map;
    constructor(conf) {
      Typer.is(Object, conf, "Scene config");
      Typer.is(String, conf.id, "id");
      this.#id = conf.id;
      this.#el = conf.el || document.createElement("div");
      Typer.is(HTMLElement, this.#el, "el");
      this.#build = conf.build;
      this.#render = conf.render;
      this.#setup = conf.setup;
      if (conf.items) {
        Typer.is(Array, conf.items, "items");
        this.#registerItems(conf.items);
      }
      this.#el.setAttribute("data-scene-id", this.#id);
      this.#el.classList.add("is-hidden");
      this.#el.style.contentVisibility = "hidden";
    }
    get id() {
      return this.#id;
    }
    get el() {
      return this.#el;
    }
    get items() {
      return this.#items;
    }
    #registerItems(items) {
      items.forEach((i) => {
        if (this.#items.has(i.id)) {
          throw new SceneError(`場面 "${this.#id}" 内で部品ID "${i.id}" が重複しています。一意なIDを指定してください。`);
        }
        this.#items.set(i.id, new SceneItem(i));
      });
    }
    build() {
      if (this.#build)
        this.#build(this);
    }
    setup() {
      if (this.#setup)
        this.#setup(this);
    }
    render(data = {}) {
      if (data.items) {
        data.items.forEach(({ id, args }) => {
          const item = this.#items.get(id);
          if (!item)
            throw new SceneError(`場面 "${this.#id}" に部品ID "${id}" は存在しません。`);
          item.render(...args);
        });
      }
      if (this.#render)
        this.#render(this, data.args || []);
    }
  }

  class SceneManager {
    static #configs = new Map;
    static #instances = new Map;
    static #isBuilt = false;
    static add(config) {
      if (this.#isBuilt)
        throw new SceneError("構築(build)後は場面を追加できません。新しく登録するには clear() でリセットしてください。");
      Typer.is(Object, config, "config");
      Typer.is(String, config.id, "id");
      if (this.#configs.has(config.id)) {
        throw new SceneError(`場面ID "${config.id}" は既に登録されています。一意なIDを指定してください。`);
      }
      this.#configs.set(config.id, config);
    }
    static build() {
      if (this.#isBuilt)
        throw new SceneError("既に構築済みです。再度実行するには clear() でリセットしてください。");
      if (this.#configs.size === 0)
        throw new SceneError("登録された場面がありません。build() の前に add() を実行してください。");
      document.body.classList.add("scene-container");
      for (const conf of this.#configs.values()) {
        const scene = new Scene(conf);
        scene.build();
        document.body.appendChild(scene.el);
        this.#instances.set(scene.id, scene);
      }
      this.#isBuilt = true;
    }
    static transition(id) {
      this.#ensureBuilt();
      const target = this.#instances.get(id);
      if (!target)
        throw new SceneError(`場面ID "${id}" は存在しません。`);
      for (const s of this.#instances.values()) {
        s.el.style.contentVisibility = "hidden";
        s.el.classList.add("is-hidden");
      }
      target.el.classList.remove("is-hidden");
      target.el.style.contentVisibility = "auto";
      target.setup();
    }
    static render(...configs) {
      this.#ensureBuilt();
      configs.forEach((conf) => {
        Typer.is(Object, conf, "render config");
        const scene = this.#instances.get(conf.id);
        if (!scene)
          throw new SceneError(`場面ID "${conf.id}" は存在しません。`);
        scene.el.style.contentVisibility = "hidden";
        scene.render(conf);
        scene.el.style.contentVisibility = "auto";
      });
    }
    static clear() {
      this.#instances.forEach((scene) => {
        if (scene.el && scene.el.parentNode)
          scene.el.remove();
      });
      this.#configs.clear();
      this.#instances.clear();
      this.#isBuilt = false;
      document.body.classList.remove("scene-container");
    }
    static get(id) {
      this.#ensureBuilt();
      const s = this.#instances.get(id);
      if (!s)
        throw new SceneError(`場面ID "${id}" は存在しません。`);
      return s;
    }
    static #ensureBuilt() {
      if (!this.#isBuilt)
        throw new SceneError("場面が構築されていません。get(), transition(), render() の前に build() を実行してください。");
    }
  }
})();
