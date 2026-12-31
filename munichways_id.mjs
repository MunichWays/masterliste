// Die MunichWays_ID enthält Bezirk und Streckennummer und kann sich ändern, z. B.
// "LHM-West.BA21_12912_RV04". Fest ist nur die unique_id darin ("12912", Spalte
// unique_id der Masterliste). Zuordnungen hängen deshalb nur an der unique_id.

/** "LHM-West.BA21_12912_RV04" → "12912", sonst undefined. */
export function uniqueId(munichWaysId) {
    return String(munichWaysId ?? "").match(/_(\d{5,})(?=_|$)/)?.[1];
}

/**
 * Zeile im Blatt webapp zu einer Eingabe: MunichWays_ID (auch mit veralteter
 * Streckennummer), unique_id oder Zeilennummer. unique_ids beginnen bei 10000
 * und haben Vorrang vor Zeilennummern.
 */
export function findRow(input, rowByUniqueId, rowCount) {
    const text = String(input ?? "").trim();
    if (/^\d+$/.test(text)) {
        const row = Number(text);
        return rowByUniqueId.get(text) ?? (row >= 1 && row <= rowCount ? row : undefined);
    }
    return rowByUniqueId.get(uniqueId(text));
}

/**
 * Die Zuordnungsdatei eines Eintrags. Gibt es mehrere, gewinnt die mit der
 * aktuellen MunichWays_ID im Namen, sonst die zuletzt geänderte.
 */
export function pickMappingFile(files, munichWaysId) {
    const id = uniqueId(munichWaysId);
    const candidates = id ? [...files].filter(file => uniqueId(baseName(file.name)) === id) : [];
    const exact = candidates.filter(file => baseName(file.name) === munichWaysId);
    return (exact.length ? exact : candidates).sort(newestFirst)[0];
}

/** Dateiname ohne Endung, entspricht der MunichWays_ID beim Anlegen. */
export const baseName = (name) => String(name ?? "").replace(/\.json$/, "");
const newestFirst = (a, b) => String(b.modifiedTime ?? "").localeCompare(String(a.modifiedTime ?? ""));

/**
 * Ordnet die IDs aus den Zuordnungsdateien den heutigen Einträgen zu.
 * mappings: [{munichWaysId, modifiedTime}], currentIds: heutige MunichWays_IDs.
 * Ergebnis: Map alte ID → heutige ID. Gibt es zu einer unique_id schon Dateien
 * mit der heutigen ID, zählen nur diese; sonst die zuletzt geänderte alte ID.
 */
export function resolveMappingIds(mappings, currentIds) {
    const currentByUniqueId = new Map();
    for (const id of currentIds) {
        currentByUniqueId.set(uniqueId(id), id);
    }
    currentByUniqueId.delete(undefined);
    const best = new Map();
    for (const mapping of mappings) {
        const unique = uniqueId(mapping.munichWaysId);
        const current = currentByUniqueId.get(unique);
        if (!current) {
            continue;
        }
        const previous = best.get(unique);
        const isExact = mapping.munichWaysId === current;
        const previousIsExact = previous?.munichWaysId === current;
        if (!previous || (isExact && !previousIsExact) ||
            (isExact === previousIsExact && newestFirst(mapping, previous) < 0)) {
            best.set(unique, mapping);
        }
    }
    return new Map([...best].map(([unique, mapping]) => [mapping.munichWaysId, currentByUniqueId.get(unique)]));
}
