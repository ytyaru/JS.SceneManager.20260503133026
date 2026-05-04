/**
 * オブジェクトの各プロパティ（配列）から直積を生成する関数
 */
const crossProduct = (obj) => {
  const keys = Object.keys(obj);
  return keys.reduce((acc, key) => {
    const values = obj[key];
    return acc.flatMap(combo => values.map(val => ({ ...combo, [key]: val })));
  }, [{}]);
};

// ビルド設定の組み合わせ定義
const configs = crossProduct({
  format: ['esm', 'iife'],
  minify: [false, true],
});

async function run() {
  console.log("📦 Building SceneManager...");

  const builds = configs.map(({ format, minify }) => {
    return Bun.build({
      entrypoints: ["../src/js/scene.js"],
      target: "browser",
      format: format,
      minify: minify,
      outdir: `../dist/${format === "esm" ? "esm" : "browser"}`,
      naming: `bundle${minify ? ".min" : ""}.js`,
    });
  });

  const results = await Promise.all(builds);

  results.forEach((res, i) => {
    const conf = configs[i];
    if (!res.success) {
      console.error(`❌ Error (${conf.format}, minify:${conf.minify}):`, ...res.logs);
    } else {
      console.log(`✅ Generated: ${res.outputs[0].path}`);
    }
  });
}

run();

