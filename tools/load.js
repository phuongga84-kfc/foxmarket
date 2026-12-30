import http from 'k6/http'
import { check } from 'k6'
import crypto from 'k6/crypto'
export const options = {
  scenarios: { returns: { executor: 'per-vu-iterations', vus: 16, iterations: 1, maxDuration: '2m' } },
  thresholds: { checks: ['rate==1'], http_req_failed: ['rate==0'] },
}
const api = 'http://127.0.0.1:4291/api/'
function post(path, data) {
  const id = crypto.sha256(String(__VU) + 'load' + path, 'hex')
  const key =
    id.slice(0, 8) +
    '-' +
    id.slice(8, 12) +
    '-4' +
    id.slice(13, 16) +
    '-b' +
    id.slice(17, 20) +
    '-' +
    id.slice(20, 32)
  return http.post(api + path, JSON.stringify(data), {
    headers: { 'X-Fox': '1', 'Content-Type': 'application/json', 'Idempotency-Key': key },
  })
}
export default function () {
  const login = post('auth/login', { email: 'load' + __VU + '@example.test', password: 'Load-Fox-Only' })
  check(login, { login: (r) => r.status === 200 })
  const s = http.get(api + 'state')
  check(s, { cap: (r) => r.status === 200 && r.json('player.report.credited') === 14400000 })
  const id = s.json('player.report.id')
  const result = post('game/claim', { id })
  check(result, { claim: (r) => r.status === 200 && !r.json('player.report') })
  const retry = post('game/claim', { id })
  check(retry, {
    retry: (r) => r.status === 200 && r.json('player.coins') === result.json('player.coins'),
  })
}
