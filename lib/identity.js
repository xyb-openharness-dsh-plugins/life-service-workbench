/**
 * 身份常量：插件 id、API 前缀、数据根目录名、UI 入口（跨病种生活服务线 · 小生服宝 LifePal）。
 * `PLUGIN_ID` 必须与 cordis.patch.yml 的 insert id 一致（life-service-main）。
 * `API_PREFIX` 必须为包名 slug（life-service-workbench）子串，保证路由同源不碰撞。
 */
export const PLUGIN_ID = 'life-service-main'
export const PACKAGE_NAME = '@xyb-community/life-service-workbench'
export const API_PREFIX = 'life-service'
export const HOME_DIR = 'life-service'
export const DB_FILE = 'life_service_workbench.sqlite'
export const UI_ENTRY = 'index.html'
export const DEV_PORT = 7868
