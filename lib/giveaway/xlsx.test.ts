import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { readXlsx } from "./xlsx";

// A tiny .xlsx built here: a zip (deflated entries, central directory) holding shared strings and one sheet.
function zip(files: Record<string, string>): ArrayBuffer {
  const enc = new TextEncoder();
  const locals: Buffer[] = [], centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const nameB = Buffer.from(enc.encode(name)), data = deflateRawSync(Buffer.from(enc.encode(text)));
    const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8);
    local.writeUInt32LE(data.length, 18); local.writeUInt16LE(nameB.length, 26);
    const central = Buffer.alloc(46); central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(8, 10);
    central.writeUInt32LE(data.length, 20); central.writeUInt16LE(nameB.length, 28); central.writeUInt32LE(offset, 42);
    locals.push(local, nameB, data); centrals.push(central, nameB);
    offset += 30 + nameB.length + data.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  const all = Buffer.concat([...locals, cd, end]);
  return all.buffer.slice(all.byteOffset, all.byteOffset + all.byteLength);
}

describe("readXlsx", () => {
  it("reads shared strings, inline strings, numbers and gaps", async () => {
    const file = zip({
      "xl/sharedStrings.xml": `<sst><si><t>Name</t></si><si><t>Handle</t></si><si><r><t>Ada </t></r><r><t>Ọbí &amp; co</t></r></si><si><t>@ada</t></si></sst>`,
      "xl/worksheets/sheet1.xml": `<worksheet><sheetData>
        <row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>
        <row r="2"><c r="A2" t="s"><v>2</v></c><c r="C2" t="s"><v>3</v></c></row>
        <row r="3"><c r="A3" t="inlineStr"><is><t>Tolu</t></is></c><c r="B3"><v>42</v></c></row>
        <row r="4"><c r="A4"/></row>
      </sheetData></worksheet>`,
    });
    expect(await readXlsx(file)).toEqual([["Name", "Handle"], ["Ada Ọbí & co", "", "@ada"], ["Tolu", "42"]]);
  });

  it("refuses a file that isn't a zip (an old .xls)", async () => {
    await expect(readXlsx(new TextEncoder().encode("not a zip at all, just some text in a file").buffer as ArrayBuffer)).rejects.toThrow();
  });
});
