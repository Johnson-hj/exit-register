import { http } from '@/utils/http'

/** 会议室列表 */
export function getRoomList(params?: any) {
  return http.get('/room/list', {
    serviceName: 'meeting',
    params,
  })
}
