export interface ParsedExifMetadata {
  latitude?: number;
  longitude?: number;
  altitudeMeters?: number;
  focalLengthMm?: number;
  cameraMake?: string;
  cameraModel?: string;
  capturedAt?: string;
  hasGpsLock: boolean;
}

function readAscii(view: DataView, offset: number, length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    if (offset + i >= view.byteLength) break;
    const code = view.getUint8(offset + i);
    if (code === 0) break;
    out += String.fromCharCode(code);
  }
  return out.trim();
}

function readRational(view: DataView, offset: number, littleEndian: boolean): number {
  if (offset + 8 > view.byteLength) return 0;
  const num = view.getUint32(offset, littleEndian);
  const den = view.getUint32(offset + 4, littleEndian);
  if (den === 0) return 0;
  return num / den;
}

function dmsToDecimal(deg: number, min: number, sec: number, ref: string): number {
  const sign = ref === 'S' || ref === 'W' ? -1 : 1;
  return Number((sign * (deg + min / 60 + sec / 3600)).toFixed(6));
}

export function parseJpegExifMetadata(buffer: ArrayBuffer): ParsedExifMetadata | null {
  if (buffer.byteLength < 12) return null;
  const view = new DataView(buffer);

  // Check JPEG SOI marker (0xFFD8)
  if (view.getUint16(0, false) !== 0xffd8) {
    return null;
  }

  let offset = 2;
  while (offset + 4 < view.byteLength) {
    const marker = view.getUint16(offset, false);
    offset += 2;

    if (marker === 0xffe1) {
      // APP1 segment
      const segmentLength = view.getUint16(offset, false);
      const exifHeader = readAscii(view, offset + 2, 4);
      if (exifHeader === 'Exif') {
        const tiffStart = offset + 8;
        if (tiffStart + 8 > view.byteLength) return null;

        const endianTag = view.getUint16(tiffStart, false);
        const littleEndian = endianTag === 0x4949; // 'II'
        if (!littleEndian && endianTag !== 0x4d4d) return null;

        const firstIfdOffset = view.getUint32(tiffStart + 4, littleEndian);
        const ifd0Offset = tiffStart + firstIfdOffset;

        const result: ParsedExifMetadata = { hasGpsLock: false };
        let gpsIfdPointer: number | null = null;
        let exifIfdPointer: number | null = null;

        const readIfd = (
          dirOffset: number,
          onEntry: (
            tag: number,
            type: number,
            count: number,
            valueOffset: number,
            inlineOffset: number
          ) => void
        ) => {
          if (dirOffset + 2 > view.byteLength) return;
          const entries = view.getUint16(dirOffset, littleEndian);
          for (let i = 0; i < entries; i++) {
            const entryOffset = dirOffset + 2 + i * 12;
            if (entryOffset + 12 > view.byteLength) break;
            const tag = view.getUint16(entryOffset, littleEndian);
            const type = view.getUint16(entryOffset + 2, littleEndian);
            const count = view.getUint32(entryOffset + 4, littleEndian);
            const valueOffset = view.getUint32(entryOffset + 8, littleEndian);
            onEntry(tag, type, count, valueOffset, entryOffset + 8);
          }
        };

        readIfd(ifd0Offset, (tag, type, count, valueOffset, inlineOffset) => {
          if (tag === 0x010f && type === 2) {
            result.cameraMake = readAscii(
              view,
              count > 4 ? tiffStart + valueOffset : inlineOffset,
              count
            );
          } else if (tag === 0x0110 && type === 2) {
            result.cameraModel = readAscii(
              view,
              count > 4 ? tiffStart + valueOffset : inlineOffset,
              count
            );
          } else if (tag === 0x8769) {
            exifIfdPointer = tiffStart + valueOffset;
          } else if (tag === 0x8825) {
            gpsIfdPointer = tiffStart + valueOffset;
          }
        });

        if (exifIfdPointer !== null) {
          readIfd(exifIfdPointer, (tag, type, count, valueOffset, inlineOffset) => {
            if (tag === 0x9003 && type === 2) {
              result.capturedAt = readAscii(
                view,
                count > 4 ? tiffStart + valueOffset : inlineOffset,
                count
              );
            } else if (tag === 0x920a && type === 5) {
              result.focalLengthMm = Number(
                readRational(view, tiffStart + valueOffset, littleEndian).toFixed(2)
              );
            }
          });
        }

        if (gpsIfdPointer !== null) {
          let latRef = 'N';
          let lonRef = 'E';
          let latVals: [number, number, number] | null = null;
          let lonVals: [number, number, number] | null = null;
          let altRef = 0;
          let altVal: number | undefined;

          readIfd(gpsIfdPointer, (tag, type, count, valueOffset, inlineOffset) => {
            if (tag === 0x0001 && type === 2) {
              latRef = readAscii(view, inlineOffset, count) || 'N';
            } else if (tag === 0x0002 && type === 5 && count === 3) {
              const base = tiffStart + valueOffset;
              latVals = [
                readRational(view, base, littleEndian),
                readRational(view, base + 8, littleEndian),
                readRational(view, base + 16, littleEndian),
              ];
            } else if (tag === 0x0003 && type === 2) {
              lonRef = readAscii(view, inlineOffset, count) || 'E';
            } else if (tag === 0x0004 && type === 5 && count === 3) {
              const base = tiffStart + valueOffset;
              lonVals = [
                readRational(view, base, littleEndian),
                readRational(view, base + 8, littleEndian),
                readRational(view, base + 16, littleEndian),
              ];
            } else if (tag === 0x0005 && type === 1) {
              altRef = view.getUint8(inlineOffset);
            } else if (tag === 0x0006 && type === 5) {
              altVal = Number(
                readRational(view, tiffStart + valueOffset, littleEndian).toFixed(1)
              );
            }
          });

          if (latVals && lonVals) {
            result.latitude = dmsToDecimal(latVals[0], latVals[1], latVals[2], latRef);
            result.longitude = dmsToDecimal(lonVals[0], lonVals[1], lonVals[2], lonRef);
            result.hasGpsLock = true;
          }
          if (typeof altVal === 'number') {
            result.altitudeMeters = altRef === 1 ? -altVal : altVal;
          }
        }

        return result;
      }
      offset += segmentLength;
    } else if ((marker & 0xff00) !== 0xff00) {
      break;
    } else if (marker === 0xffda || marker === 0xffd9) {
      break;
    } else {
      if (offset + 2 > view.byteLength) break;
      const len = view.getUint16(offset, false);
      offset += len;
    }
  }

  return null;
}
