import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseRepo, indexFiles, bySize, imports, format, encodePath} from '../src/core.js'

test('accepts GitHub URLs, SSH-free clone URLs and shorthand',()=>{
 for(const input of ['a/b','https://github.com/a/b/','https://github.com/a/b.git'])assert.equal(parseRepo(input),'a/b')
})
test('rejects other hosts, credentials and deep links',()=>{
 for(const input of ['https://fakegithub.com/a/b','https://user@github.com/a/b','a/..','x/y/tree/main','a/b?x','a/'])assert.throws(()=>parseRepo(input))
})
const nodes=indexFiles([['src/a.js',11],['src/x/index.ts',24],['index.ts',4],['empty',0]])
test('sums bytes and counts empty files once',()=>{
 assert.equal(nodes.get('').count,4)
 assert.equal(nodes.get('').size,39)
 assert.equal(nodes.get('src').size,35)
 assert.equal(nodes.get('src').children.sort(bySize)[0].name,'x')
})
test('follows local imports and retains unresolved dependencies',()=>{
 const result=imports("import x from './x'; require('../index'); import('react'); require('./x'); require('../../index')",'src/a.js',nodes)
 assert.deepEqual(result.map(d=>d.target?.path),['src/x/index.ts','index.ts',undefined,undefined])
})
test('encodes file paths and formats sizes',()=>{
 assert.equal(encodePath('a b/#1?.js'),'a%20b/%231%3F.js')
 assert.equal(format(0),'0 B')
 assert.equal(format(1536),'1.5 KiB')
})
test('example is a full metadata snapshot',()=>{
 const data=JSON.parse(readFileSync(new URL('../src/sample.json',import.meta.url)))
 assert.match(data.ref,/^[0-9a-f]{40}$/)
 assert.equal(indexFiles(data.files).get('').count,216)
})

import {matcher} from '../src/core.js'
test('extension search handles multiple suffixes, directories and case',()=>{
 const match=matcher('lib/ ext:.js ext:TS')
 assert.ok(match('Lib/Index.JS',false))
 assert.ok(match('lib/test.ts',false))
 assert.equal(match('lib/test.ts',true),false)
 assert.equal(match('lib/test.tsx',false),false)
 assert.equal(match('test.ts',false),false)
})
