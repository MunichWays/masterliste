import test from 'node:test';
import assert from 'node:assert/strict';
import {findRow, pickMappingFile, resolveMappingIds, uniqueId} from '../munichways_id.mjs';

test('the unique_id is read from every form of MunichWays_ID', () => {
    for (const [id, expected] of [
        ['LHM-West.BA21_12912_RV04', '12912'], ['LHM-West.BA22_13104', '13104'],
        ['LHM-Mitte.BA02_10147_MRR02|- |RV02S', '10147'], ['LHM-Mitte.BA02_10147_MRR02_- _RV02S', '10147'],
        ['LHM-Süd.BA07_10681_', '10681'], ['NRW_AC.Aachen_15231', '15231'], ['LK-STA.Gilching_15247_Gilching01', '15247'],
        ['veraltet_1x_7_Ab', undefined], ['12912', undefined], ['Orthstraße', undefined], ['', undefined], [undefined, undefined],
    ]) {
        assert.equal(uniqueId(id), expected, id);
    }
});

test('search accepts unique_id, MunichWays_ID and row number', () => {
    const rows = new Map([['12912', 40], ['10147', 2]]);
    for (const [input, expected] of [
        ['12912', 40], [' 12912 ', 40], ['LHM-West.BA21_12912_RV04', 40], ['LHM-West.BA21_12912', 40],
        ['LHM-Mitte.BA02_10147_MRR02|- |RV02S', 2], ['17', 17], ['5041', 5041],
        ['0', undefined], ['5042', undefined], ['99999', undefined], ['LHM-West.BA21_99999', undefined], ['Orthstraße', undefined], ['', undefined],
    ]) {
        assert.equal(findRow(input, rows, 5041), expected, input);
    }
});

test('the mapping file is found after the MunichWays_ID changed', () => {
    const files = [{id: 'a', name: 'LHM-West.BA21_12912_RV04.json', modifiedTime: '2026-01-01'}, {id: 'b', name: 'LHM-West.BA21_12913.json'}];
    assert.equal(pickMappingFile(files, 'LHM-West.BA21_12912').id, 'a');
    assert.equal(pickMappingFile(files, 'LHM-West.BA22_12912_RS04').id, 'a');
    assert.equal(pickMappingFile(files, 'LHM-West.BA21_12914'), undefined);
    assert.equal(pickMappingFile(files, undefined), undefined);
});

test('with several files the current name wins, otherwise the newest file', () => {
    const files = [{id: 'old', name: 'A_10000.json', modifiedTime: '2026-01-01'}, {id: 'new', name: 'A_10000_X.json', modifiedTime: '2026-02-01'}];
    assert.equal(pickMappingFile(files, 'A_10000').id, 'old');
    assert.equal(pickMappingFile(files, 'A_10000_Y').id, 'new');
});

test('the export keeps mappings of renamed entries and ignores outdated duplicates', () => {
    const resolved = resolveMappingIds([
        {munichWaysId: 'A_10000_RV04', modifiedTime: '2026-01-01'},
        {munichWaysId: 'A_10001', modifiedTime: '2026-03-01'}, {munichWaysId: 'A_10001_RV1', modifiedTime: '2026-01-01'},
        {munichWaysId: 'A_10002_X', modifiedTime: '2026-01-01'}, {munichWaysId: 'A_10002_Y', modifiedTime: '2026-02-01'},
        {munichWaysId: 'A_10003', modifiedTime: '2026-01-01'}, {munichWaysId: undefined},
    ], ['A_10000', 'A_10001_RV1', 'A_10002', undefined]);
    assert.deepEqual([...resolved], [['A_10000_RV04', 'A_10000'], ['A_10001_RV1', 'A_10001_RV1'], ['A_10002_Y', 'A_10002']]);
});
