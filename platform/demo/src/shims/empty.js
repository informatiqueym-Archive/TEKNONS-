// Node modules the browser demo never calls (files, HTTP server).
const noop = () => {};
export const createServer = () => ({ on: noop, listen: noop, close: noop });
export const existsSync = () => false, statSync = () => ({}), mkdirSync = noop, readFileSync = () => '', createReadStream = noop;
export const join = (...a) => a.join('/'), resolve = (...a) => a.join('/'), dirname = (p) => String(p).replace(/\/[^/]*$/, ''), extname = (p) => (String(p).match(/\.[^./]*$/) || [''])[0];
export const fileURLToPath = (u) => String(u);
export default { createServer, existsSync, statSync, mkdirSync, readFileSync, createReadStream, join, resolve, dirname, extname, fileURLToPath };
export const deflateRawSync = (b) => b, crc32 = () => 0;
