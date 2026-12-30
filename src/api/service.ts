// 服务名
const serviceName = {
  'sonep-uas': '/sonep-uas',
  'meeting': '/meeting',
  'sonep-sms': '/sonep-sms',
}

export type ServiceName = keyof typeof serviceName
export default serviceName
