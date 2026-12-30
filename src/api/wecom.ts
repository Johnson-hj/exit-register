import { http } from '@/utils/http'

export interface Department {
  id: number
  name: string
  parentid: number
  order: number
}

export interface User {
  userid: string
  name: string
  department: number[]
  open_userid?: string
  avatar?: string
}

export interface DepartmentListResponse {
  errcode: number
  errmsg: string
  department: Department[]
}

export interface UserListResponse {
  errcode: number
  errmsg: string
  userlist: User[]
}

/**
 * 获取部门列表
 * @param id 部门id。获取指定部门及其下的子部门（以及及子部门的子部门等等，递归）。 如果不填，默认获取全量组织架构
 */
export function getDepartmentList(id?: number) {
  return http.get<DepartmentListResponse>('/api/wecom/department/list', {
    serviceName: 'meeting',
    params: { id },
  })
}

/**
 * 获取部门成员详情
 * @param department_id 获取的部门id
 * @param fetch_child 1/0：是否递归获取子部门下面的成员
 */
export function getDepartmentUsers(department_id: number, fetch_child: number = 0) {
  return http.get<UserListResponse>('/api/wecom/user/list', {
    serviceName: 'meeting',
    params: { department_id, fetch_child },
  })
}
