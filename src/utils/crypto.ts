import { HmacSHA256, enc, MD5 } from 'crypto-js'

const key = 'f4979b71109eec7f04573a9164a28b8fd9b4b022425b71c7705cf6f1'

export function secretKey(password: string) {
  return HmacSHA256(password, HmacSHA256(password, key)).toString()
}

export function base64Encode(token: string) {
  const temp = enc.Utf8.parse(token)
  return enc.Base64.stringify(temp)
}

export function md5Encode(word: any) {
  return MD5(word).toString()
}
