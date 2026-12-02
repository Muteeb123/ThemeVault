/**
 * Minimal read-only ZIP reader (no dependencies). Reads the central directory, supports
 * stored/deflate entries and ZIP64. Works on a file (positional reads, never loads the whole
 * archive) or on an in-memory Buffer (for small nested ZIPs).
 */
import { createReadStream } from 'node:fs';
import { open } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { createInflateRaw, inflateRawSync } from 'node:zlib';

const EOCD = 0x06054b50;
const EOCD64 = 0x06064b50;
const EOCD64_LOCATOR = 0x07064b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;

function makeSource(input) {
  if (Buffer.isBuffer(input)) {
    return {
      size: input.length,
      read: async (position, length) => input.subarray(position, Math.min(input.length, position + length)),
      stream: (start, end) => Readable.from([input.subarray(start, end + 1)]),
      close: async () => {},
    };
  }
  return null;
}

async function fileSource(path) {
  const handle = await open(path, 'r');
  const { size } = await handle.stat();
  return {
    size,
    read: async (position, length) => {
      const buffer = Buffer.alloc(Math.max(0, Math.min(length, size - position)));
      if (buffer.length) await handle.read(buffer, 0, buffer.length, position);
      return buffer;
    },
    stream: (start, end) => createReadStream(path, { start, end }),
    close: () => handle.close(),
  };
}

function decodeName(buffer, flags) {
  return flags & 0x800 ? buffer.toString('utf8') : buffer.toString('latin1');
}

export class ZipError extends Error {}

export async function openZip(input) {
  const source = makeSource(input) ?? (await fileSource(input));
  try {
    if (source.size < 22) throw new ZipError('too small to be a ZIP');
    const head = await source.read(0, 4);
    if (head.readUInt32LE(0) !== LOCAL && head.readUInt32LE(0) !== EOCD) throw new ZipError('not a ZIP (bad signature)');
    const tailLength = Math.min(source.size, 65557);
    const tail = await source.read(source.size - tailLength, tailLength);
    let eocd = -1;
    for (let i = tail.length - 22; i >= 0; i -= 1) {
      if (tail.readUInt32LE(i) === EOCD) {
        eocd = i;
        break;
      }
    }
    if (eocd < 0) throw new ZipError('end of central directory not found');
    let count = tail.readUInt16LE(eocd + 10);
    let cdSize = tail.readUInt32LE(eocd + 12);
    let cdOffset = tail.readUInt32LE(eocd + 16);
    if (count === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
      const loc = eocd - 20;
      if (loc >= 0 && tail.readUInt32LE(loc) === EOCD64_LOCATOR) {
        const rec = await source.read(Number(tail.readBigUInt64LE(loc + 8)), 56);
        if (rec.readUInt32LE(0) !== EOCD64) throw new ZipError('bad ZIP64 record');
        count = Number(rec.readBigUInt64LE(32));
        cdSize = Number(rec.readBigUInt64LE(40));
        cdOffset = Number(rec.readBigUInt64LE(48));
      }
    }
    if (cdOffset + cdSize > source.size) throw new ZipError('truncated ZIP');
    const cd = await source.read(cdOffset, cdSize);
    const entries = [];
    let p = 0;
    for (let i = 0; i < count && p + 46 <= cd.length; i += 1) {
      if (cd.readUInt32LE(p) !== CENTRAL) throw new ZipError('corrupt central directory');
      const flags = cd.readUInt16LE(p + 8);
      const method = cd.readUInt16LE(p + 10);
      let compressedSize = cd.readUInt32LE(p + 20);
      let size = cd.readUInt32LE(p + 24);
      const nameLength = cd.readUInt16LE(p + 28);
      const extraLength = cd.readUInt16LE(p + 30);
      const commentLength = cd.readUInt16LE(p + 32);
      let offset = cd.readUInt32LE(p + 42);
      const name = decodeName(cd.subarray(p + 46, p + 46 + nameLength), flags).replace(/\\/g, '/');
      let e = p + 46 + nameLength;
      const extraEnd = e + extraLength;
      while (e + 4 <= extraEnd) {
        const id = cd.readUInt16LE(e);
        const length = cd.readUInt16LE(e + 2);
        if (id === 0x0001) {
          let q = e + 4;
          if (size === 0xffffffff) { size = Number(cd.readBigUInt64LE(q)); q += 8; }
          if (compressedSize === 0xffffffff) { compressedSize = Number(cd.readBigUInt64LE(q)); q += 8; }
          if (offset === 0xffffffff) { offset = Number(cd.readBigUInt64LE(q)); q += 8; }
        }
        e += 4 + length;
      }
      entries.push({ name, flags, method, compressedSize, size, offset, isDirectory: name.endsWith('/'), encrypted: Boolean(flags & 1) });
      p = extraEnd + commentLength;
    }

    async function dataStart(entry) {
      const local = await source.read(entry.offset, 30);
      if (local.readUInt32LE(0) !== LOCAL) throw new ZipError(`bad local header for ${entry.name}`);
      return entry.offset + 30 + local.readUInt16LE(26) + local.readUInt16LE(28);
    }

    return {
      entries,
      /** Reads one entry fully into memory (use for small files only). */
      async readEntry(entry, maxBytes = 64 * 1024 * 1024) {
        if (entry.size > maxBytes) throw new ZipError(`${entry.name} is too large to read into memory`);
        if (entry.encrypted) throw new ZipError(`${entry.name} is encrypted`);
        const start = await dataStart(entry);
        const raw = await source.read(start, entry.compressedSize);
        if (entry.method === 0) return raw;
        if (entry.method === 8) return inflateRawSync(raw);
        throw new ZipError(`unsupported compression method ${entry.method}`);
      },
      /** Streams one entry (decompressed). */
      async streamEntry(entry) {
        if (entry.encrypted) throw new ZipError(`${entry.name} is encrypted`);
        const start = await dataStart(entry);
        if (entry.compressedSize === 0) return Readable.from([]);
        const raw = source.stream(start, start + entry.compressedSize - 1);
        if (entry.method === 0) return raw;
        if (entry.method === 8) return raw.pipe(createInflateRaw());
        throw new ZipError(`unsupported compression method ${entry.method}`);
      },
      close: () => source.close(),
    };
  } catch (error) {
    await source.close();
    throw error;
  }
}
