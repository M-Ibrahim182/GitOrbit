import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('built site includes styles and all local assets',()=>{
 const read=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8')
 const css=read('style.css')
 assert.match(css,/^@font-face/)
 assert.match(css,/#space\{/)
 for(const match of read('index.html').matchAll(/(?:href|src)="([a-z.-]+\.[a-z]+)"/g))assert.ok(read(match[1]).length)
})
