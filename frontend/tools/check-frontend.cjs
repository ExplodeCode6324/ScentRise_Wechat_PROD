const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
let js = 0, json = 0;
function walk(directory) {
  for (const entry of fs.readdirSync(directory, {withFileTypes:true})) {
    if (['node_modules','miniprogram_npm','.git'].includes(entry.name)) continue;
    const file = path.join(directory,entry.name);
    if(entry.isDirectory()) {walk(file); continue;}
    if(file.endsWith('.json')) {JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));json++;}
    if(file.endsWith('.js')) {
      const check = cp.spawnSync(process.execPath,['--check',file],{encoding:'utf8'});
      assert.equal(check.status,0,check.stderr);js++;
    }
  }
}
walk(path.join(root,'miniprogram'));
const config = JSON.parse(fs.readFileSync(path.join(root,'project.config.json'),'utf8'));
assert.equal(config.miniprogramRoot,'miniprogram/');
const app = JSON.parse(fs.readFileSync(path.join(root,'miniprogram/app.json'),'utf8'));
for (const page of app.pages) for (const ext of ['js','json','wxml','wxss']) {
  assert.ok(fs.existsSync(path.join(root,'miniprogram',`${page}.${ext}`)),`Missing ${page}.${ext}`);
}
for(const tab of app.tabBar.list) for(const key of ['iconPath','selectedIconPath']) {
  assert.ok(fs.existsSync(path.join(root,'miniprogram',tab[key])),`Missing ${tab[key]}`);
}
assert.ok(fs.existsSync(path.join(root,'..','AGENTS.md')));
assert.ok(fs.existsSync(path.join(root,'..','docs/deployment/fix_17_统一仓库与版本回退_20261229.md')));
console.log(`Checked ${js} JavaScript files, ${json} JSON files, ${app.pages.length} pages and all tab icons.`);
