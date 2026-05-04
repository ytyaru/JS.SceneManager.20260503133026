import { expect, test, beforeEach, describe } from "bun:test";
import { Window } from "happy-dom";

// 1. DOM環境をトップレベルで即座にセットアップする
// これにより test.each の評価時に document が存在しないエラーを防ぐ
const window = new Window();
global.window = window;
global.document = window.document;
global.HTMLElement = window.HTMLElement;
global.Node = window.Node;
global.customElements = window.customElements;

// SceneManagerの取得（トップレベルでの await は Bun で許可されている）
const { SceneManager } = await import("../src/js/scene.js");

describe("SceneManager システム全体テスト", () => {
    
    describe("SceneManager (静的クラス)", () => {
//        let SceneManager;
        beforeEach(() => {
            // 各テスト実行前にDOMの状態とSceneManagerの状態をリセット
            document.body.innerHTML = "";
            document.body.className = "";
            SceneManager.clear();
        });
            
        describe("add", () => {
            describe("引数バリデーション (Typer.is)", () => {
                // configの型、idの型、elの型、各コールバックの型、itemsの型を網羅
                describe("config 自体の型チェック", () => {
                    test.each([
                        ["null", null, "Null"],
                        ["undefined", undefined, "Undefined"],
                        ["数値", 123, "Number"],
                        ["NaN", NaN, "NaN"],
                        ["文字列", "string", "String"],
                        ["配列", [], "Array"],
                        ["関数", () => {}, "Function"],
                        ["Boolean", true, "Boolean"],
                        ["Symbol", Symbol(), "Symbol"],
                        ["BigInt", 1n, "BigInt"],
                        ["Map", new Map(), "Map"],
                        ["Set", new Set(), "Set"],
                        ["HTMLElement", document.createElement('div'), "HTMLDivElement"],
                        ["Date", new Date(), "Date"],
                        ["RegExp", /a/, "RegExp"],
                        ["Error", new Error(), "Error"],
                        ["クラスインスタンス", new (class MyClass {})(), "MyClass"],
                    ])("config が %s の場合は TypeError を投げる", (_, v, act) => {
                        const expectedMessage = `"config" の型が不正です。期待: Object, 実際: ${act}。`;
                        
                        expect(() => SceneManager.add(v)).toThrow(TypeError);
                        try {
                            SceneManager.add(v);
                        } catch (e) {
                            expect(e.message).toBe(expectedMessage);
                        }
                    });
                });
                describe("config.id の型チェック", () => {
                    test.each([
                        ["欠落", {}, "Undefined"],
                        ["null", { id: null }, "Null"],
                        ["数値", { id: 123 }, "Number"],
                        ["オブジェクト", { id: {} }, "Object"],
                        ["配列", { id: [] }, "Array"],
                        ["関数", { id: () => {} }, "Function"],
                        ["Boolean", { id: true }, "Boolean"],
                        ["Symbol", { id: Symbol() }, "Symbol"],
                        ["BigInt", { id: 1n }, "BigInt"],
                    ])("id が %s の場合は TypeError を投げる", (_, v, act) => {
                        const expectedMessage = `"id" の型が不正です。期待: String, 実際: ${act}。`;
                        
                        expect(() => SceneManager.add(v)).toThrow(TypeError);
                        try {
                            SceneManager.add(v);
                        } catch (e) {
                            expect(e.message).toBe(expectedMessage);
                        }
                    });
                });
                describe("config.el の型チェック", () => {
                    test.each([
                        ["null", null, "Null"],
                        ["数値", 123, "Number"],
                        ["文字列", "string", "String"],
                        ["Boolean", true, "Boolean"],
                        ["純粋なオブジェクト", {}, "Object"],
                        ["配列", [], "Array"],
                        ["関数", () => {}, "Function"],
                    ])("el が %s の場合は TypeError を投げる", (_, v, act) => {
                        const config = { id: 'test-scene', el: v };
                        const expectedMessage = `"el" の型が不正です。期待: HTMLElement, 実際: ${act}。`;
                        
                        expect(() => SceneManager.add(config)).toThrow(TypeError);
                        try {
                            SceneManager.add(config);
                        } catch (e) {
                            expect(e.message).toBe(expectedMessage);
                        }
                    });
                });
                describe("コールバック関数の型チェック", () => {
                    const invalidValues = [
                        ["null", null, "Null"],
                        ["数値", 123, "Number"],
                        ["文字列", "string", "String"],
                        ["オブジェクト", {}, "Object"],
                        ["配列", [], "Array"],
                    ];

                    const callbackProps = ["build", "render", "setup"];

                    callbackProps.forEach(prop => {
                        describe(`config.${prop} の型チェック`, () => {
                            test.each(invalidValues)(`${prop} が %s の場合は TypeError を投げる`, (_, v, act) => {
                                const config = { id: 'test-scene' };
                                config[prop] = v;
                                const expectedMessage = `"${prop}" の型が不正です。期待: Function, 実際: ${act}。`;
                                
                                expect(() => SceneManager.add(config)).toThrow(TypeError);
                                try {
                                    SceneManager.add(config);
                                } catch (e) {
                                    expect(e.message).toBe(expectedMessage);
                                }
                            });
                        });
                    });
                });
                describe("config.items の型チェック", () => {
                    test.each([
                        ["null", null, "Null"],
                        ["数値", 123, "Number"],
                        ["文字列", "string", "String"],
                        ["Boolean", true, "Boolean"],
                        ["純粋なオブジェクト", {}, "Object"],
                        ["関数", () => {}, "Function"],
                    ])("items が %s の場合は TypeError を投げる", (_, v, act) => {
                        const config = { id: 'test-scene', items: v };
                        const expectedMessage = `"items" の型が不正です。期待: Array, 実際: ${act}。`;
                        
                        expect(() => SceneManager.add(config)).toThrow(TypeError);
                        try {
                            SceneManager.add(config);
                        } catch (e) {
                            expect(e.message).toBe(expectedMessage);
                        }
                    });

                    test("items 配列の要素が Object 以外の場合は TypeError を投げる", () => {
                        const config = { 
                            id: 'test-scene', 
                            items: [123] // 要素が Number
                        };
                        // items[0] のようにインデックスを含めた名前でチェックすることを期待
                        const expectedMessage = `"items[0]" の型が不正です。期待: Object, 実際: Number。`;
                        
                        expect(() => SceneManager.add(config)).toThrow(TypeError);
                        try {
                            SceneManager.add(config);
                        } catch (e) {
                            expect(e.message).toBe(expectedMessage);
                        }
                    });
                });

                describe("items 配列内要素のプロパティ型チェック", () => {
                    const testItem = (prop, value, expectedType, actualType) => {
                        const item = { id: 'part-1', el: document.createElement('span') };
                        item[prop] = value;
                        const config = { id: 'test-scene', items: [item] };
                        const expectedMessage = `"items[0].${prop}" の型が不正です。期待: ${expectedType}, 実際: ${actualType}。`;

                        expect(() => SceneManager.add(config)).toThrow(TypeError);
                        try {
                            SceneManager.add(config);
                        } catch (e) {
                            expect(e.message).toBe(expectedMessage);
                        }
                    };

                    test("items[0].id が String 以外の場合は TypeError を投げる", () => {
                        testItem('id', 123, 'String', 'Number');
                    });

                    test("items[0].el が HTMLElement 以外の場合は TypeError を投げる", () => {
                        testItem('el', 'not-an-element', 'HTMLElement', 'String');
                    });

                    test("items[0].build が Function 以外の場合は TypeError を投げる", () => {
                        testItem('build', {}, 'Function', 'Object');
                    });

                    test("items[0].render が Function 以外の場合は TypeError を投げる", () => {
                        testItem('render', [], 'Function', 'Array');
                    });
                });









            });
            describe("論理バリデーション (SceneError)", () => {
                // ID重複、build後の追加禁止を網羅
            });
            describe("正常系", () => {
                // 正しくconfigがMapに保存されることを確認
            });
        });

        describe("build", () => {
            describe("状態バリデーション (SceneError)", () => {
                // 未登録状態での実行、二重実行の禁止を網羅
            });
            describe("正常系", () => {
                // bodyへのクラス付与、DOM接続、Sceneインスタンス生成、build実行を網羅
            });
        });

        describe("transition", () => {
            describe("状態バリデーション (SceneError)", () => {
                // build前実行の禁止、存在しないIDの指定を網羅
            });
            describe("正常系", () => {
                // is-hiddenの付け外し、contentVisibilityの制御、setupの実行を網羅
            });
        });

        describe("render", () => {
            describe("引数バリデーション (Typer.is)", () => {
                // configs配列の要素（Object）の型チェックを網羅
            });
            describe("状態バリデーション (SceneError)", () => {
                // build前実行の禁止、存在しない場面IDの指定を網羅
            });
            describe("正常系", () => {
                // contentVisibility制御、Scene.renderへの委譲を網羅
            });
        });

        describe("get", () => {
            describe("状態バリデーション (SceneError)", () => {
                // build前実行の禁止、存在しないIDの指定を網羅
            });
            describe("正常系", () => {
                // Sceneインスタンスの取得を網羅
            });
        });

        describe("clear", () => {
            describe("正常系", () => {
                // DOM要素削除、bodyクラス削除、内部Mapリセット、isBuiltフラグのリセットを網羅
            });
        });
    });

    describe("Scene (内部クラス・インスタンス)", () => {
        
        describe("constructor", () => {
            describe("引数バリデーション (Typer.is)", () => {
                // conf, id, el, itemsの型チェックを網羅
            });
            describe("初期状態の構築", () => {
                // 属性付与(data-scene-id)、is-hidden付与、contentVisibility設定を網羅
            });
            describe("#registerItems (内部メソッド)", () => {
                // 部品IDの重複チェック(SceneError)を網羅
            });
        });

        describe("id (getter)", () => {
            // 登録されたIDが返ることを確認
        });

        describe("el (getter)", () => {
            // 保持しているHTMLElementが返ることを確認
        });

        describe("items (getter)", () => {
            // 保持している部品Mapが返ることを確認
        });

        describe("build", () => {
            // buildコールバックの実行を網羅
        });

        describe("setup", () => {
            // setupコールバックの実行を網羅
        });

        describe("render", () => {
            describe("部品更新", () => {
                // 指定IDの部品へのrender委譲、存在しない部品IDのエラー(SceneError)を網羅
            });
            describe("場面更新", () => {
                // 場面レベルのrenderコールバック実行を網羅
            });
        });
    });

    describe("SceneItem (内部クラス・インスタンス)", () => {
        
        describe("constructor", () => {
            describe("引数バリデーション (Typer.is)", () => {
                // conf, id, el, build, renderの型チェックを網羅
            });
            describe("初期状態の構築", () => {
                // 属性付与(data-scene-parts-id)、buildコールバックの即時実行を網羅
            });
        });

        describe("id (getter)", () => {
            // 登録された部品IDが返ることを確認
        });

        describe("el (getter)", () => {
            // 保持しているHTMLElementが返ることを確認
        });

        describe("render", () => {
            // renderコールバックの実行と引数の伝播を網羅
        });
    });
});
