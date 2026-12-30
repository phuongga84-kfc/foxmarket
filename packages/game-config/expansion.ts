import {
  labels,
  roles,
  type Content,
  type Counts,
  type Recipe,
  type Machine,
  type Skill,
  type Candidate,
} from '../shared'
import { seed } from './index'
export const personnel = {
  caps: [1, 3, 5, 10, 20],
  fees: [520, 610, 380, 460, 490, 820],
  wages: [160, 180, 90, 130, 145, 210],
  trainingFee: 150,
  rotation: 900000,
}
const equipment = [
  'Bếp hấp',
  'Nhà kính',
  'Bàn chạm trổ',
  'Máy trộn mứt',
  'Máy thêu',
  'Bàn pha trà',
  'Bàn đóng gói',
  'Lò gốm',
]
export const machines: Machine[] = equipment.flatMap((name, trade) =>
  [1, 2, 3].map((level) => ({
    name: name + ' ' + ['tre', 'đồng', 'ngọc'][level - 1],
    id: 'm' + trade + level,
    trade,
    level,
    shop: level * 2 - 1,
    career: [1, 3, 6][level - 1],
    capacity: level,
    durability: 50 * level,
    speed: 1 + level * 0.12,
    quality: level * 3,
    price: 800 * level ** 3,
    repair: 75 * level,
    cost: level * 2,
  })),
)
export const skills: Skill[] = labels.flatMap((name, trade) =>
  ['study', 'speed', 'quality', 'saving', 'creative', 'lead'].map((id, i) => ({
    trade,
    id,
    label:
      ['Nghiên cứu', 'Sản xuất', 'Chất lượng', 'Tiết kiệm', 'Sáng tạo', 'Quản lý'][i] + ' · ' + name,
    hint: [
      '+2 điểm nghiên cứu mỗi lần thử',
      'Tăng 6% tốc độ làm',
      'Thêm 3 điểm chất lượng',
      'Tiết kiệm 1 phần nguyên liệu mỗi 10/5/4 món',
      'Cho phép tạo biến thể, tăng giới hạn mẫu',
      'Giảm 10% phí đào tạo',
    ][i],
    level: [1, 1, 2, 2, 3, 3][i],
    max: 3,
    cost: 1,
    parent: [undefined, undefined, 'study', 'speed', 'quality', 'saving'][i],
    x: i % 2,
    y: Math.floor(i / 2),
  })),
)
export function candidates(now: number): Candidate[] {
  const cycle = Math.floor(now / personnel.rotation)
  return roles.map((_, role) => {
    const k = (cycle + role) % 8
    return {
      id: 'staff' + cycle + 'x' + role,
      role,
      avatar: role,
      name: ['Bắp', 'Mận', 'Cốm', 'Đào', 'Gạo', 'Trúc', 'Tí', 'Mơ'][k],
      rare: ['Thông thường', 'Không phổ biến', 'Hiếm', 'Sử thi', 'Huyền thoại'][(cycle + role * 2) % 5],
      skill: 55 + k * 4,
      speed: 94 + (7 - k) * 3,
      accuracy: 83 + ((k * 5) % 16),
      capacity: 1 + (k % 3) * 0.08,
      stamina: 75 + ((k * 3) % 25),
      wage: personnel.wages[role],
      fee: personnel.fees[role],
      talent: ['Mời khách', 'Làm theo lô', 'Tiếp liệu', 'Ươm mầm', 'Gói quà', 'Điều phối'][role],
    }
  })
}
const extra: [string, string, number, number][] = [
  ['onion', 'Hành tím', 0, 40],
  ['melon', 'Bí đao', 3, 60],
  ['lotus', 'Hạt sen', 3, 80],
  ['nut', 'Lạc', 3, 50],
  ['flour', 'Bột mì', 3, 65],
  ['honey', 'Mật ong', 5, 90],
  ['tea', 'Búp trà', 5, 65],
  ['orange', 'Quýt', 5, 50],
  ['wicker', 'Giỏ mây', 6, 90],
  ['clay', 'Đất sét', 7, 65],
]
// Stable authored IDs. The last two fields are an optional predecessor and event.
type Row = [string, string, Counts, string, string, string?, number?]
const groups: Row[][] = [
  [
    ['roll', 'Giò lụa', { pork: 2, banana: 1 }, 'Hấp', 'goods0'],
    ['pickle', 'Dưa hành', { onion: 2, sugar: 1 }, 'Muối chua', 'goods1'],
    ['spring', 'Nem rán', { pork: 1, egg: 1, onion: 1 }, 'Chiên', 'goods2'],
    ['lotusrice', 'Cơm sen', { rice: 2, lotus: 1 }, 'Hấp', 'goods3'],
    ['minichung', 'Bánh chưng mini', { chung: 1, dong: 1 }, 'Gói bánh', 'goods4', 'chung'],
    ['five', 'Bánh chưng ngũ sắc', { chung: 1, gac: 1, beans: 1 }, 'Gói bánh', 'products7', 'chung'],
  ],
  [
    ['lily', 'Hoa ly', { plant: 1, soil: 1, pot: 1 }, 'Ươm củ', 'goods5'],
    ['grafted', 'Đào ghép', { peach: 1, graft: 1 }, 'Ghép cành', 'goods6', 'peach'],
    ['orchid', 'Chậu lan nghệ thuật', { plant: 2, wire: 1, pot: 1 }, 'Uốn dáng', 'goods7'],
    ['garden', 'Vườn xuân', { mum: 1, lily: 1, pot: 1 }, 'Phối hoa', 'products13', 'lily', 0],
    ['twin', 'Song mai', { mai: 1, wire: 1 }, 'Uốn dáng', 'products15', 'mai'],
  ],
  [
    ['print', 'Tranh Tết', { red: 1, paint: 1, ink: 1 }, 'In mộc bản', 'goods8'],
    ['fan', 'Quạt giấy', { paper: 2, bamboo: 1 }, 'Gấp giấy', 'goods9'],
    ['patternpaper', 'Họa tiết đồng tiền', { red: 1, paint: 1 }, 'In mộc bản', 'products19'],
    ['flowerlamp', 'Đèn hoa đào', { lantern: 1, paper: 1 }, 'Vẽ hoa', 'products22', 'lantern'],
    ['foil', 'Thiệp nhũ vàng', { paper: 1, ink: 1, paint: 1 }, 'Thư pháp', 'goods8'],
  ],
  [
    ['peanutbar', 'Kẹo lạc', { nut: 1, sugar: 1 }, 'Thắng đường', 'goods12'],
    ['melonjam', 'Mứt bí', { melon: 1, sugar: 1 }, 'Sên mứt', 'goods10'],
    ['lotusjam', 'Mứt sen', { lotus: 1, sugar: 1 }, 'Sên mứt', 'goods11'],
    ['beancake', 'Bánh đậu xanh', { beans: 2, sugar: 1 }, 'Ép khuôn', 'products4'],
    ['cookie', 'Bánh quy', { flour: 2, sugar: 1, egg: 1 }, 'Nướng', 'goods14'],
    ['mixnut', 'Hạt dinh dưỡng', { nut: 2, lotus: 1 }, 'Rang', 'goods15'],
    ['honeycake', 'Bánh mật ong', { flour: 2, honey: 1 }, 'Nướng', 'goods14'],
    ['gingersnap', 'Bánh gừng', { ginger: 1, flour: 1, egg: 1 }, 'Nướng', 'goods14'],
    ['candy', 'Kẹo dừa', { coconut: 2, sugar: 1 }, 'Thắng đường', 'goods12'],
    ['mochi', 'Bánh nếp', { rice: 1, beans: 1, sugar: 1 }, 'Ép khuôn', 'products4'],
    ['lotuscake', 'Bánh sen', { lotusjam: 1, flour: 1 }, 'Nướng', 'goods13', 'lotusjam'],
    [
      'assort',
      'Khay mứt ngũ vị',
      { melonjam: 1, gingerjam: 1, cocojam: 1 },
      'Xếp khay',
      'goods15',
      'melonjam',
    ],
  ],
  [
    ['scarf', 'Khăn đóng', { silk: 1, thread: 1 }, 'Khâu viền', 'goods18'],
    ['aodai', 'Áo dài truyền thống', { silk: 3, thread: 2 }, 'May đo', 'goods16'],
    ['modern', 'Áo dài cách tân', { silk: 2, thread: 2, cord: 1 }, 'May đo', 'goods17'],
    ['kid', 'Áo dài trẻ em', { silk: 2, thread: 1 }, 'May đo', 'goods19'],
    ['foxsuit', 'Áo linh vật', { silk: 3, thread: 2, paint: 1 }, 'May đo', 'goods20'],
    ['purse', 'Túi xách', { silk: 2, cord: 2, thread: 1 }, 'Khâu viền', 'goods21'],
    ['bow', 'Nơ lụa', { silk: 1, cord: 1 }, 'Thắt nút', 'products19'],
    ['shawl', 'Khăn choàng', { silk: 2, thread: 2 }, 'Khâu viền', 'goods18'],
    ['silkpouch', 'Ví lụa', { silk: 1, thread: 2 }, 'Thêu', 'goods21'],
    ['robe', 'Áo dài thêu', { aodai: 1, thread: 2 }, 'Thêu', 'goods16', 'aodai'],
    ['goldrobe', 'Áo dài gấm', { aodai: 1, silk: 1, paint: 1 }, 'Thêu', 'goods17', 'aodai'],
    ['festivalrobe', 'Lễ phục hội xuân', { modern: 1, scarf: 1 }, 'Phối bộ', 'goods17', 'modern', 6],
  ],
  [
    ['green', 'Trà xanh', { tea: 2 }, 'Ủ trà', 'goods22'],
    ['lotustea', 'Trà sen', { tea: 1, lotus: 1 }, 'Ủ trà', 'goods23'],
    ['daisytea', 'Trà hoa cúc', { tea: 1, mum: 1 }, 'Ủ trà', 'goods24', 'mum'],
    ['gingertea', 'Trà gừng', { tea: 1, ginger: 1 }, 'Ủ trà', 'wares0'],
    ['juice', 'Nước ép quýt', { orange: 2, sugar: 1 }, 'Ép quả', 'wares1'],
    ['settea', 'Bộ trà cao cấp', { green: 1, claycup: 1 }, 'Phối bộ', 'wares2', 'green'],
    ['blue', 'Trà hoa đậu biếc', { tea: 1, beans: 1, honey: 1 }, 'Pha lạnh', 'wares3'],
    ['sweetlotus', 'Trà sen mật ong', { lotustea: 1, honey: 1 }, 'Ủ trà', 'wares4', 'lotustea'],
    ['citrus', 'Trà quýt', { tea: 1, orange: 1 }, 'Pha lạnh', 'wares1'],
    ['honeyginger', 'Gừng mật ong', { ginger: 1, honey: 1 }, 'Pha ấm', 'wares0'],
    ['cocojuice', 'Dừa tắc', { coconut: 1, orange: 1 }, 'Ép quả', 'wares1'],
    ['mixtea', 'Trà xuân ba vị', { tea: 2, lotus: 1, orange: 1 }, 'Ủ trà', 'wares4'],
  ],
  [
    ['basket', 'Giỏ quà truyền thống', { wicker: 1, red: 1, orange: 1 }, 'Gói quà', 'wares5'],
    ['foodgift', 'Giỏ ẩm thực', { wicker: 1, chung: 1 }, 'Gói quà', 'wares6', 'chung'],
    ['candygift', 'Giỏ bánh kẹo', { wicker: 1, cookie: 1 }, 'Gói quà', 'wares7', 'cookie'],
    ['teagift', 'Giỏ trà', { wicker: 1, green: 1 }, 'Gói quà', 'wares8', 'green'],
    ['goldgift', 'Giỏ quà cao cấp', { wicker: 1, settea: 1, silk: 1 }, 'Phối bộ', 'wares9', 'settea'],
    ['mixedgift', 'Giỏ quà tùy phối', { wicker: 1, paper: 1, cord: 1 }, 'Phối bộ', 'wares5'],
    ['fruitgift', 'Giỏ quýt lộc', { wicker: 1, orange: 4 }, 'Gói quà', 'wares6'],
    ['nutgift', 'Giỏ hạt', { wicker: 1, nut: 2, lotus: 1 }, 'Gói quà', 'wares7'],
    ['honeygift', 'Giỏ mật', { wicker: 1, honey: 2 }, 'Gói quà', 'wares8'],
    ['luckgift', 'Giỏ lì xì', { wicker: 1, envelope: 2 }, 'Gói quà', 'wares5', 'envelope'],
    ['bloomgift', 'Giỏ hoa xuân', { wicker: 1, mum: 1 }, 'Gói quà', 'wares9', 'mum'],
    [
      'office',
      'Giỏ doanh nghiệp',
      { wicker: 1, lotustea: 1, cookie: 1 },
      'Phối bộ',
      'wares9',
      'lotustea',
      2,
    ],
  ],
  [
    ['claycup', 'Chén gốm', { clay: 2 }, 'Nung gốm', 'wares11'],
    ['ox', 'Tượng trâu', { clay: 3, paint: 1 }, 'Nặn tượng', 'wares10'],
    ['vase', 'Bình men lam', { clay: 3, paint: 2 }, 'Nung gốm', 'wares11'],
    ['cane', 'Hoa tre', { bamboo: 2, cord: 1 }, 'Đan tre', 'wares12'],
    ['keyring', 'Móc khóa', { wood: 1, cord: 1 }, 'Khắc gỗ', 'wares13'],
    ['silkart', 'Tranh lụa', { silk: 1, ink: 1, wood: 1 }, 'Vẽ hoa', 'wares14'],
    ['souvenir', 'Kỷ vật xuân', { wood: 1, paint: 1 }, 'Khắc gỗ', 'wares10'],
    ['casket', 'Hộp gỗ sơn mài', { wood: 2, paint: 2 }, 'Sơn mài', 'products23'],
    ['frame', 'Khung tranh tre', { bamboo: 2, wood: 1 }, 'Đan tre', 'wares14'],
    ['teapot', 'Ấm gốm', { clay: 3, wood: 1 }, 'Nung gốm', 'wares11'],
    ['cupset', 'Bộ chén thủ công', { claycup: 2, paint: 1 }, 'Tráng men', 'wares2', 'claycup'],
    ['goldox', 'Trâu vàng', { ox: 1, paint: 1 }, 'Sơn mài', 'wares10', 'ox'],
  ],
]
export const rarities = ['Thông thường', 'Không phổ biến', 'Hiếm', 'Sử thi', 'Huyền thoại', 'Giới hạn']
export function expand(old: Content): Content {
  const c = structuredClone(old)
  for (const [j, [id, name, trade, price]] of extra.entries())
    if (!c.items.some((i) => i.id === id))
      c.items.push({
        id,
        name,
        trade,
        price,
        kind: 'raw',
        active: true,
        quality: 75,
        sprite: 0,
        art: 'wares' + (15 + j),
      })
  for (const [trade, group] of groups.entries())
    for (const [j, [id, name, needs, tech, art, requires, festival]] of group.entries()) {
      if (c.recipes.some((r) => r.id === id)) continue
      const hard = !!requires,
        artisan = j === 9 || id === 'orchid'
      const r: Recipe = {
        id,
        name,
        trade,
        needs,
        tech,
        ...(requires ? { requires } : {}),
        ...(festival !== undefined ? { festival } : {}),
        active: true,
        level: hard ? 2 : 1,
        seconds: j === 0 ? 10 : hard ? 55 : 16 + j * 2,
        pass: hard ? 75 : 60,
        rare: rarities[festival !== undefined ? 5 : artisan ? 4 : hard ? 3 : j % 3],
        stages: hard ? 2 : 1,
        secret: j === 10 || id === 'five',
        artisan,
      }
      c.recipes.push(r)
      c.items.push({
        id,
        name,
        trade,
        art,
        kind: 'product',
        price: 0,
        sprite: 0,
        active: true,
        quality: 0,
      })
    }
  for (const r of [...c.recipes].sort((a, b) => Number(!!a.requires) - Number(!!b.requires))) {
    if (['gingerjam', 'cocojam'].includes(r.id)) r.groups = [0, 3]
    if (['box'].includes(r.id)) r.groups = [2, 7]
    if (r.rare === 'Phổ biến') r.rare = rarities[0]
    if (r.rare === 'Quý') r.rare = rarities[3]
    const i = c.items.find((i) => i.id === r.id)!
    if (!i.price)
      i.price =
        Object.entries(r.needs).reduce(
          (n, [id, q]) => n + c.items.find((i) => i.id === id)!.price * q,
          0,
        ) +
        300 +
        r.seconds * 8
    if ([0, 3, 5].includes(i.trade)) i.life = 16
    i.groups = r.groups
  }
  for (const i of c.items.filter((i) => i.kind === 'raw')) {
    i.groups = [...new Set([i.trade, ...c.recipes.filter((r) => r.needs[i.id]).map((r) => r.trade)])]
    if (['egg', 'pork', 'orange', 'coconut'].includes(i.id)) i.life = 24
  }
  for (let trade = 3; trade < 8; trade++)
    if (!c.npcs.some((n) => n.trade === trade))
      c.npcs.push({
        name: ['Cô Mía', 'Dì Kim', 'Anh Sen', 'Chị Lụa', 'Bác Mộc'][trade - 3],
        avatar: 16 + trade - 3,
        trade,
        min: 0,
        factor: 1,
      })
  c.balance.levels.splice(
    3,
    2,
    { name: 'Thương quán', price: 150000, slots: 6, capacity: 2000 },
    { name: 'Thương hội', price: 500000, slots: 10, capacity: 10000 },
  )
  return c
}
export const expanded = expand(seed)
