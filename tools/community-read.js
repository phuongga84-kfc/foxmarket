import http from 'k6/http'
import { check } from 'k6'
export const options = { vus: 25, iterations: 50, thresholds: { checks: ['rate==1'] } }
export default function () {
  const res = http.get('http://127.0.0.1:4293/api/town?tab=auction', {
    headers: { Cookie: 'sid=' + __ENV.TEST_SESSION },
  })
  const season = http.get('http://127.0.0.1:4293/api/season', {
    headers: { Cookie: 'sid=' + __ENV.TEST_SESSION },
  })
  check(season, { 'Mùa giải': (r) => r.status === 200 && Array.isArray(r.json('events')) })
  check(res, { 'Phiên đấu giá': (r) => r.status === 200 && Array.isArray(r.json('deals')) })
}
