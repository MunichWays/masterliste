// Speichert eine Zuordnung und gibt die ID der Drive-Datei zurück. Der Aufrufer
// muss sie sich merken, sonst legt der nächste Klick auf "Speichern" eine zweite
// Datei mit gleichem Namen an.
export async function saveMappingFile({fileId, name, content, findFileId, createFile, updateFile}) {
    // Vor dem Anlegen erneut suchen: Nach einer Zeitüberschreitung kann die Datei
    // schon existieren, obwohl das Speichern als fehlgeschlagen gemeldet wurde.
    const existingId = fileId ?? await findFileId(name);
    if (existingId) {
        await updateFile(existingId, content);
        return existingId;
    }
    const created = await createFile(name, content);
    if (!created?.id) {
        throw new Error("Google Drive hat keine Datei-ID zurückgegeben.");
    }
    return created.id;
}
