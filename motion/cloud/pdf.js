// Format checks only. Files are untrusted and are always downloaded as binary.
export function validPDF(bytes){
 const decoder=new TextDecoder()
 return bytes.length<=768000 && /^%PDF-[12]\.\d/.test(decoder.decode(bytes.slice(0,8)))
  && /%%EOF[\s\0]*$/.test(decoder.decode(bytes.slice(-1024)))
}
