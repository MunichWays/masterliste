import {createWriteStream} from 'node:fs';
import {rename, rm} from 'node:fs/promises';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {setTimeout as delay} from 'node:timers/promises';

const OSM_URL = 'https://download.geofabrik.de/europe/germany/bayern/oberbayern-latest.osm.pbf';

export async function downloadOsm(destination, {
    fetchImpl = fetch,
    wait = delay,
    attempts = 4,
    timeoutMs = 15 * 60 * 1000,
    log = console.log,
} = {}) {
    const temporaryPath = `${destination}.part`;
    for (let attempt = 1; attempt <= attempts; attempt++) {
        try {
            const response = await fetchImpl(OSM_URL, {signal: AbortSignal.timeout(timeoutMs)});
            if (!response.ok) {
                await response.body?.cancel();
                throw new Error(`OSM download returned HTTP ${response.status}`);
            }
            if (!response.body) throw new Error('OSM download returned no body');
            // pipeline waits for the file to finish and applies backpressure.
            await pipeline(Readable.fromWeb(response.body), createWriteStream(temporaryPath));
            await rename(temporaryPath, destination);
            log('download done.');
            return;
        } catch (error) {
            await rm(temporaryPath, {force: true});
            if (attempt === attempts) {
                throw new Error(`OSM download failed after ${attempts} attempts`, {cause: error});
            }
            const retryMs = 5000 * 2 ** (attempt - 1);
            log(`OSM download attempt ${attempt}/${attempts} failed: ${error.message}; retrying in ${retryMs / 1000}s ...`);
            await wait(retryMs);
        }
    }
}
