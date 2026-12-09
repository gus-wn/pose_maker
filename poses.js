// 포즈 정의 + SVG 마네킹 렌더러
// 팔 각도: 0 = 아래로 내림, 90 = 옆으로 뻗음, 180 = 위로 듦, 음수 = 몸 안쪽(가슴 앞)
// a2 = 팔꿈치 아래(아래팔) 각도. 없으면 팔을 곧게 뻗음.
// tx/ty = 얼굴이 향하는 방향(머리 십자선 이동), tilt = 고개 기울기, rot = 몸 전체 회전

const CATEGORIES = [
  { id: 'top', label: '🔥 TOP' },
  { id: 'pos', label: '긍정' },
  { id: 'neg', label: '부정' },
  { id: 'info', label: '정보성' },
  { id: 'daily', label: '일상' },
  { id: 'basic', label: '기본' },
];

const TOP10 = ['thumbs', 'cheer', 'heart', 'cry', 'sulk', 'coffee', 'laptop', 'point', 'wave', 'sleep'];

const POSES = [
  // ───────── 긍정 12 ─────────
  { id: 'thumbs', cat: 'pos', ko: '최고!', en: 'giving a big thumbs up with the right hand, cheerful', la: 15, ra: 100, ra2: 170, props: [{ e: '👍', at: 'rh', dy: -3, s: 13 }] },
  { id: 'vsign', cat: 'pos', ko: '브이', en: 'making a V (peace) sign with the right hand next to the face', la: 15, ra: 120, ra2: 175, tx: 3, props: [{ e: '✌️', at: 'rh', dy: -3, s: 12 }] },
  { id: 'cheer', cat: 'pos', ko: '만세', en: 'jumping with joy, both arms raised high in the air', la: 160, ra: 160, legs: 'jump', props: [{ e: '✨', x: 16, y: 20, s: 12 }, { e: '✨', x: 86, y: 26, s: 10 }] },
  { id: 'heart', cat: 'pos', ko: '머리 위 하트', en: 'making a big heart shape with both arms above the head', la: 165, la2: 235, ra: 165, ra2: 235, props: [{ e: '❤️', x: 50, y: 6, s: 10 }] },
  { id: 'clap', cat: 'pos', ko: '박수', en: 'clapping hands happily in front of the chest', la: -20, la2: -70, ra: -20, ra2: -70, front: true, props: [{ e: '👏', x: 50, y: 66, s: 12 }] },
  { id: 'cheeks', cat: 'pos', ko: '볼 감싸기', en: 'cupping both cheeks with the hands, blushing and delighted', la: 40, la2: 160, ra: 40, ra2: 160, front: true, tilt: -6, props: [{ e: '🌸', x: 84, y: 16, s: 12 }] },
  { id: 'dance', cat: 'pos', ko: '신나는 춤', en: 'dancing joyfully, one arm up and one arm out, body tilted', la: 150, ra: 60, ra2: 10, rot: -8, tilt: 8, legs: 'jump', props: [{ e: '🎵', x: 86, y: 18, s: 12 }] },
  { id: 'kiss', cat: 'pos', ko: '손키스', en: 'blowing a kiss with one hand, playful and lovely', la: 15, ra: 110, ra2: 60, tx: 5, props: [{ e: '💕', x: 86, y: 30, s: 12 }] },
  { id: 'thanks', cat: 'pos', ko: '감사 인사', en: 'bowing politely to say thank you, hands together in front', la: -10, ra: -10, front: true, ty: 8, tilt: 0, rot: 0, bow: true, props: [{ e: '🙇', x: 86, y: 14, s: 11 }] },
  { id: 'ok', cat: 'pos', ko: 'OK', en: 'making an OK hand sign with a confident smile', la: 15, ra: 110, ra2: 160, props: [{ e: '👌', at: 'rh', dy: -3, s: 12 }] },
  { id: 'party', cat: 'pos', ko: '축하해', en: 'celebrating with a party popper, confetti flying', la: 15, ra: 130, props: [{ e: '🎉', at: 'rh', dx: 4, dy: -4, s: 14 }] },
  { id: 'hug', cat: 'pos', ko: '꼬옥', en: 'hugging oneself warmly with both arms crossed over the chest, happy', la: -40, la2: -110, ra: -40, ra2: -110, front: true, props: [{ e: '💗', x: 84, y: 18, s: 12 }] },

  // ───────── 부정 19 ─────────
  { id: 'cry', cat: 'neg', ko: '엉엉', en: 'crying loudly with big tears, rubbing eyes with both hands', la: 40, la2: 165, ra: 40, ra2: 165, front: true, props: [{ e: '💧', x: 20, y: 40, s: 10 }, { e: '💧', x: 80, y: 44, s: 10 }] },
  { id: 'sulk', cat: 'neg', ko: '삐짐', en: 'sulking with arms crossed, face turned away, pouting', la: -40, la2: -110, ra: -40, ra2: -110, front: true, tx: -8, props: [{ e: '💢', x: 82, y: 16, s: 12 }] },
  { id: 'knockdown', cat: 'neg', ko: '녹다운', en: 'collapsed face down flat on the floor, exhausted', la: 160, ra: 160, rot: 90, dx: -14, dy: 6, legs: 'stand', props: [{ e: '💫', x: 80, y: 46, s: 10 }] },
  { id: 'despair', cat: 'neg', ko: '머리 감싸기', en: 'grabbing the head with both hands in despair and panic', la: 120, la2: 175, ra: 120, ra2: 175, front: true, props: [{ e: '😱', x: 84, y: 14, s: 11 }] },
  { id: 'tremble', cat: 'neg', ko: '덜덜', en: 'trembling with fear, shaking, arms close to the body', la: 5, ra: 5, fx: 'shake' },
  { id: 'nervous', cat: 'neg', ko: '식은땀', en: 'nervous and sweating a lot, awkward stiff pose', la: 25, ra: 25, props: [{ e: '💦', x: 80, y: 18, s: 12 }, { e: '💦', x: 18, y: 30, s: 9 }] },
  { id: 'angry', cat: 'neg', ko: '화남', en: 'angry, clenching both fists, stomping', la: 50, la2: 130, ra: 50, ra2: 130, legs: 'wide', props: [{ e: '💢', x: 82, y: 14, s: 13 }] },
  { id: 'sigh', cat: 'neg', ko: '한숨', en: 'sighing deeply with drooping shoulders, looking down', la: 5, ra: 5, ty: 8, tilt: 6, props: [{ e: '💨', x: 78, y: 46, s: 11 }] },
  { id: 'facepalm', cat: 'neg', ko: '이마 짚기', en: 'facepalm, covering the face with one hand in frustration', la: 15, ra: 40, ra2: 170, front: true, ty: 6, tilt: 6 },
  { id: 'gloomy', cat: 'neg', ko: '우울', en: 'sitting and hugging knees, gloomy and sad', la: -20, la2: -80, ra: -20, ra2: -80, front: true, legs: 'sit', dy: 6, ty: 6, props: [{ e: '☁️', x: 50, y: 4, s: 11 }] },
  { id: 'melt', cat: 'neg', ko: '녹아내림', en: 'melting into a puddle on the floor from exhaustion', squash: true, la: 80, ra: 80, legs: 'none', props: [{ e: '🫠', x: 84, y: 22, s: 11 }] },
  { id: 'shock', cat: 'neg', ko: '충격', en: 'shocked and stunned, frozen with mouth open, exclamation mark', la: 30, ra: 30, legs: 'wide', props: [{ e: '❗', x: 82, y: 14, s: 13 }] },
  { id: 'confused', cat: 'neg', ko: '갸우뚱', en: 'confused, tilting the head with a question mark, scratching head', la: 15, ra: 120, ra2: 175, tilt: 14, props: [{ e: '❓', x: 82, y: 12, s: 12 }] },
  { id: 'tired', cat: 'neg', ko: '졸려', en: 'very tired and sleepy, eyes half closed, slouching', la: 0, ra: 0, ty: 8, tilt: -10, props: [{ e: '😪', x: 82, y: 16, s: 11 }] },
  { id: 'sick', cat: 'neg', ko: '아파요', en: 'feeling sick with a fever, thermometer in mouth, ice pack on head', la: 15, ra: 15, props: [{ e: '🤒', x: 82, y: 16, s: 11 }, { e: '🌡️', x: 60, y: 46, s: 9 }] },
  { id: 'soul', cat: 'neg', ko: '영혼 탈출', en: 'soul leaving the body, sitting limp and drained', la: 0, ra: 0, legs: 'sit', dy: 6, props: [{ e: '👻', x: 78, y: 10, s: 13 }] },
  { id: 'beg', cat: 'neg', ko: '제발', en: 'kneeling and begging with both hands pressed together', la: -10, la2: -150, ra: -10, ra2: -150, front: true, legs: 'kneel', dy: 4, props: [{ e: '🙏', x: 50, y: 58, s: 11 }] },
  { id: 'fume', cat: 'neg', ko: '부들부들', en: 'fuming with suppressed anger, fists shaking at the sides', la: 10, ra: 10, fx: 'shake', props: [{ e: '😤', x: 82, y: 16, s: 11 }] },
  { id: 'lonely', cat: 'neg', ko: '쓸쓸', en: 'standing alone from behind, lonely, looking away', back: true, la: 5, ra: 5, props: [{ e: '🍂', x: 18, y: 22, s: 11 }] },

  // ───────── 정보성 9 ─────────
  { id: 'point', cat: 'info', ko: '이쪽이에요', en: 'pointing to the right side with one hand, explaining', la: 15, ra: 90, tx: 4, props: [{ e: '👉', at: 'rh', dx: 3, s: 12 }] },
  { id: 'pointdown', cat: 'info', ko: '아래 보세요', en: 'pointing down with both index fingers, arms spread', la: 70, la2: 20, ra: 70, ra2: 20, ty: 6, props: [{ e: '👇', at: 'lh', dy: 4, s: 10 }, { e: '👇', at: 'rh', dy: 4, s: 10 }] },
  { id: 'sign', cat: 'info', ko: '팻말 들기', en: 'holding up a blank sign board beside the body', la: 15, ra: 120, ra2: 170, board: true },
  { id: 'mic', cat: 'info', ko: '발표', en: 'speaking into a microphone held in one hand, other arm gesturing', la: -20, la2: -120, ra: 90, ra2: 120, front: true, props: [{ e: '🎤', at: 'lh', dy: -2, s: 11 }] },
  { id: 'wand', cat: 'info', ko: '짠!', en: 'waving a magic wand with sparkles, ta-da pose', la: 15, ra: 110, props: [{ e: '🪄', at: 'rh', dx: 3, dy: -3, s: 12 }, { e: '✨', x: 86, y: 30, s: 10 }] },
  { id: 'lecture', cat: 'info', ko: '설명 중', en: 'explaining like a teacher holding a pointer stick', la: 15, ra: 140, stick: true, tx: 3 },
  { id: 'raisehand', cat: 'info', ko: '질문 있어요', en: 'raising one hand high to ask a question', la: 15, ra: 175, props: [{ e: '✋', at: 'rh', dy: -4, s: 11 }] },
  { id: 'present', cat: 'info', ko: '소개합니다', en: 'presenting with both arms open wide, welcoming gesture', la: 100, ra: 100 },
  { id: 'check', cat: 'info', ko: '체크', en: 'holding a clipboard and checking items with a pen', la: -20, la2: -90, ra: -10, ra2: -60, front: true, ty: 6, props: [{ e: '📋', x: 44, y: 70, s: 13 }, { e: '✅', x: 82, y: 18, s: 11 }] },

  // ───────── 일상 25 ─────────
  { id: 'coffee', cat: 'daily', ko: '커피 한 잔', en: 'drinking a cup of coffee, relaxed', la: 15, ra: -10, ra2: -110, front: true, props: [{ e: '☕', at: 'rh', dy: -3, s: 12 }] },
  { id: 'eat', cat: 'daily', ko: '밥 먹기', en: 'eating a bowl of rice with chopsticks happily', la: -20, la2: -90, ra: 30, ra2: 150, front: true, props: [{ e: '🍚', at: 'lh', dy: 2, s: 12 }] },
  { id: 'phone', cat: 'daily', ko: '폰 보기', en: 'looking down at a smartphone held in both hands', la: -20, la2: -100, ra: -20, ra2: -100, front: true, ty: 8, props: [{ e: '📱', x: 50, y: 66, s: 11 }] },
  { id: 'call', cat: 'daily', ko: '통화 중', en: 'talking on the phone held to the ear', la: 15, ra: 40, ra2: 170, front: true, tx: -4, props: [{ e: '📞', at: 'rh', s: 10 }] },
  { id: 'laptop', cat: 'daily', ko: '노트북 작업', en: 'working on a laptop at a desk, typing', la: -15, la2: -70, ra: -15, ra2: -70, front: true, ground: 82, ty: 7, props: [{ e: '💻', x: 50, y: 76, s: 15 }] },
  { id: 'study', cat: 'daily', ko: '공부', en: 'studying at a desk with an open book, focused', la: -15, la2: -70, ra: -15, ra2: -70, front: true, ground: 82, ty: 8, props: [{ e: '📖', x: 50, y: 77, s: 14 }] },
  { id: 'sleep', cat: 'daily', ko: '꿀잠', en: 'sleeping peacefully lying on the side, hugging a pillow', la: 30, ra: 20, rot: -90, dx: 14, dy: 6, legs: 'stand', props: [{ e: '💤', x: 80, y: 30, s: 12 }] },
  { id: 'music', cat: 'daily', ko: '음악 감상', en: 'listening to music with big headphones, sitting on a mat', la: 20, ra: 20, legs: 'sit', dy: 6, headphones: true, props: [{ e: '🎶', x: 84, y: 16, s: 11 }] },
  { id: 'yoga', cat: 'daily', ko: '스트레칭', en: 'stretching both arms up, doing yoga', la: 175, ra: 175, legs: 'wide', props: [{ e: '🧘', x: 84, y: 30, s: 10 }] },
  { id: 'subway', cat: 'daily', ko: '출근길', en: 'commuting, standing in a subway holding the hand strap', la: 175, ra: 10, props: [{ e: '🚇', x: 84, y: 76, s: 11 }] },
  { id: 'beer', cat: 'daily', ko: '건배', en: 'raising a glass of beer for a toast', la: 15, ra: 130, props: [{ e: '🍺', at: 'rh', dy: -3, s: 13 }] },
  { id: 'walk', cat: 'daily', ko: '산책', en: 'walking leisurely, side view, arms swinging', la: 30, ra: -30, tx: 10, legs: 'walk' },
  { id: 'run', cat: 'daily', ko: '달리기', en: 'running fast, arms swinging, leaning forward', la: 60, la2: 140, ra: -50, ra2: 30, tx: 10, rot: 10, legs: 'walk', props: [{ e: '💨', x: 14, y: 70, s: 11 }] },
  { id: 'wave', cat: 'daily', ko: '안녕!', en: 'waving hello with one hand raised, friendly smile', la: 15, ra: 150, ra2: 180, props: [{ e: '👋', at: 'rh', dy: -3, s: 12 }] },
  { id: 'peek', cat: 'daily', ko: '빼꼼', en: 'peeking out from behind a wall, only head and hands visible', peek: true },
  { id: 'tablet', cat: 'daily', ko: '엎드려 태블릿', en: 'lying on the stomach on the floor watching a tablet', la: 160, ra: 160, rot: 90, dx: -14, dy: 6, tx: -8, props: [{ e: '📲', x: 82, y: 86, s: 11 }] },
  { id: 'hungry', cat: 'daily', ko: '배고파', en: 'holding the belly, hungry, drooling', la: -10, la2: -80, ra: -10, ra2: -80, front: true, props: [{ e: '🍙', x: 82, y: 16, s: 11 }] },
  { id: 'shopping', cat: 'daily', ko: '쇼핑', en: 'carrying shopping bags in both hands, excited', la: 25, ra: 25, props: [{ e: '🛍️', at: 'lh', dy: 4, s: 12 }, { e: '🛍️', at: 'rh', dy: 4, s: 12 }] },
  { id: 'umbrella', cat: 'daily', ko: '우산', en: 'holding an umbrella on a rainy day', la: 15, ra: 60, ra2: 170, props: [{ e: '☂️', at: 'rh', dy: -8, s: 18 }] },
  { id: 'cook', cat: 'daily', ko: '요리', en: 'cooking with a frying pan, flipping food', la: -20, la2: -90, ra: 70, ra2: 20, front: true, props: [{ e: '🍳', at: 'rh', dx: 4, s: 12 }] },
  { id: 'brush', cat: 'daily', ko: '양치', en: 'brushing teeth with a toothbrush', la: 15, ra: 30, ra2: 150, front: true, props: [{ e: '🪥', at: 'rh', s: 10 }] },
  { id: 'workout', cat: 'daily', ko: '운동', en: 'lifting dumbbells, working out, strong pose', la: 90, la2: 180, ra: 90, ra2: 180, legs: 'wide', props: [{ e: '💪', x: 84, y: 16, s: 11 }] },
  { id: 'news', cat: 'daily', ko: '신문 읽기', en: 'reading a newspaper held open with both hands', la: -10, la2: -60, ra: -10, ra2: -60, front: true, props: [{ e: '📰', x: 50, y: 64, s: 18 }] },
  { id: 'game', cat: 'daily', ko: '게임', en: 'playing a video game with a controller, sitting', la: -20, la2: -90, ra: -20, ra2: -90, front: true, legs: 'sit', dy: 6, props: [{ e: '🎮', x: 50, y: 70, s: 12 }] },
  { id: 'bye', cat: 'daily', ko: '퇴근!', en: 'leaving work happily with a bag over the shoulder, waving goodbye', la: 20, ra: 160, tx: 6, legs: 'walk', props: [{ e: '🎒', at: 'lh', dy: 3, s: 11 }] },

  // ───────── 기본 3 ─────────
  { id: 'front', cat: 'basic', ko: '정면', en: 'standing still facing the front, neutral pose', la: 12, ra: 12 },
  { id: 'side', cat: 'basic', ko: '측면', en: 'standing in side view (profile), facing right', la: 5, ra: 5, tx: 14 },
  { id: 'back', cat: 'basic', ko: '뒷모습', en: 'standing seen from behind (back view)', back: true, la: 10, ra: 10 },
];

// ───────── SVG 렌더러 ─────────
const SH_L = [41, 63], SH_R = [59, 63];
const rad = d => (d * Math.PI) / 180;

function armPoints(side, a, a2) {
  const s = side === 'l' ? SH_L : SH_R;
  const sg = side === 'l' ? -1 : 1;
  const dir = ang => [sg * Math.sin(rad(ang)), Math.cos(rad(ang))];
  if (a2 === undefined) {
    const d = dir(a);
    return [s, [s[0] + d[0] * 17, s[1] + d[1] * 17]];
  }
  const d1 = dir(a), e1 = [s[0] + d1[0] * 11, s[1] + d1[1] * 11];
  const d2 = dir(a2), e2 = [e1[0] + d2[0] * 10, e1[1] + d2[1] * 10];
  return [s, e1, e2];
}

function limb(pts, w = 7) {
  const d = 'M' + pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' L');
  return `<path d="${d}" stroke="#111" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` +
         `<path d="${d}" stroke="#fff" stroke-width="${w - 4}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
}

function legsSVG(type) {
  const L = {
    stand: [[[45, 80], [45, 90]], [[55, 80], [55, 90]]],
    wide: [[[44, 80], [39, 90]], [[56, 80], [61, 90]]],
    jump: [[[45, 80], [40, 87]], [[55, 80], [60, 87]]],
    sit: [[[45, 80], [35, 86]], [[55, 80], [65, 86]]],
    kneel: [[[45, 80], [43, 86]], [[55, 80], [57, 86]]],
    walk: [[[46, 80], [40, 90]], [[54, 80], [60, 89]]],
  }[type || 'stand'];
  if (!L) return '';
  return L.map(p => limb(p, 8)).join('');
}

function poseSVG(p, size) {
  const uid = 'c' + p.id + Math.random().toString(36).slice(2, 7);
  const tx = p.tx || 0, ty = p.ty || 0;
  const la = armPoints('l', p.la ?? 12, p.la2), ra = armPoints('r', p.ra ?? 12, p.ra2);
  const hands = { lh: la[la.length - 1], rh: ra[ra.length - 1] };
  const arms = limb(la) + limb(ra) +
    [hands.lh, hands.rh].map(h => `<circle cx="${h[0].toFixed(1)}" cy="${h[1].toFixed(1)}" r="3.6" fill="#fff" stroke="#111" stroke-width="2"/>`).join('');

  const shakeFx = p.fx === 'shake'
    ? `<g stroke="#111" stroke-width="1.6" stroke-linecap="round"><path d="M24 54 q-3 4 0 8 M20 52 q-4 6 0 12"/><path d="M76 54 q3 4 0 8 M80 52 q4 6 0 12"/></g>` : '';

  let guide;
  if (p.back) guide = `<path d="M50 16 L50 54" stroke="#bbb" stroke-width="1.6" fill="none"/>`;
  else guide = `<path d="M${50 + tx * 0.3} 15 Q${50 + tx * 1.7} 35 ${50 + tx * 0.3} 55" stroke="#aaa" stroke-width="2" fill="none"/>` +
               `<path d="M28 ${35 + ty * 0.3} Q50 ${35 + ty * 1.7} 72 ${35 + ty * 0.3}" stroke="#aaa" stroke-width="2" fill="none"/>`;

  const headphones = p.headphones
    ? `<path d="M29 34 Q50 4 71 34" stroke="#111" stroke-width="3" fill="none"/><rect x="25" y="29" width="7" height="13" rx="3" fill="#fff" stroke="#111" stroke-width="2.2"/><rect x="68" y="29" width="7" height="13" rx="3" fill="#fff" stroke="#111" stroke-width="2.2"/>` : '';

  const head = `<g transform="rotate(${p.tilt || 0} 50 56)">` +
    `<clipPath id="${uid}"><ellipse cx="50" cy="35" rx="21" ry="19.5"/></clipPath>` +
    `<ellipse cx="50" cy="35" rx="21" ry="19.5" fill="#fff" stroke="#111" stroke-width="2.6"/>` +
    `<g clip-path="url(#${uid})">${guide}</g>${headphones}</g>`;

  const body = p.squash
    ? `<path d="M30 80 Q28 70 40 64 L60 64 Q72 70 70 80 Q72 86 50 86 Q28 86 30 80 Z" fill="#fff" stroke="#111" stroke-width="2.6"/>`
    : `<path d="M40 57 Q37 82 43 82 L57 82 Q63 82 60 57 Z" fill="#fff" stroke="#111" stroke-width="2.6" stroke-linejoin="round"/>`;

  let figure;
  if (p.peek) {
    figure = `<rect x="58" y="6" width="34" height="90" fill="#fff" stroke="#111" stroke-width="2.6"/>` +
      `<g transform="translate(-6,8)">${head.replace('rotate(0 50 56)', 'rotate(-12 50 56)')}</g>` +
      `<circle cx="59" cy="54" r="3.8" fill="#fff" stroke="#111" stroke-width="2"/><circle cx="59" cy="64" r="3.8" fill="#fff" stroke="#111" stroke-width="2"/>`;
  } else {
    const back = p.front ? '' : arms;
    const fore = p.front ? arms : '';
    let inner = legsSVG(p.squash ? 'none' : p.legs) + back + body + head + fore;
    if (p.bow) inner = legsSVG('stand') + body + `<g transform="rotate(22 50 60) translate(0,4)">${head}</g>` + fore;
    figure = `<g transform="translate(${p.dx || 0},${p.dy || 0}) rotate(${p.rot || 0} 50 70)">${inner}</g>`;
  }

  let extras = '';
  if (p.jumpShadow || p.legs === 'jump') extras += `<ellipse cx="50" cy="96" rx="14" ry="2" fill="#111"/>`;
  if (p.ground) extras += `<line x1="12" y1="${p.ground}" x2="88" y2="${p.ground}" stroke="#111" stroke-width="2.4" stroke-linecap="round"/>`;
  if (p.board) extras += `<rect x="64" y="20" width="26" height="34" rx="2" fill="#fff" stroke="#111" stroke-width="2.4" transform="rotate(4 77 37)"/>`;
  if (p.stick) { const h = hands.rh; extras += `<line x1="${h[0]}" y1="${h[1]}" x2="${h[0] + 10}" y2="${h[1] - 18}" stroke="#111" stroke-width="2.2" stroke-linecap="round"/>`; }

  const props = (p.props || []).map(pr => {
    let x = pr.x, y = pr.y;
    if (pr.at) {
      const h = hands[pr.at];
      const [dx, dy] = [pr.dx || 0, pr.dy || 0];
      // 몸 전체 회전·이동 반영
      const r = rad(p.rot || 0), cx = 50, cy = 70;
      const hx = cx + (h[0] - cx) * Math.cos(r) - (h[1] - cy) * Math.sin(r);
      const hy = cy + (h[0] - cx) * Math.sin(r) + (h[1] - cy) * Math.cos(r) + (p.dy || 0);
      const hxx = hx + (p.dx || 0);
      x = hxx + dx; y = hy + dy;
    }
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${pr.s || 12}" text-anchor="middle" dominant-baseline="central">${pr.e}</text>`;
  }).join('');

  const sz = size ? `width="${size}" height="${size}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" ${sz}><rect width="100" height="100" fill="#fff"/>${extras.includes('<rect') ? '' : ''}${figure}${extras}${shakeFx}${props}</svg>`;
}

if (typeof module !== 'undefined') module.exports = { POSES, CATEGORIES, TOP10, poseSVG };
