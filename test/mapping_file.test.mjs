import test from 'node:test';
import assert from 'node:assert/strict';
import {saveMappingFile} from '../mapping_file.mjs';

function fakeDrive() {
    const files = [];
    return {
        files,
        findFileId: async (name) => files.find(f => f.name === name)?.id,
        createFile: async (name, content) => {
            const file = {id: `id${files.length + 1}`, name, content};
            files.push(file);
            return {id: file.id};
        },
        updateFile: async (id, content) => {
            files.find(f => f.id === id).content = content;
        },
    };
}

test('saving a new mapping twice creates only one file', async () => {
    const drive = fakeDrive();
    const fileId = await saveMappingFile({...drive, fileId: undefined, name: 'A.json', content: '1'});
    // Der zweite Klick darf nicht von der Suche abhängen, die kann verzögert sein.
    const again = await saveMappingFile({...drive, findFileId: async () => undefined, fileId, name: 'A.json', content: '2'});
    assert.equal(again, fileId);
    assert.deepEqual(drive.files, [{id: 'id1', name: 'A.json', content: '2'}]);
});

test('retry after a timed out create updates the file that was created', async () => {
    const drive = fakeDrive();
    const timedOutCreate = async (...args) => {
        await drive.createFile(...args);
        throw new Error('timeout');
    };
    await assert.rejects(saveMappingFile({...drive, createFile: timedOutCreate, name: 'A.json', content: '1'}), /timeout/);
    assert.equal(await saveMappingFile({...drive, name: 'A.json', content: '2'}), 'id1');
    assert.deepEqual(drive.files, [{id: 'id1', name: 'A.json', content: '2'}]);
});

test('an existing mapping is updated without searching or creating', async () => {
    const fail = async () => assert.fail('must not be called');
    const updates = [];
    const id = await saveMappingFile({
        fileId: 'known', name: 'A.json', content: 'x', findFileId: fail, createFile: fail,
        updateFile: async (...args) => updates.push(args),
    });
    assert.equal(id, 'known');
    assert.deepEqual(updates, [['known', 'x']]);
});

test('a create response without id is an error', async () => {
    await assert.rejects(saveMappingFile({...fakeDrive(), createFile: async () => ({error: {}}), name: 'A.json', content: '1'}), /Datei-ID/);
});
