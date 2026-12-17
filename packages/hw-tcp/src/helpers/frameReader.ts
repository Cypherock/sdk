export const FRAME_SIZE = 64;

/**
 * TCP is a stream, so a read may hold a part of a frame or several frames.
 * Cuts the stream into the 64 byte frames which a HID read would return.
 */
export class FrameReader {
  private partial: Buffer = Buffer.alloc(0);

  public push(data: Buffer): Uint8Array[] {
    const buffer = Buffer.concat([this.partial, data]);
    const frames: Uint8Array[] = [];

    let offset = 0;
    for (; offset + FRAME_SIZE <= buffer.length; offset += FRAME_SIZE) {
      frames.push(
        Uint8Array.from(buffer.subarray(offset, offset + FRAME_SIZE)),
      );
    }

    this.partial = buffer.subarray(offset);
    return frames;
  }
}
