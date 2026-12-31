import {pickMappingFile} from './munichways_id.mjs';

/**
 * Verzeichnis der Zuordnungsdateien in Google Drive. Drive kann nicht nach einem
 * Teil in der Mitte des Namens suchen, deshalb wird die Liste einmal geladen und
 * danach nur um Änderungen ergänzt.
 * listFiles(since): Dateien {id, name, modifiedTime}, bei since nur neuere.
 * isAvailable(id): false, wenn die Datei gelöscht ist oder im Papierkorb liegt.
 */
export function createMappingFiles({listFiles, isAvailable, now = Date.now}) {
    const files = new Map();
    let lastSync;

    const sync = async () => {
        const started = now();
        // Fünf Minuten Überlappung, falls Uhren abweichen oder die Suche hinterherhinkt.
        const since = lastSync === undefined ? undefined : new Date(lastSync - 5 * 60 * 1000).toISOString();
        for (const file of await listFiles(since)) {
            files.set(file.id, file);
        }
        lastSync = started;
    };

    return {
        sync,
        async find(munichWaysId) {
            await sync();
            for (;;) {
                const file = pickMappingFile(files.values(), munichWaysId);
                if (!file || await isAvailable(file.id)) {
                    return file?.id;
                }
                files.delete(file.id);
            }
        },
    };
}
