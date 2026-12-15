// High-detail 16-bit Pixel Art Sprite Matrix Renderer (Stardew Valley Palette)
const PALETTE = {
  '.': null,
  'K': '#291709', // Dark outline
  'R': '#c93b2b', // Cabin roof red
  'r': '#9e281b', // Roof shadow
  'Y': '#f5b942', // Roof trim / gold wheat
  'y': '#d48b22', // Wheat shade
  'W': '#b56e35', // Wood wall light
  'w': '#854b1e', // Wood wall dark
  'D': '#592e10', // Door / fence post
  'B': '#7dd3fc', // Window glass
  'S': '#8a8279', // Stone chimney / foundation
  's': '#5c5650', // Stone dark
  'G': '#2d7a31', // Pine tree dark green
  'g': '#4ca644', // Pine tree mid green
  'L': '#7cd459', // Leaf highlight
  'T': '#6e3d18', // Tree trunk
  'E': '#e63946', // Strawberry red
  'e': '#ffb4a2', // Berry shine
  'O': '#f77f00', // Pumpkin orange
  'C': '#38bdf8', // Ancient fruit cyan
  'F': '#facc15', // Wildflower yellow
  'P': '#f472b6'  // Wildflower pink
};

function bakePixelSprite(grid, scale = 3) {
  const h = grid.length;
  const w = grid[0].length;
  const off = document.createElement('canvas');
  off.width = w * scale;
  off.height = h * scale;
  const octx = off.getContext('2d');
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const col = PALETTE[grid[r][c]];
      if (col) {
        octx.fillStyle = col;
        octx.fillRect(c * scale, r * scale, scale, scale);
      }
    }
  }
  return off;
}

const PIXEL_SPRITES = {
  cabin: bakePixelSprite([
    "................SSSS....",
    "................SssS....",
    "...........KKKK.SssS....",
    ".........KKRRRRKSssS....",
    ".......KKRRRRRRRKSsS....",
    ".....KKRRRRRRRRRRKK.....",
    "...KKRRRRRRRRRRRRRRKK...",
    "..KRRRRRRRRRRRRRRRRRRK..",
    ".KrrrrrrrrrrrrrrrrrrrrK.",
    "KYYYYYYYYYYYYYYYYYYYYYYK",
    ".KWWWWWWWWWWWWWWWWWWWWK.",
    ".KwwKBBKWWWWWWWWKBBKwwK.",
    ".KwwKBBKWWKKKKWWKBBKwwK.",
    ".KwwwwwwwwKDDKwwwwwwwwK.",
    ".KWWWWWWWWKDDKWWWWWWWWK.",
    ".KwwwwwwwwKDYKwwwwwwwwK.",
    ".KSSSSSSSSKDDKSSSSSSSSK.",
    "KKKKKKKKKKKKKKKKKKKKKKKK"
  ], 4),

  tree: bakePixelSprite([
    "......KKKK......",
    "....KKLLLLKK....",
    "...KLggggggLK...",
    "..KLggggggggLK..",
    ".KKggggggggggKK.",
    "KLggggggggggggLK",
    "KggggGGGGGGggggK",
    ".KKGGggggggGGKK.",
    "KLggggggggggggLK",
    "KggggGGGGGGggggK",
    ".KKGGGGGGGGGGKK.",
    "...KKKKKKKKKK...",
    "......KTTK......",
    "......KTTK......",
    ".....KKTTKK.....",
    ".....KKKKKK....."
  ], 3),

  wheat: bakePixelSprite([
    "...KY..KY..KY...",
    "..KYYKKYYKKYYK..",
    "..KyYKKyYKKyYK..",
    "..KYYKKYYKKYYK..",
    "...Ky..Ky..Ky...",
    "...Ky..Ky..Ky...",
    "...Ky..Ky..Ky...",
    "..KKyKKKyKKKyK.."
  ], 3),

  berry: bakePixelSprite([
    "....KK....KK....",
    "..KKLLKKKKLLKK..",
    ".KLgggLKKLgggLK.",
    ".KgEEgLKKLgEEgK.",
    ".KgEeEKLLKEeEgK.",
    "..KggEEggEEggK..",
    "...KKeEKKKeEK...",
    "....KKKKKKKK...."
  ], 3),

  pumpkin: bakePixelSprite([
    "......KggK......",
    "....KKOOOOKK....",
    "..KKOOYOOYOOOK..",
    ".KOOOYOOOOYOOOK.",
    ".KOOOYOOOOYOOOK.",
    ".KOOOYOOOOYOOOK.",
    "..KKOOYOOYOOOK..",
    "....KKKKKKKK...."
  ], 3),

  ancient: bakePixelSprite([
    ".....KKLLKK.....",
    "....KLggggLK....",
    "...KKCCCCCCKK...",
    "..KCCBBCCCCCCK..",
    "..KCCBBCCCCCCK..",
    "...KKCCCCCCKK...",
    ".....KggggK.....",
    "......KKKK......"
  ], 3),

  sprout: bakePixelSprite([
    "................",
    "................",
    "....KK....KK....",
    "...KLLK..KLLK...",
    "....KKgKKgKK....",
    "......KggK......",
    "......KggK......",
    ".....KKKKKK....."
  ], 3)
};
