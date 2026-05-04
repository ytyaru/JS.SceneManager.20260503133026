import { Typer } from '../lib/typer/dist/esm/ja/bundle.js';
/**
 * 場面管理システム専用の例外
 */
class SceneError extends Error {
    constructor(message, options) {
        super(message, options);
        this.name = "SceneError";
    }
}

/**
 * 場面を構成する個別の部品
 */
class SceneItem {
    #id; #el; #build; #render;
    constructor(conf) {
        Typer.is(Object, conf, 'SceneItem config');
        Typer.is(String, conf.id, 'id');
        Typer.is(HTMLElement, conf.el, 'el');
        if (conf.build) Typer.is(Function, conf.build, 'build');
        if (conf.render) Typer.is(Function, conf.render, 'render');

        this.#id = conf.id;
        this.#el = conf.el;
        this.#build = conf.build;
        this.#render = conf.render;

        this.#el.setAttribute('data-scene-parts-id', this.#id);
        if (this.#build) this.#build(this.#el);
    }
    get id() { return this.#id; }
    get el() { return this.#el; }
    render(...args) {
        if (this.#render) this.#render(this.#el, ...args);
    }
}

/**
 * 場面（画面全体）の定義
 */
class Scene {
    #id; #el; #build; #render; #setup; #items = new Map();
    constructor(conf) {
        Typer.is(Object, conf, 'Scene config');
        Typer.is(String, conf.id, 'id');
        this.#id = conf.id;
        this.#el = conf.el || document.createElement('div');
        Typer.is(HTMLElement, this.#el, 'el');

        this.#build = conf.build;
        this.#render = conf.render;
        this.#setup = conf.setup;

        if (conf.items) {
            Typer.is(Array, conf.items, 'items');
            this.#registerItems(conf.items);
        }

        this.#el.setAttribute('data-scene-id', this.#id);
        this.#el.classList.add('is-hidden');
        this.#el.style.contentVisibility = 'hidden';
    }

    get id() { return this.#id; }
    get el() { return this.#el; }
    get items() { return this.#items; }

    #registerItems(items) {
        items.forEach(i => {
            if (this.#items.has(i.id)) {
                throw new SceneError(`場面 "${this.#id}" 内で部品ID "${i.id}" が重複しています。一意なIDを指定してください。`);
            }
            this.#items.set(i.id, new SceneItem(i));
        });
    }

    build() { if (this.#build) this.#build(this); }
    setup() { if (this.#setup) this.#setup(this); }
    
    render(data = {}) {
        if (data.items) {
            data.items.forEach(({id, args}) => {
                const item = this.#items.get(id);
                if (!item) throw new SceneError(`場面 "${this.#id}" に部品ID "${id}" は存在しません。`);
                item.render(...args);
            });
        }
        if (this.#render) this.#render(this, data.args || []);
    }
}

/**
 * 場面全体の管理者
 */
export class SceneManager {
    static #configs = new Map();
    static #instances = new Map();
    static #isBuilt = false;

    static add(config) {
        if (this.#isBuilt) throw new SceneError("構築(build)後は場面を追加できません。新しく登録するには clear() でリセットしてください。");
        Typer.is(Object, config, 'config');
        Typer.is(String, config.id, 'id');
        if (config.el !== undefined) Typer.is(HTMLElement, config.el, 'el');
        if (config.build !== undefined) Typer.is(Function, config.build, 'build');
        if (config.render !== undefined) Typer.is(Function, config.render, 'render');
        if (config.setup !== undefined) Typer.is(Function, config.setup, 'setup');
        if (config.items !== undefined) {
            Typer.is(Array, config.items, 'items');
            config.items.forEach((item, idx) => {
                Typer.is(Object, item, `items[${idx}]`);
                Typer.is(String, item.id, `items[${idx}].id`);
                Typer.is(HTMLElement, item.el, `items[${idx}].el`);
                if (item.build !== undefined) Typer.is(Function, item.build, `items[${idx}].build`);
                if (item.render !== undefined) Typer.is(Function, item.render, `items[${idx}].render`);
            });
        }
 
        if (this.#configs.has(config.id)) {
            throw new SceneError(`場面ID "${config.id}" は既に登録されています。一意なIDを指定してください。`);
        }
        this.#configs.set(config.id, config);
    }

    static build() {
        if (this.#isBuilt) throw new SceneError("既に構築済みです。再度実行するには clear() でリセットしてください。");
        if (this.#configs.size === 0) throw new SceneError("登録された場面がありません。build() の前に add() を実行してください。");

        document.body.classList.add('scene-container');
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
        if (!target) throw new SceneError(`場面ID "${id}" は存在しません。`);

        for (const s of this.#instances.values()) {
            s.el.style.contentVisibility = 'hidden';
            s.el.classList.add('is-hidden');
        }
        target.el.classList.remove('is-hidden');
        target.el.style.contentVisibility = 'auto';
        target.setup();
    }

    static render(...configs) {
        this.#ensureBuilt();
        configs.forEach(conf => {
            Typer.is(Object, conf, 'render config');
            const scene = this.#instances.get(conf.id);
            if (!scene) throw new SceneError(`場面ID "${conf.id}" は存在しません。`);
            
            scene.el.style.contentVisibility = 'hidden';
            scene.render(conf);
            scene.el.style.contentVisibility = 'auto';
        });
    }

    static clear() {
        this.#instances.forEach(scene => {
            if (scene.el && scene.el.parentNode) scene.el.remove();
        });
        this.#configs.clear();
        this.#instances.clear();
        this.#isBuilt = false;
        document.body.classList.remove('scene-container');
    }

    static get(id) {
        this.#ensureBuilt();
        const s = this.#instances.get(id);
        if (!s) throw new SceneError(`場面ID "${id}" は存在しません。`);
        return s;
    }

    static #ensureBuilt() {
        if (!this.#isBuilt) throw new SceneError("場面が構築されていません。get(), transition(), render() の前に build() を実行してください。");
    }
}

