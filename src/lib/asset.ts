export const BASE = import.meta.env.BASE_URL

export const asset = (p: string) => BASE + p.replace(/^\//, '')
