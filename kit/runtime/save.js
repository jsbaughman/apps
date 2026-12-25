'use strict';
/**
 * save.js - a JSON file saved whole or not at all: written beside it, flushed to disk, then renamed over it, so the
 * unit's power going mid-save leaves the old file. Throws when it can't (a read-only disk). Plain Node 8.
 */
const fs = require('fs');

function saveJson(file, value) {
    const tmp = file + '.tmp', fd = fs.openSync(tmp, 'w');
    try { fs.writeSync(fd, JSON.stringify(value, null, 1)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    fs.renameSync(tmp, file);
}

module.exports = { saveJson };
