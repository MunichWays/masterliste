import test from 'node:test';
import assert from 'node:assert/strict';
import {createMappingFiles} from '../mapping_files.mjs';

test('loads the list once, then only changes, and sees files of others', async () => {
    const calls = [];
    let changes = [{id: 'a', name: 'A_10000_RV04.json', modifiedTime: '1'}];
    const files = createMappingFiles({now: () => Date.UTC(2026, 0, 1, 12), isAvailable: async () => true,
        listFiles: async (since) => { calls.push(since); const result = changes; changes = []; return result; }});
    await files.sync();
    assert.equal(await files.find('A_10000'), 'a');
    assert.equal(await files.find('A_10001'), undefined);
    changes = [{id: 'b', name: 'A_10001.json', modifiedTime: '2'}];
    assert.equal(await files.find('A_10001_RV1'), 'b');
    assert.deepEqual(calls, [undefined, ...Array(3).fill('2026-01-01T11:55:00.000Z')]);
});

test('files in the trash are never used', async () => {
    const files = createMappingFiles({isAvailable: async (id) => id !== 'b',
        listFiles: async () => [{id: 'a', name: 'A_10000.json', modifiedTime: '1'}, {id: 'b', name: 'A_10000_X.json', modifiedTime: '2'}]});
    assert.equal(await files.find('A_10000_X'), 'a');
});
