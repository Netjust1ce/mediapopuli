// Only raster files are served, never SVG or executable documents.
export function imageInfo(b:Buffer):{mime:string;width:number;height:number}|null{
 if(b.length<30)return null
 if(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&b.toString('ascii',12,16)==='IHDR'&&b.subarray(-12,-8).readUInt32BE()===0&&b.toString('ascii',b.length-8,b.length-4)==='IEND')return {mime:'image/png',width:b.readUInt32BE(16),height:b.readUInt32BE(20)}
 if(b[0]===255&&b[1]===216&&b.at(-2)===255&&b.at(-1)===217){
  let i=2
  while(i+8<b.length){if(b[i++]!==255)break;while(b[i]===255)i++;const m=b[i++];if(m===0xd9||m===0xda)break;const len=b.readUInt16BE(i);if(len<2||i+len>b.length)break
   if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(m)&&len>=8)return {mime:'image/jpeg',width:b.readUInt16BE(i+5),height:b.readUInt16BE(i+3)}
   i+=len
  }
 }
 if(b.toString('ascii',0,4)==='RIFF'&&b.readUInt32LE(4)+8===b.length&&b.toString('ascii',8,12)==='WEBP'){
  const t=b.toString('ascii',12,16)
  if(t==='VP8X'&&b.length>=30&&(b[20]&2)===0)return {mime:'image/webp',width:1+b.readUIntLE(24,3),height:1+b.readUIntLE(27,3)}
  if(t==='VP8 '&&b.length>=30&&b[23]===157&&b[24]===1&&b[25]===42)return {mime:'image/webp',width:b.readUInt16LE(26)&0x3fff,height:b.readUInt16LE(28)&0x3fff}
  if(t==='VP8L'&&b.length>=25&&b[20]===47){const v=b.readUInt32LE(21);return {mime:'image/webp',width:1+(v&0x3fff),height:1+((v>>>14)&0x3fff)}}
 }
 return null
}
