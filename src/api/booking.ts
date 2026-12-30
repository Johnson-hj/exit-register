import { http } from '@/utils/http'

/** 预约会议室 */
export function bookingMeeting(data: any) {
  return http.post('/booking/bookingMeeting', data, {
    serviceName: 'meeting',
  })
}

/** 预约详情 */
export function getBookingsById(id: string | number) {
  return http.get('/booking/getBookingsById', {
    serviceName: 'meeting',
    params: { id },
  })
}

/** 待开会记录 */
export function findAllByWaitingForMeeting(params?: any) {
  return http.get('/booking/findAllByWaitingForMeeting', {
    serviceName: 'meeting',
    params,
  })
}

/** 历史会议记录 */
export function findAllByHistoryMeeting(params?: any) {
  return http.get('/booking/findAllByHistoryMeeting', {
    serviceName: 'meeting',
    params,
  })
}

/** 取消预约 / 结束会议 */
export function cancelBooking(params: { id: string, type: string }) {
  return http.get('/booking/cancelBooking', {
    serviceName: 'meeting',
    params,
  })
}
