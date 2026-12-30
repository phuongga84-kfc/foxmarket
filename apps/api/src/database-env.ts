import { existsSync } from 'node:fs'
import { loadEnvFile } from 'node:process'
import { connect } from './db'

export function readDatabaseEnv() {
  if (process.env.NODE_ENV !== 'test' && existsSync('.env')) loadEnvFile('.env')
  return databaseSettings(process.env)
}

export function databaseSettings(env: Record<string, string | undefined>) {
  const address = env.MONGODB_URI?.trim()
  const user = env.MONGODB_USERNAME
  const pass = env.MONGODB_PASSWORD
  const dbName = env.MONGODB_DATABASE?.trim() || 'foxmarket'
  if (!address) {
    if (user || pass) throw new Error('Thiếu MONGODB_URI. Hãy điền địa chỉ cụm MongoDB trong .env.')
    const legacy = env.MONGO_URI?.trim()
    return legacy ? { uri: legacy, options: {} } : null
  }
  if (!/^mongodb(?:\+srv)?:\/\/[^\s]+$/i.test(address) || /[<>]/.test(address))
    throw new Error('MONGODB_URI phải là URI MongoDB đầy đủ, không chứa chỗ trống mẫu.')
  if (Boolean(user) !== Boolean(pass))
    throw new Error('Cần điền cả MONGODB_USERNAME và MONGODB_PASSWORD.')
  if (user && /^mongodb(?:\+srv)?:\/\/[^/?]*@/i.test(address))
    throw new Error('Hãy bỏ thông tin đăng nhập khỏi MONGODB_URI khi dùng hai biến xác thực riêng.')
  if (dbName.includes('\0') || /[\\/."$*<>:|?\s]/.test(dbName) || Buffer.byteLength(dbName) > 63)
    throw new Error('Tên MONGODB_DATABASE không hợp lệ.')
  return { uri: address, options: { dbName, ...(user && pass ? { user, pass } : {}) } }
}

export async function openDatabase(config: ReturnType<typeof databaseSettings>) {
  if (!config) throw new Error('Hãy điền MONGODB_URI trong .env hoặc dùng npm run dev để chơi cục bộ.')
  try {
    await connect(config.uri, config.options)
  } catch (err) {
    const type = err instanceof Error ? err.name : 'Error'
    throw new Error(
      'Không mở được MongoDB (' +
        type +
        '). Kiểm tra địa chỉ, quyền truy cập, tài khoản và cấu hình replica set.',
    )
  }
}
