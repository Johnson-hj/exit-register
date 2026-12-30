import { stringify } from 'qs'
import { http } from '@/utils/http'
import { ContentTypeEnum } from '@/enums/request-enum'
import { secretKey } from '@/utils/crypto'

export function loginCaptchaApi(data: {
  userName: string
  password: string
  captcha: string
  captchaKey: string
}) {
  const body = stringify({
    grant_type: 'captcha',
    client_id: 'sonep-client',
    client_secret: 'b5a3f03c1d7816921e2698be7c208f97',
    username: data.userName,
    password: secretKey(data.password),
    captcha: data.captcha,
    captchaKey: data.captchaKey,
  })

  return http.post('/oauth/token', body, {
    serviceName: 'sonep-uas',
    headers: {
      'Content-Type': ContentTypeEnum.FORM_URLENCODED,
    },
  })
}

export function getCaptchaImgApi() {
  return http.get('/captcha/captchaImg', {
    serviceName: 'sonep-uas',
  })
}

export function getUserInfoApi() {
  return http.get('/userinfo/getUserInfo', {
    serviceName: 'sonep-uas',
  })
}

export function getWeChatUserByUserIdApi(userId: string) {
  return http.get(`/weChatUserInfo/getByUserId/${userId}`, {
    serviceName: 'sonep-uas',
  })
}

export function logoutApi() {
  return http.get('/logout', {
    serviceName: 'sonep-uas',
  })
}
