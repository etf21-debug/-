/*!
 * ♻️ 쓰레기 안심 365 — 내 쓰레기, 버리기 전에 5초 사전점검 (by wangpro.kr)
 * 100% 브라우저 내 처리 — 사진·EXIF·판정 모두 서버로 전송·저장하지 않습니다.
 * 근거(전국 공통): 폐기물관리법 제8조·제15조·제68조, 시행령 제38조의4 별표 8
 */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ────────────────────────────── 다국어 (KO/EN/JA/ZH) ────────────────────────────── */
  var I18N = (window.TR119_I18N || { en: {}, ja: {}, zh: {} });
  var I18N_KO = {};
  var LANG = 'ko';
  function tr(key, fallback) {
    if (LANG === 'ko') return fallback != null ? fallback : (I18N_KO[key] != null ? I18N_KO[key] : key);
    var d = I18N[LANG] || {};
    if (d[key] != null) return d[key];
    return fallback != null ? fallback : (I18N_KO[key] != null ? I18N_KO[key] : key);
  }
  function applyLang(lang) {
    if (['ko', 'en', 'ja', 'zh'].indexOf(lang) === -1) lang = 'ko';
    LANG = lang;
    try { document.documentElement.lang = (lang === 'zh') ? 'zh-CN' : lang; } catch (e) {}
    $$('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      if (I18N_KO[k] == null) I18N_KO[k] = el.innerHTML;
      if (lang === 'ko') { el.innerHTML = I18N_KO[k]; return; }
      var v = (I18N[lang] || {})[k];
      el.innerHTML = (v != null) ? v : I18N_KO[k];
    });
    $$('[data-i18n-ph]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-ph');
      if (el.getAttribute('data-ko-ph') == null) el.setAttribute('data-ko-ph', el.getAttribute('placeholder') || '');
      var ko = el.getAttribute('data-ko-ph');
      var v = (lang !== 'ko' && (I18N[lang] || {})[k] != null) ? I18N[lang][k] : ko;
      el.setAttribute('placeholder', v);
    });
    var ln = $('#langNote');
    if (ln) { if (lang === 'ko') { ln.hidden = true; ln.textContent = ''; } else { ln.hidden = false; ln.textContent = tr('lang_note', ''); } }
    $$('#langSwitch button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false'); });
    try { localStorage.setItem('tr119_lang', lang); } catch (e) {}
    renderTags(); renderQuick(); renderTop12(); renderGuide(); renderDict($('#dictSearch') ? $('#dictSearch').value : ''); renderLocal(state.loc); updateChecklist(); updateTen(); renderBundle();
    if (state.last) runJudge(true);
  }
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  };

  /* ────────────────────────────── 데이터 ────────────────────────────── */
  var CATS = {
    general: { name: '일반 종량제', ico: '🗑️', howto: '종량제 봉투에 담아 지정된 배출일·장소에 배출합니다. 뼈·껍질·오염물은 음식물·재활용이 아닌 일반 종량제로 배출합니다.' },
    food: { name: '음식물 쓰레기', ico: '🍚', howto: '물기를 꽉 짜서 음식물 전용 용기·봉투(RFID 종량기)에 배출합니다. 뼈·껍질·씨는 골라내 일반 종량제로 배출합니다.' },
    recycle: { name: '재활용품', ico: '♻️', howto: '헹구고 라벨·테이프를 제거한 뒤 종류별(플라스틱·비닐·캔·유리·종이·스티로폼)로 분리배출합니다.' },
    bulky: { name: '대형폐기물', ico: '🛋️', howto: '지자체 대형폐기물 신고(홈페이지·방문·전화) → 스티커(수수료) 구입·부착 → 지정 장소·시간에 배출합니다.' },
    hazard: { name: '특수·위험 폐기물', ico: '🔋', howto: '폐건전지·폐형광등은 주민센터·아파트 수거함에, 폐의약품은 약국·보건소에, 폐식용유는 전용 수거함에 배출합니다.' },
    illegal: { name: '차량·사업장 불법투기·소각', ico: '🚛', howto: '생활폐기물 소각·매립·차량 투기는 금지 행위입니다. 종량제 봉투 또는 지자체 허가 처리업체를 이용해야 합니다.' }
  };

  /* 사진 기준 배출 안내 — 종류별 담을 곳·배출 시간·장소·혼입 금지 품목 */
  var BASIS = {
    general: { bin: '지역 규격 종량제 봉투', when: '거주지 지자체가 정한 배출일·시간 · 지정 배출장소', noMix: ['재활용품·음식물 쓰레기를 섞어 넣지 마세요.', '닭뼈·조개껍질·달걀껍질·양파껍질·커피박 등 뼈·껍질·씨는 음식물이 아닌 종량제 봉투로 배출합니다.'] },
    food: { bin: '음식물 전용 용기·봉투 (또는 아파트 RFID 종량기)', when: '거주지 지자체가 정한 음식물 배출일·시간·장소', noMix: ['닭뼈·오리뼈, 조개·게 껍질, 달걀껍질, 양파·마늘·옥수수껍질, 복숭아·살구 씨, 생선 가시, 커피박은 넣지 마세요(→ 일반 종량제).', '비닐봉지·이쑤시개·숟가락·고무줄은 넣지 마세요.'] },
    recycle: { bin: '재활용품 종류별 수거함 — 플라스틱 / 비닐 / 캔·고철 / 유리병 / 종이 / 스티로폼', when: '거주지 지자체가 정한 재활용품 수거일·시간·장소', noMix: ['음식물·기름때로 오염되어 씻어지지 않는 용기·비닐·피자박스는 일반 종량제 봉투로 배출하세요.', '깨진 유리·도자기·거울은 유리병 재활용이 아닌 일반 종량제입니다.'] },
    bulky: { bin: '대형폐기물 스티커(수수료)를 구입해 품목·번호를 적어 부착', when: '지자체에 배출 신고한 뒤 지정된 배출일·시간·장소', noMix: ['스티커 없이 무단 배출하지 마세요(불법투기 최대 100만 원 과태료).', '차량·손수레에 실어 버리지 마세요(차량 이용 투기 50만 원).'] },
    hazard: { bin: '품목별 전용 수거함 — 폐건전지·폐형광등: 주민센터·아파트·마트 / 폐의약품: 약국·보건소·주민센터 / 폐식용유: 전용 수거함', when: '수거함이 있는 주민센터·약국·보건소·아파트 운영 시간에 배출(위치·운영시간은 주민센터 확인)', noMix: ['종량제 봉투·변기·하수구에 버리지 마세요.', '형광등은 깨지지 않게 포장하고, 수은 체온계·폐배터리는 밀봉해서 넣습니다.'] },
    illegal: { bin: '종량제 봉투 또는 지자체가 허가한 처리업체', when: '거주지 지자체가 정한 배출일·시간·장소 (사업장은 처리업체 계약 일정)', noMix: ['소각·매립·차량(손수레) 투기·사업장 폐기물 무단 투기는 금지 행위입니다.'] }
  };

  /* 원터치 상황 태그 */
  var TAGS = [
    { id: 'no_bag', ico: '🗑️', label: '일반·종량제 미사용', sub: '봉투 없이 쌓인 생활쓰레기', cat: 'general', violation: true, fine: 200000, fineText: '20만 원', law: '폐기물관리법 제8조제1항·제68조제3항제1호 / 시행령 별표 8 가목 나) 비닐봉지·간이보관기구 20만 원, 다) 휴식·행락 20만 원', advice: '종량제 봉투에 담아 지정된 시간·장소에 배출해야 합니다. 비닐봉지·천보자기 등 간이보관기구에 담아 버리면 20만 원 과태료입니다. 주거생활 분리배출 위반은 1차 10만 원·2차 20만 원·3차 30만 원입니다.' },
    { id: 'bag_used', ico: '✅', label: '종량제 봉투 사용', sub: '봉투에 담아 정상 배출', cat: 'general', violation: false, fine: 0, advice: '종량제 봉투 사용은 올바른 배출입니다. 봉투 안에 재활용품·음식물이 섞이지 않았는지, 지정 배출일·장소를 지켰는지 확인하세요.' },
    { id: 'bulky', ico: '🛋️', label: '대형폐기물 (가구·가전)', sub: '소파·침대·냉장고·TV 등', cat: 'bulky', caution: true, fine: 0, advice: '지자체에 대형폐기물로 신고하고 스티커(수수료)를 구입·부착해 지정 장소·시간에 배출해야 합니다. 가전제품은 판매점·제조사 무상 방문수거를 신청할 수 있습니다.' },
    { id: 'recycle', ico: '♻️', label: '재활용품·비닐·플라스틱·스티로폼', sub: '깨끗한 플라스틱·캔·유리·비닐', cat: 'recycle', caution: true, fine: 0, advice: '헹구고 라벨·테이프를 제거해 종류별로 분리배출하세요. 음식물·기름때로 오염되어 씻어지지 않으면 일반 종량제 봉투로 배출합니다.' },
    { id: 'food_mix', ico: '🍚', label: '음식물·뼈·껍질 혼입', sub: '닭뼈·조개껍질·달걀껍질·양파껍질 주의', cat: 'food', caution: true, fine: 0, advice: '닭뼈·조개껍질·달걀껍질·양파껍질·옥수수껍질은 음식물 쓰레기가 아닌 일반 종량제입니다. 음식물은 물기를 꽉 짜서 음식물 전용 용기·봉투(RFID 종량기)에 배출하세요.' },
    { id: 'cigarette', ico: '🚬', label: '담배꽁초·휴지', sub: '길에 버린 꽁초·휴지', cat: 'general', violation: true, fine: 50000, fineText: '5만 원', law: '폐기물관리법 제8조제1항·제68조제3항제1호 / 시행령 별표 8 가목 가) 담배꽁초·휴지 등 휴대하고 있는 생활폐기물 5만 원', advice: '담배꽁초·휴지는 휴대용 재떨이에 담거나 종량제 봉투로 배출하세요. 길에 버리면 5만 원 과태료입니다.' },
    { id: 'truck', ico: '🚛', label: '차량·트럭 투기', sub: '트럭·화물차·손수레 이용', cat: 'illegal', violation: true, fine: 500000, fineText: '50만~100만 원', law: '폐기물관리법 제8조제1항·제68조제3항제1호 / 시행령 별표 8 가목 라) 차량·손수레 등 운반장비 50만 원, 마) 사업활동 100만 원', advice: '생활폐기물은 차량·손수레에 실어 버리지 말고 종량제 봉투에 담아 지정된 시간·장소에 배출하세요. 사업장 폐기물은 지자체 허가 처리업체를 이용합니다.' },
    { id: 'burn_bury', ico: '🔥', label: '불법 소각·매립', sub: '태우거나 땅에 묻는 행위', cat: 'illegal', violation: true, fine: 500000, fineText: '50만~100만 원', law: '폐기물관리법 제8조제2항·제68조제3항제1호 / 시행령 별표 8 가목 2) 매립 70~100만 원, 3) 소각 50~100만 원', advice: '생활폐기물은 소각·매립할 수 없습니다. 종량제 봉투·대형폐기물 절차로 배출하세요.' },
    { id: 'business', ico: '🏭', label: '사업장 폐기물', sub: '가게·식당·사무실 쓰레기', cat: 'illegal', violation: true, fine: 1000000, fineText: '100만 원', law: '폐기물관리법 제8조제1항·제68조제3항제1호 / 시행령 별표 8 가목 마) 사업활동 과정에서 발생되는 생활폐기물 100만 원', advice: '사업활동 과정의 생활폐기물은 종량제 봉투 또는 지자체 허가 처리업체를 통해 처리해야 합니다.' },
    { id: 'night_dump', ico: '🌙', label: '배출 시간·장소 위반', sub: '지정 시간·장소가 아닌 배출', cat: 'general', violation: true, fine: 100000, fineText: '10만 원(1차)', law: '폐기물관리법 제15조제1항·제68조제3항제3호 / 시행령 별표 8 사목 1) 주거생활 관련 분리·배출 위반 1차 10만·2차 20만·3차 30만 원', advice: '거주지 지자체가 정한 배출일·시간·장소를 지켜 배출하세요. 배출시간·장소 위반은 주거생활 1차 10만 원 과태료입니다.' }
  ];

  /* 품목 사전 — 종류별 분리배출 + 위반 키워드 */
  var ITEMS = [
    /* ── 일반 종량제 ── */
    { n: '닭·오리 뼈', k: ['닭뼈', '닭 뼈', '오리뼈', '치킨뼈', '닭다리뼈', '닭날개뼈'], cat: 'general', pop: true, disp: '물기를 꽉 짜서 종량제 봉투에 넣어 배출합니다.', warn: '닭뼈·오리뼈는 질기고 단단해 음식물 쓰레기가 아닌 일반 종량제입니다.' },
    { n: '조개·게 껍질', k: ['조개껍질', '조개 껍질', '조개껍데기', '게껍질', '꼬막껍질', '굴껍질', '홍합껍질'], cat: 'general', pop: true, disp: '물로 씻지 말고 종량제 봉투에 담아 배출합니다.', warn: '조개·게 껍질은 음식물 쓰레기가 아닌 일반 종량제입니다.' },
    { n: '달걀 껍질', k: ['달걀껍질', '계란껍질', '달걀 껍데기', '계란 껍데기', '계란껍질', '달걀껍질'], cat: 'general', pop: true, disp: '종량제 봉투에 담아 배출합니다.', warn: '달걀 껍질은 음식물 쓰레기가 아닌 일반 종량제입니다.' },
    { n: '양파·마늘·옥수수 껍질', k: ['양파껍질', '양파 껍질', '마늘껍질', '옥수수껍질', '옥수수 껍질', '옥수수대', '파뿌리', '대파뿌리'], cat: 'general', pop: true, disp: '종량제 봉투에 담아 배출합니다.', warn: '양파껍질·마늘껍질·옥수수 껍질·옥수수대는 음식물 쓰레기가 아닌 일반 종량제입니다.' },
    { n: '파인애플·딱딱한 과일 껍질', k: ['파인애플껍질', '파인애플 껍질', '파인애플'], cat: 'general', disp: '파인애플 껍질 등 딱딱한 과일 껍데기는 일반 종량제 봉투에 배출합니다.', warn: '수박·멜론 껍질은 잘게 잘라 음식물로, 파인애플 껍질·복숭아·살구 씨는 일반 종량제입니다.' },
    { n: '영수증·택배송장', k: ['영수증', '택배송장', '송장', '전표', '감열지', '택배전표'], cat: 'general', pop: true, disp: '종량제 봉투에 담아 배출합니다. 영수증(감열지)과 택배송장은 재활용 종이가 아닙니다.', warn: '택배 박스는 송장·테이프를 떼어 종이로 배출하고, 뗀 송장은 종량제 봉투로 배출하세요.' },
    { n: '고추장·된장 등 장류', k: ['고추장', '된장', '장류', '쌈장', '간장', '청국장'], cat: 'general', pop: true, disp: '고추장·된장·쌈장 등 장류는 일반 종량제 봉투에 배출합니다. 소량은 키친타월에 싸서 버리면 좋습니다.', warn: '염분이 많아 음식물 쓰레기로 배출하면 안 됩니다. 일부 지자체는 음식물로 분류하므로 주민센터에 확인하세요.' },
    { n: '복숭아·살구 씨', k: ['복숭아씨', '살구씨', '과일씨', '감씨', '자두씨', '핵과류'], cat: 'general', disp: '딱딱한 씨앗은 골라내 종량제 봉투에 배출합니다.', warn: '복숭아·살구·자두 씨 같은 핵과류 씨는 일반 종량제입니다.' },
    { n: '생선 가시·생선 뼈', k: ['생선가시', '생선 가시', '생선뼈', '생선 뼈', '멸치', '북어뼈'], cat: 'general', disp: '생선 가시·뼈는 골라내 종량제 봉투에 배출합니다.', warn: '생선 가시·뼈는 음식물 쓰레기가 아닌 일반 종량제인 경우가 대부분입니다(지자체 확인).' },
    { n: '커피박(커피 찌꺼기)', k: ['커피박', '커피찌꺼기', '커피 찌꺼기', '원두찌꺼기', '커피 grounds'], cat: 'general', pop: true, disp: '물기를 빼고 종량제 봉투에 담아 배출합니다.', warn: '커피 찌꺼기는 음식물 쓰레기가 아닌 일반 종량제입니다(일부 지자체 제외).' },
    { n: '찻잎·티백', k: ['찻잎', '티백', '녹차잎', '홍차잎'], cat: 'general', disp: '물기를 빼고 종량제 봉투에 배출합니다.', warn: '티백·찻잎은 일반 종량제입니다(지자체 확인).' },
    { n: '기저귀·생리대', k: ['기저귀', '생리대', '팬티라이너', '성인기저귀'], cat: 'general', disp: '기저귀는 배설물을 비우고 접어서 종량제 봉투에 배출합니다.' },
    { n: '휴지·물티슈·마스크', k: ['물티슈', '마스크', 'KF94', '화장지', '미용티슈', '냅킨'], cat: 'general', disp: '종량제 봉투에 담아 배출합니다.', warn: '젖은 물티슈·마스크는 재활용이 안 됩니다. 일반 종량제로 배출하세요.' },
    { n: '깨진 유리·도자기·거울', k: ['깨진유리', '깨진 유리', '유리조각', '도자기', '거울', '깨진그릇', '사기그릇'], cat: 'general', pop: true, disp: '신문지·종이에 싸서 "깨진 유리" 표시 후 종량제 봉투에 배출합니다.', warn: '깨진 유리·도자기·거울은 재활용(유리병)이 아닌 일반 종량제입니다.' },
    { n: '고무장갑·고무신발', k: ['고무장갑', '고무신발', '장화', '고무호스'], cat: 'general', disp: '종량제 봉투에 담아 배출합니다.' },
    { n: '칫솔·치약 튜브', k: ['칫솔', '치약', '치약튜브', '면도기'], cat: 'general', disp: '종량제 봉투에 담아 배출합니다.' },
    { n: '볼펜·장난감·인형', k: ['볼펜', '형광펜', '장난감', '인형', '문구류'], cat: 'general', disp: '종량제 봉투에 담아 배출합니다. 크기가 크면 대형폐기물로 신고하세요.' },
    { n: '호두·견과류 껍질', k: ['호두껍질', '견과류껍질', '땅콩껍질', '코코넛껍질', '밤껍질'], cat: 'general', disp: '종량제 봉투에 담아 배출합니다.', warn: '단단한 견과류 껍질은 음식물 쓰레기가 아닌 일반 종량제입니다.' },

    /* ── 음식물 쓰레기 ── */
    { n: '채소·과일 껍질', k: ['사과껍질', '바나나껍질', '감자껍질', '고구마껍질', '채소껍질', '과일껍질', '오이껍질', '수박껍질', '수박', '무껍질', '배껍질', '귤껍질'], cat: 'food', pop: true, disp: '물기를 제거해 음식물 전용 용기·봉투(RFID 종량기)에 배출합니다.', warn: '사과·바나나·감자 껍질은 음식물이지만, 양파껍질·옥수수껍질·마늘껍질은 일반 종량제입니다.' },
    { n: '밥·빵·떡·면', k: ['밥', '빵', '떡', '국수', '라면'], cat: 'food', disp: '국물·물기를 꽉 짜서 음식물 전용 용기·봉투에 배출합니다.' },
    { n: '채소·반찬·김치', k: ['채소', '반찬', '김치', '나물', '무침'], cat: 'food', disp: '국물을 따라내고 건더기만 음식물 전용 용기·봉투에 배출합니다.' },
    { n: '생선살·고기·햄', k: ['생선살', '고기', '닭고기', '돼지고기', '소고기', '햄', '소시지', '베이컨'], cat: 'food', disp: '뼈를 골라낸 살코기만 음식물 전용 용기·봉투에 배출합니다.', warn: '닭뼈·생선 가시·오리뼈는 골라내 일반 종량제로 배출하세요.' },
    { n: '과일·채소 내용물', k: ['참외', '사과', '바나나', '포도', '딸기', '토마토', '멜론'], cat: 'food', disp: '물기를 빼고 음식물 전용 용기·봉투에 배출합니다.' },
    { n: '두부·달걀 내용물', k: ['두부', '계란흰자', '계란노른자', '달걀내용물', '순두부'], cat: 'food', disp: '물기를 빼고 음식물 전용 용기·봉투에 배출합니다.', warn: '달걀 껍질은 일반 종량제입니다.' },
    { n: '음식물 국물', k: ['국물', '음식물', '음식물쓰레기'], cat: 'food', disp: '물기를 꽉 짜서 배출하고, 남은 국물은 하수구로 흘려보내지 말고 음식물 전용 용기에 배출합니다.' },

    /* ── 재활용품 ── */
    { n: '페트병·생수병', k: ['페트병', 'PET', '생수병', '음료수병', '플라스틱병'], cat: 'recycle', pop: true, disp: '내용물을 비우고 헹궈 라벨·마개를 제거한 뒤 압착해 플라스틱으로 배출합니다.', warn: '라벨·마개는 떼어 비닐류·플라스틱으로 따로 배출하세요.' },
    { n: '플라스틱 용기', k: ['플라스틱', '플라스틱용기', 'PP', 'HDPE', '샴푸통', '세제통', '요구르트병', '용기'], cat: 'recycle', disp: '내용물을 비우고 헹군 뒤 플라스틱으로 배출합니다.' },
    { n: '비닐·비닐봉지·포장재', k: ['비닐', '비닐봉지', '비닐봉투', '포장재', '라면봉지', '과자봉지', '위생팩'], cat: 'recycle', disp: '깨끗한 비닐류는 한데 모아 비닐류로 배출합니다.', warn: '음식물·기름으로 오염된 비닐은 씻어지지 않으면 일반 종량제로 배출합니다.' },
    { n: '캔·고철', k: ['캔', '철캔', '알미늄캔', '알루미늄캔', '음료캔', '통조림캔', '고철', '철사', '알루미늄'], cat: 'recycle', disp: '내용물을 비우고 헹군 뒤 압착해 캔·고철로 배출합니다.' },
    { n: '유리병·빈병', k: ['유리병', '빈병', '소주병', '맥주병', '유리'], cat: 'recycle', disp: '내용물을 비우고 링·뚜껑을 제거해 색깔별 유리병으로 배출합니다.', warn: '깨진 유리·거울·도자기는 재활용이 아닌 일반 종량제입니다.' },
    { n: '종이·신문·골판지 박스', k: ['종이', '신문', '박스', '골판지', '책', '노트', '종이상자'], cat: 'recycle', disp: '비닐 테이프·택배 송장을 제거하고 접어서 종이로 배출합니다.', warn: '기름·음식물로 오염된 종이와 피자박스는 일반 종량제입니다.' },
    { n: '피자박스·치킨박스', k: ['피자박스', '치킨박스', '종이박스'], cat: 'recycle', pop: true, disp: '기름때가 없는 깨끗한 부분만 찢어 종이로 배출하고, 오염된 부분은 일반 종량제로 배출합니다.', warn: '기름·치즈가 묻어 씻어지지 않는 피자박스는 일반 종량제입니다.' },
    { n: '배달용기·플라스틱 뚜껑', k: ['배달용기', '용기뚜껑', '플라스틱뚜껑', '반찬용기', '밀폐용기'], cat: 'recycle', pop: true, disp: '음식물을 버리고 헹궈서 플라스틱으로 배출합니다.', warn: '기름때·양념이 남아 씻어지지 않으면 일반 종량제로 배출합니다.' },
    { n: '스티로폼·아이스박스', k: ['스티로폼', '발포스티렌', '아이스박스', '폼박스'], cat: 'recycle', pop: true, disp: '라벨·테이프를 제거하고 부서지지 않게 스티로폼으로 배출합니다.', warn: '오염되었거나 색깔이 있는 스티로폼은 일반 종량제입니다.' },
    { n: '아이스팩 (젤·물)', k: ['아이스팩', '젤아이스팩', '물아이스팩', '젤팩'], cat: 'recycle', pop: true, disp: '물 아이스팩은 물을 비우고 비닐봉투를 비닐류로 배출합니다. 멀쩡한 젤 아이스팩은 행정복지센터 전용 수거함에 넣고, 터지거나 오염된 젤 아이스팩은 종량제 봉투에 버립니다.', warn: '젤 아이스팩은 재사용 가능하면 행정복지센터 수거함으로 — 비닐이 터졌으면 일반 종량제입니다.' },
    { n: '커피캡슐', k: ['커피캡슐', '캡슐커피', '캡슐'], cat: 'recycle', pop: true, disp: '캡슐을 열어 커피 찌꺼기는 종량제 봉투에 담고, 플라스틱 캡슐은 헹궈 플라스틱으로, 알루미늄 캡슐은 헹궈 캔·고철로 배출합니다.', warn: '커피박(찌꺼기)은 음식물 쓰레기가 아닌 일반 종량제입니다. 캡슐 분리가 어려우면 통째로 종량제 봉투에 배출하세요.' },
    { n: '종이팩·멸균팩', k: ['종이팩', '우유팩', '멸균팩', '주스팩', '두유팩'], cat: 'recycle', disp: '헹구고 가위로 잘라 펼쳐 말린 뒤 종이팩으로 배출합니다.' },
    { n: '알루미늄 호일·은박접시', k: ['알루미늄호일', '알루미늄 호일', '호일', '은박지', '은박접시'], cat: 'recycle', disp: '음식물을 털어내고 깨끗하면 금속류로 배출합니다.', warn: '기름·음식물이 묻은 호일은 일반 종량제로 배출합니다.' },
    { n: '헌 옷·섬유·신발', k: ['헌옷', '옷', '의류', '신발', '가방', '담요', '수건'], cat: 'recycle', disp: '깨끗한 옷·신발·가방은 동네 헌옷 수거함에 넣습니다.' },
    { n: '폐휴대폰·소형가전', k: ['휴대폰', '스마트폰', '소형가전', '이어폰', '충전기', '케이블'], cat: 'recycle', disp: '휴대폰·소형가전은 주민센터·마트·판매점의 전용 수거함에 넣습니다.' },

    /* ── 대형폐기물 ── */
    { n: '가구 (소파·침대·장롱)', k: ['가구', '소파', '침대', '매트리스', '책상', '의자', '장롱', '옷장', '서랍장', '식탁', '화장대'], cat: 'bulky', pop: true, disp: '지자체 대형폐기물 신고 후 스티커(수수료)를 구입·부착해 지정 장소·시간에 배출합니다.' },
    { n: '대형 가전 (냉장고·세탁기·TV)', k: ['냉장고', '세탁기', '건조기', '에어컨', 'TV', '텔레비전', '오디오', '전자레인지', '정수기'], cat: 'bulky', pop: true, disp: '지자체 대형폐기물 신고 또는 가전제품 판매점·제조사 무상 방문수거를 신청합니다.' },
    { n: '자전거·유모차·카트', k: ['자전거', '유모차', '카트', '손수레'], cat: 'bulky', disp: '지자체 대형폐기물 신고 후 스티커를 부착해 배출합니다.' },
    { n: '카펫·매트·피아노', k: ['카펫', '매트', '피아노', '창틀', '문틀', '샷시'], cat: 'bulky', disp: '지자체 대형폐기물 신고 후 스티커를 부착해 배출합니다.' },
    { n: '대형 장난감·화분', k: ['대형장난감', '화분', '트램폴린', '미끄럼틀'], cat: 'bulky', disp: '지자체 대형폐기물 신고 대상인지 확인한 뒤 스티커를 부착해 배출합니다.' },
    { n: '이불·베개', k: ['이불', '베개', '차렵이불', '솜이불', '쿠션', '바디필로우'], cat: 'bulky', pop: true, disp: '가벼운 천 이불은 의류 수거함에 넣을 수 있습니다. 차렵이불·솜이불·베개는 종량제 봉투에 담아 배출하고, 부피가 크면 대형폐기물로 신고 후 스티커를 부착해 배출합니다.', warn: '이불·베개는 의류 수거함에 무조건 넣지 말고 재질·부피에 따라 종량제 또는 대형폐기물로 배출하세요.' },
    { n: '우산·행거', k: ['우산', '행거', '장우산', '접이식우산', '스탠드행거', '행거대'], cat: 'bulky', pop: true, disp: '우산·행거(옷걸이대)는 지자체 대형폐기물 품목에 해당하면 신고 후 스티커를 부착해 배출합니다. 플라스틱 단일 옷걸이는 플라스틱으로, 철제는 고철로 분리배출할 수 있습니다.', warn: '우산은 지역에 따라 대형폐기물 수수료(약 500~1,000원) 대상입니다. 지자체 품목표를 확인하세요.' },

    /* ── 특수·위험 폐기물 ── */
    { n: '폐건전지·보조배터리', k: ['폐건전지', '건전지', '배터리', '보조배터리', 'AA', 'AAA', '수은전지'], cat: 'hazard', pop: true, disp: '폐건전지·보조배터리는 주민센터·아파트·마트의 전용 수거함에 넣습니다. 부풀거나 손상된 배터리는 밀봉해 주민센터·판매점에 문의하세요.', warn: '보조배터리·건전지를 종량제 봉투에 넣으면 안 됩니다. 리튬배터리는 화재 위험이 있어 절대 뚫거나 분해하지 마세요.' },
    { n: '폐형광등·전구', k: ['폐형광등', '형광등', 'LED등', '전구', '백열전구'], cat: 'hazard', pop: true, disp: '깨지지 않게 포장해 주민센터·아파트 폐형광등 수거함에 넣습니다.' },
    { n: '폐의약품', k: ['폐의약품', '의약품', '약', '알약', '물약', '연고', '안약'], cat: 'hazard', pop: true, disp: '약국·보건소·주민센터의 폐의약품 수거함에 넣습니다. 물약은 봉투에 적셔 밀봉하고, 알약은 포장을 제거해 배출합니다.' },
    { n: '폐식용유', k: ['폐식용유', '식용유', '튀김기름', '폐오일'], cat: 'hazard', disp: '식지 않은 폐식용유는 전용 수거함·주민센터에 배출합니다. 하수구에 버리면 안 됩니다.' },
    { n: '폐페인트·농약·화학제품', k: ['페인트', '농약', '살충제', '시너', '화학제품', '락스'], cat: 'hazard', disp: '주민센터·지자체 안내에 따라 지정된 방법으로 배출합니다. 빈 용기는 내용물을 완전히 비운 뒤 배출합니다.' },
    { n: '수은 체온계·수은전지', k: ['수은', '체온계', '수은전지'], cat: 'hazard', disp: '깨지지 않게 밀봉해 주민센터·보건소에 배출합니다.' },
    { n: '리튬배터리·전동킥보드', k: ['리튬배터리', '전동킥보드', '배터리팩'], cat: 'hazard', disp: '부풀거나 손상된 배터리는 위험하므로 주민센터·판매점·지자체 안내에 따라 배출합니다.' },
    { n: '의료폐기물·주사기', k: ['주사기', '주사바늘', '의료폐기물'], cat: 'hazard', disp: '가정에서 나온 주사기·바늘은 뚜껑을 닫아 단단한 용기에 담아 보건소·주민센터에 문의해 배출합니다.' },

    /* ── 불법투기·소각 키워드 ── */
    { n: '불법 소각', k: ['소각', '태우다', '불태우다', '소각행위'], cat: 'illegal', pop: false, disp: '생활폐기물은 소각할 수 없습니다. 종량제 봉투·대형폐기물 절차로 배출해야 합니다.', viol: { fine: 500000, fineText: '50만~100만 원', law: '폐기물관리법 제8조제2항·제68조제3항제1호 / 시행령 별표 8 가목 3) 생활폐기물 소각 50만 원(사업활동 100만 원)' } },
    { n: '불법 매립', k: ['매립', '묻다', '땅에묻', '땅에 묻'], cat: 'illegal', disp: '생활폐기물은 매립할 수 없습니다. 종량제 봉투·대형폐기물 절차로 배출해야 합니다.', viol: { fine: 700000, fineText: '70만~100만 원', law: '폐기물관리법 제8조제2항·제68조제3항제1호 / 시행령 별표 8 가목 2) 생활폐기물 매립 70만 원(사업활동 100만 원)' } },
    { n: '차량·손수레 투기', k: ['차량투기', '트럭', '화물차', '손수레', '차량', '운반장비'], cat: 'illegal', disp: '차량·손수레에 실어 버리면 과태료가 부과됩니다. 허가된 처리업체를 이용하세요.', viol: { fine: 500000, fineText: '50만~100만 원', law: '폐기물관리법 제8조제1항·제68조제3항제1호 / 시행령 별표 8 가목 라) 차량·손수레 50만 원, 마) 사업활동 100만 원' } },
    { n: '사업장 폐기물', k: ['사업장', '사업활동', '영업장', '공장폐기물', '사업장쓰레기'], cat: 'illegal', disp: '사업활동 과정의 생활폐기물은 지정된 방법으로 처리해야 합니다.', viol: { fine: 1000000, fineText: '100만 원', law: '폐기물관리법 제8조제1항·제68조제3항제1호 / 시행령 별표 8 가목 마) 사업활동 과정에서 발생되는 생활폐기물 100만 원' } },
    { n: '담배꽁초·버린 휴지', k: ['담배꽁초', '꽁초', '버린휴지', '버린 휴지', '길거리휴지', '길거리 휴지', '휴지'], cat: 'general', pop: true, disp: '담배꽁초·휴지는 휴대용 재떨이·종량제 봉투에 담아 배출합니다.', warn: '길에 버린 담배꽁초·휴지는 5만 원 과태료 대상입니다.', viol: { fine: 50000, fineText: '5만 원', law: '폐기물관리법 제8조제1항·제68조제3항제1호 / 시행령 별표 8 가목 가) 담배꽁초·휴지 등 휴대하고 있는 생활폐기물 5만 원' } },

    /* ── 1인 가구·자취 묶음 판정용: 배달용기·택배 포장재 ── */
    { n: '기름·양념 묻은 배달용기', k: ['기름묻은용기', '기름 묻은 용기', '양념용기', '양념 묻은 용기', '치킨용기', '기름기 있는 용기'], cat: 'general', pop: true, disp: '음식물·기름을 털어내고 닦아서 종량제 봉투에 배출합니다. 물로 헹궈 깨끗해지면 플라스틱·비닐 재활용으로 배출하세요.', warn: '기름·양념이 남아 씻어지지 않는 배달용기·비닐은 재활용할 수 없어 일반 종량제입니다.' },
    { n: '일회용 젓가락·수저·빨대', k: ['젓가락', '일회용수저', '일회용 수저', '빨대', '이쑤시개', '일회용 숟가락'], cat: 'general', disp: '종량제 봉투에 담아 배출합니다. 나무·플라스틱 젓가락·빨대는 재활용되지 않습니다.' },
    { n: '테이프·택배테이프', k: ['테이프', '택배테이프', '박스테이프', '택배 테이프'], cat: 'general', pop: true, disp: '박스에서 떼어낸 테이프는 종량제 봉투에 담아 배출합니다.', warn: '테이프는 종이·비닐 재활용이 되지 않습니다. 택배박스에서 반드시 떼어내세요.' },
    { n: '보냉백·보온포장재', k: ['보냉백', '보냉포장', '보온팩', '보냉가방', '은박보냉'], cat: 'general', disp: '음식물을 비우고 종량제 봉투에 담아 배출합니다. 다회용으로 재사용할 수 있으면 재사용하세요.', warn: '보냉백·보온팩은 재활용이 어려워 일반 종량제가 원칙입니다(지자체 확인).' },
    { n: '완충재·에어캡(뽁뽁이)', k: ['완충재', '에어캡', '뽁뽁이', '에어쿠션'], cat: 'recycle', pop: true, disp: '깨끗한 에어캡·비닐 완충재는 비닐류로 배출하고, 종이 완충재·스티로폼 완충재는 각각 종이·스티로폼으로 분리배출합니다.', warn: '종이 완충재는 종이류, 스티로폼 완충재는 스티로폼으로 — 섞지 마세요.' }
  ];

  /* 1인 가구·자취생 원터치 묶음 판정 */
  var BUNDLES = {
    delivery: { tags: ['recycle'], kw: '배달용기, 기름 묻은 용기, 비닐봉지, 스티로폼, 페트병, 영수증, 음식물, 일회용 젓가락' },
    parcel: { tags: ['recycle'], kw: '택배박스, 택배송장, 테이프, 완충재, 아이스팩, 보냉백, 스티로폼' }
  };

  var GUIDE = [
    { id: 'general', ico: '🗑️', name: '① 일반 종량제', sum: '종량제 봉투에 담아 배출하는 생활쓰레기', rows: [
      ['들어가는 것', '기저귀·생리대, 휴지·물티슈·마스크, 고무장갑, 칫솔·치약, 깨진 유리(신문지에 싸서), 오염된 비닐·배달용기, 커피박·찻잎, 닭뼈·생선 가시·조개껍질·달걀껍질·양파껍질·옥수수껍질'],
      ['올바른 배출법', '지역에서 판매하는 규격 종량제 봉투에 담아 지정된 배출일·시간·장소에 배출합니다. 봉투를 묶을 수 있는 크기로 담고, 뾰족한 것은 싸서 배출합니다.'],
      ['주의', '뼈·껍질·씨는 음식물이 아닙니다 — 닭뼈·조개껍질·달걀껍질·양파껍질·옥수수껍질은 일반 종량제! 깨진 유리는 유리병 재활용이 아닙니다.', 'danger'],
      ['과태료', '종량제 봉투 미사용·간이보관기구 배출 20만 원, 담배꽁초·휴지 5만 원, 배출시간·장소 위반 10만 원(1차)']
    ]},
    { id: 'food', ico: '🍚', name: '② 음식물 쓰레기', sum: '물기를 꽉 짜서 음식물 전용 용기·봉투(RFID 종량기)로', rows: [
      ['들어가는 것', '밥·빵·떡·면, 채소·반찬·김치, 생선살·뼈 없는 고기, 사과·바나나·감자 껍질, 수박·참외 내용물, 두부·달걀 내용물(껍질 제외)'],
      ['헷갈리는 품목 — 일반 종량제!', '닭뼈·오리뼈, 조개껍질·게껍질, 달걀껍질, 양파껍질·마늘껍질, 옥수수껍질·옥수수대, 복숭아·살구 씨, 생선 가시, 커피박, 채소 뿌리', 'warn'],
      ['올바른 배출법', '물기를 꽉 짜서 음식물 전용 용기(또는 지자체 음식물 봉투·RFID 종량기)에 배출합니다. 비닐봉지·이쑤시개·숟가락·고무줄은 넣지 않습니다.'],
      ['기준', '지자체 조례에 따라 품목이 다를 수 있습니다. 애매한 품목은 거주지 주민센터나 시·군·구 홈페이지에서 확인하세요.']
    ]},
    { id: 'recycle', ico: '♻️', name: '③ 재활용품', sum: '깨끗하게 헹궈 종류별로 분리배출', rows: [
      ['들어가는 것', '페트병·플라스틱 용기, 깨끗한 비닐·비닐봉지, 캔·고철, 유리병(빈병), 종이·신문·골판지 박스, 깨끗한 스티로폼, 종이팩·멸균팩, 알루미늄 호일(깨끗한 것), 헌 옷·신발, 소형가전·폐휴대폰'],
      ['올바른 배출법', '내용물을 비우고 헹군 뒤 라벨·테이프·마개를 제거해 종류별로 따로 배출합니다. 페트병·캔은 압착하고 박스는 접어서 내놓습니다.'],
      ['주의', '오염된 비닐·배달용기·피자박스는 씻어지지 않으면 일반 종량제! 깨진 유리·도자기·거울도 일반 종량제입니다.', 'warn'],
      ['과태료', '재활용품을 종량제 봉투에 섞거나 분리배출을 지키지 않으면 주거생활 1차 10만 원(2차 20만·3차 30만 원), 사업장 20만 원']
    ]},
    { id: 'bulky', ico: '🛋️', name: '④ 대형폐기물', sum: '스티커(수수료) 구입·부착 후 지정 장소에 배출', rows: [
      ['대상', '가구(소파·침대·매트리스·책상·장롱), 대형 가전(냉장고·세탁기·TV·에어컨), 자전거·유모차, 카펫·매트, 피아노, 문·창틀, 대형 장난감·화분'],
      ['올바른 배출법', '시·군·구 홈페이지 또는 방문·전화로 대형폐기물 배출 신고 → 수수료를 내고 스티커를 받아 품목·번호를 적어 부착 → 지정된 장소·시간에 배출합니다.'],
      ['팁', '가전제품은 판매점·제조사 무상 방문수거를 신청할 수 있습니다. 냉매·유리 등 위험요소가 있으면 지자체에 미리 알려 주세요.', 'ok'],
      ['과태료', '스티커 없이 무단 배출하면 불법투기로 최대 100만 원(차량 이용 50만·사업활동 100만 원) 과태료']
    ]},
    { id: 'hazard', ico: '🔋', name: '⑤ 특수·위험 폐기물', sum: '전용 수거함·약국·보건소·주민센터로', rows: [
      ['품목별', '폐건전지·폐형광등 → 주민센터·아파트·마트 수거함 / 폐의약품 → 약국·보건소·주민센터 / 폐식용유 → 전용 수거함 / 폐페인트·농약·화학제품 → 지자체 안내 / 수은 체온계·폐배터리 → 밀봉 후 주민센터·보건소 / 주사기 등 의료폐기물 → 보건소·주민센터 문의'],
      ['올바른 배출법', '종량제 봉투에 넣지 말고 전용 수거함에 배출합니다. 형광등은 깨지지 않게, 수은·폐배터리는 밀봉해서 가져갑니다.'],
      ['주의', '폐의약품은 변기에 버리거나 종량제 봉투에 넣으면 안 됩니다. 물약은 봉투에 적셔 밀봉하고 알약은 포장을 제거합니다.', 'warn'],
      ['팁', '수거함 위치는 주민센터나 거주지 지자체 홈페이지에서 확인하세요.', 'ok']
    ]},
    { id: 'illegal', ico: '🚛', name: '⑥ 차량·사업장 불법투기·소각', sum: '과태료 최대 100만 원 — 올바른 배출로 예방하는 영역', rows: [
      ['해당 행위', '차량·트럭·손수레 등 운반장비를 이용한 생활폐기물 투기, 사업활동 과정의 생활폐기물 투기, 생활폐기물 소각·매립'],
      ['과태료', '차량·손수레 50만 원 / 사업활동 폐기물 투기·소각 100만 원 / 일반 생활폐기물 소각 50만 원 / 매립 70만 원(사업활동 100만 원) — 모두 1차 위반 기준', 'danger'],
      ['올바른 배출법', '생활폐기물은 종량제 봉투에 담아 지정된 시간·장소에 배출하고, 차량·화물차·손수레에 실어 버리거나 사업활동 폐기물을 버리지 않습니다. 소각·매립은 금지입니다.'],
      ['주의', '생활폐기물을 태우거나 땅에 묻으면 과태료 대상입니다. 사업장 폐기물은 지자체가 허가한 처리업체를 이용하세요.', 'danger']
    ]}
  ];

  var QUICK = ['닭뼈', '조개껍질', '달걀껍질', '양파껍질', '피자박스', '배달용기', '스티로폼', '폐건전지', '형광등', '폐의약품', '매트리스', '냉장고'];

  /* 가장 헷갈리는 쓰레기 TOP 12 — 원터치 바로판정 (누르면 품목 키워드에 입력→즉시 판정) */
  var TOP12 = [
    { id: 'icepack', ico: '🧊', label: '아이스팩 (젤/물)', kw: '아이스팩' },
    { id: 'receipt', ico: '🧾', label: '영수증·택배송장', kw: '영수증, 택배송장' },
    { id: 'glass', ico: '🍽️', label: '깨진 유리·사기그릇', kw: '깨진 유리, 사기그릇' },
    { id: 'medicine', ico: '💊', label: '폐의약품', kw: '폐의약품' },
    { id: 'oil', ico: '🛢️', label: '폐식용유', kw: '폐식용유' },
    { id: 'blanket', ico: '🛏️', label: '이불·베개', kw: '이불, 베개' },
    { id: 'paste', ico: '🌶️', label: '고추장·장류', kw: '고추장, 된장' },
    { id: 'fruitpeel', ico: '🍉', label: '과일 껍질·딱딱한 씨앗', kw: '수박껍질, 파인애플껍질, 양파껍질, 복숭아씨' },
    { id: 'toothbrush', ico: '🪥', label: '칫솔·면도기', kw: '칫솔, 면도기' },
    { id: 'battery', ico: '🔋', label: '보조배터리·건전지', kw: '보조배터리, 건전지' },
    { id: 'capsule', ico: '☕', label: '커피캡슐', kw: '커피캡슐' },
    { id: 'umbrella', ico: '☂️', label: '우산·행거', kw: '우산, 행거' }
  ];

  /* 내 지역(주거 유형별) 배출 안내 */
  var LOCAL = {
    apartment: {
      ico: '🏢', name: '아파트',
      rows: [
        ['배출 장소', '단지 안 지정 배출장소(종량제 봉투 보관함·재활용 수거함·음식물 수거함)에만 배출합니다. 관리사무소 안내를 따르세요.'],
        ['배출 요일·시간', '단지에서 정한 요일·시간(보통 저녁~밤)에 배출합니다. 시간 외 배출은 단속 대상이며 배출시간·장소 위반은 1차 10만 원입니다.'],
        ['재활용·음식물', '재활용은 단지 수거 요일에 맞춰 분리배출하고, 음식물은 RFID 종량기 또는 전용 수거함을 이용해 물기를 꽉 짜서 배출합니다.'],
        ['대형폐기물·폐가전', '대형폐기물은 지자체 신고 후 스티커를 부착해 단지 지정 장소에 배출하고, 폐가전은 1599-0903 무료 방문수거를 신청합니다.']
      ]
    },
    house: {
      ico: '🏘️', name: '단독·빌라',
      rows: [
        ['배출 장소', '내 집·가게 앞 지자체 지정 배출장소에 배출합니다. 남의 집 앞·도로변·공터에 버리면 불법투기(20만~100만 원)입니다.'],
        ['배출 요일·시간', '지자체 조례가 정한 배출일·시간(대부분 일몰 후~자정 전후 야간)을 지켜 배출합니다. 시간 외 배출은 1차 10만 원입니다.'],
        ['재활용·음식물', '재활용은 지정 수거일에 맞춰 배출하고, 음식물은 전용 용기·봉투(또는 RFID 종량기)로 물기를 꽉 짜서 배출합니다.'],
        ['대형폐기물·폐가전', '대형폐기물은 신고·스티커 부착 후 지정 장소·시간에 배출하고, 폐가전은 1599-0903 무료 방문수거를 신청합니다.']
      ]
    }
  };

  var state = { photo: null, exif: { found: false }, tags: [], items: [], last: null, colorHints: [], top: null, loc: 'apartment', bundle: null };

  /* ────────────────────────────── 유틸 ────────────────────────────── */
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('on'); }, 2600);
  }

  function sizeText(bytes) {
    bytes = bytes || 0;
    return bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(bytes / 1024)) + 'KB';
  }

  function uniqPush(arr, v) {
    v = String(v == null ? '' : v).trim();
    if (v && arr.indexOf(v) === -1) arr.push(v);
  }

  /* 종류별 「이 사진의 올바른 배출 기준」 줄 — 담을 곳 / 버리는 방법 / 시간·장소 / 혼입 금지 */
  function getBasis(c) {
    var base = BASIS[c] || BASIS.general;
    if (LANG === 'ko') return base;
    var p = 'wb_' + c + '_';
    return {
      bin: tr(p + 'bin', base.bin),
      when: tr(p + 'when', base.when),
      noMix: [tr(p + 'n1', ''), tr(p + 'n2', '')].filter(function (x) { return !!x; })
    };
  }
  function basisLines(l) {
    if (!l || !l.cats || !l.cats.length) return [];
    var bins = [], hows = [], whos = [], nos = [];
    l.cats.forEach(function (c) {
      var b = getBasis(c);
      uniqPush(bins, b.bin);
      uniqPush(whos, b.when);
      (b.noMix || []).forEach(function (x) { uniqPush(nos, x); });
    });
    (l.advice || []).slice(0, 4).forEach(function (a) { uniqPush(hows, a); });
    if (!hows.length) l.cats.forEach(function (c) { uniqPush(hows, tr('cathow_' + c, (BASIS[c] || BASIS.general).how)); });
    return [
      { key: tr('r_basis1', '담을 곳 (봉투·수거함)'), lines: bins },
      { key: tr('r_basis2', '버리는 방법'), lines: hows },
      { key: tr('r_basis3', '배출 시간·장소'), lines: whos },
      { key: tr('r_basis4', '혼입 금지'), lines: nos }
    ];
  }

  function won(n) {
    if (!n) return '0원';
    var man = n / 10000;
    var s = (Math.round(man * 10) / 10).toLocaleString('ko-KR');
    return s + '만 원';
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function fmtDateTime(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function toLocalInputValue(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function fmtInputDateTime(v) {
    if (!v) return '';
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v);
    if (!m) return v;
    return m[1] + '. ' + m[2] + '. ' + m[3] + '. ' + m[4] + ':' + m[5];
  }

  function copyText(text, msg) {
    var done = function (ok) {
      toast(ok ? msg : '복사에 실패했습니다 — 화면의 내용을 길게 눌러 직접 복사해 주세요');
    };
    try {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { legacyCopy(text, done); });
        return;
      }
    } catch (e) {}
    legacyCopy(text, done);
  }

  function legacyCopy(text, done) {
    var ok = false;
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      ok = document.execCommand('copy');
      ta.remove();
    } catch (e) { ok = false; }
    done(ok);
  }

  /* ────────────────────────────── EXIF 파서 ────────────────────────────── */
  function parseExifDate(str) {
    if (!str) return null;
    var m = /^(\d{4})[:\-](\d{2})[:\-](\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(String(str).trim());
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
    return isNaN(d.getTime()) ? null : d;
  }

  function parseExif(arrayBuffer) {
    var out = { found: false, date: null, dateOriginal: null, dateDigitized: null, gps: null };
    try {
      var dv = new DataView(arrayBuffer);
      if (dv.byteLength < 4 || dv.getUint16(0, false) !== 0xFFD8) return out;
      var off = 2, len = dv.byteLength;
      while (off + 4 <= len) {
        if (dv.getUint8(off) !== 0xFF) { off++; continue; }
        var marker = dv.getUint8(off + 1);
        if (marker === 0xFF) { off++; continue; }
        if (marker === 0xD8 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) { off += 2; continue; }
        if (marker === 0xDA || marker === 0xD9) break;
        var segLen = dv.getUint16(off + 2, false);
        if (segLen < 2) break;
        if (marker === 0xE1) {
          var s = off + 4;
          if (segLen >= 8 && dv.getUint32(s, false) === 0x45786966 && dv.getUint16(s + 4, false) === 0) {
            var t = parseTiff(dv, s + 6, len);
            if (t) return t;
          }
        }
        off += 2 + segLen;
      }
    } catch (e) {}
    return out;
  }

  function parseTiff(dv, t0, limit) {
    var le = dv.getUint16(t0, false) === 0x4949;
    var u16 = function (o) { return dv.getUint16(o, le); };
    var u32 = function (o) { return dv.getUint32(o, le); };
    if (u16(t0 + 2) !== 42) return null;
    var out = { found: true, date: null, dateOriginal: null, dateDigitized: null, gps: null };
    var inRange = function (o, n) { return o >= t0 && o + n <= limit; };
    function readAscii(o, count) {
      var s = '';
      for (var i = 0; i < count && o + i < limit; i++) {
        var c = dv.getUint8(o + i);
        if (c === 0) break;
        s += String.fromCharCode(c);
      }
      return s;
    }
    function asciiVal(type, count, valOff) {
      if (type !== 2) return null;
      var p = count > 4 ? t0 + u32(valOff) : valOff;
      if (!inRange(p, count)) return null;
      return readAscii(p, count);
    }
    function readIfd(ifdOff, cb) {
      if (!inRange(ifdOff, 2)) return;
      var n = u16(ifdOff);
      if (n > 512) return;
      for (var i = 0; i < n; i++) {
        var e = ifdOff + 2 + i * 12;
        if (!inRange(e, 12)) break;
        cb(u16(e), u16(e + 2), u32(e + 4), e + 8);
      }
    }
    var exifIfd = 0, gpsIfd = 0;
    readIfd(t0 + u32(t0 + 4), function (tag, type, count, valOff) {
      if (tag === 0x0132) out.date = asciiVal(type, count, valOff);
      else if (tag === 0x8769) exifIfd = t0 + u32(valOff);
      else if (tag === 0x8825) gpsIfd = t0 + u32(valOff);
    });
    if (exifIfd) {
      readIfd(exifIfd, function (tag, type, count, valOff) {
        if (tag === 0x9003) out.dateOriginal = asciiVal(type, count, valOff);
        else if (tag === 0x9004) out.dateDigitized = asciiVal(type, count, valOff);
      });
    }
    if (gpsIfd) {
      var latRef = 'N', lonRef = 'E', lat = null, lon = null;
      function rats(type, count, valOff) {
        if (type !== 5 || count < 3) return null;
        var p = t0 + u32(valOff);
        if (!inRange(p, 24)) return null;
        var a = [];
        for (var i = 0; i < 3; i++) {
          var num = u32(p + i * 8), den = u32(p + i * 8 + 4);
          a.push(den ? num / den : 0);
        }
        return a;
      }
      readIfd(gpsIfd, function (tag, type, count, valOff) {
        if (tag === 1) latRef = asciiVal(type, count, valOff) || 'N';
        else if (tag === 2) lat = rats(type, count, valOff);
        else if (tag === 3) lonRef = asciiVal(type, count, valOff) || 'E';
        else if (tag === 4) lon = rats(type, count, valOff);
      });
      if (lat && lon && (lat[0] || lat[1] || lat[2]) && (lon[0] || lon[1] || lon[2])) {
        var la = lat[0] + lat[1] / 60 + lat[2] / 3600;
        var lo = lon[0] + lon[1] / 60 + lon[2] / 3600;
        if (String(latRef).toUpperCase().charAt(0) === 'S') la = -la;
        if (String(lonRef).toUpperCase().charAt(0) === 'W') lo = -lo;
        out.gps = { lat: la, lon: lo };
      }
    }
    return out;
  }

  /* 예시 사진용 최소 EXIF(DateTimeOriginal + GPS) 빌더 — 실제 촬영 사진 파싱과 같은 경로로 읽힘 */
  function buildExifApp1(date, lat, lon) {
    var tiffLen = 242;
    var buf = new ArrayBuffer(tiffLen);
    var dv = new DataView(buf);
    var u8 = new Uint8Array(buf);
    u8[0] = 0x49; u8[1] = 0x49; // II (little-endian)
    dv.setUint16(2, 42, true);
    dv.setUint32(4, 8, true);     // IFD0 @ 8
    function putIFDEntry(off, tag, type, count, val) {
      dv.setUint16(off, tag, true);
      dv.setUint16(off + 2, type, true);
      dv.setUint32(off + 4, count, true);
      dv.setUint32(off + 8, val, true);
    }
    // IFD0 @8 (count 3) → 10,22,34 ; next @46
    dv.setUint16(8, 3, true);
    putIFDEntry(10, 0x0132, 2, 20, 134);   // DateTime
    putIFDEntry(22, 0x8769, 4, 1, 50);     // ExifIFD
    putIFDEntry(34, 0x8825, 4, 1, 80);     // GPS IFD
    dv.setUint32(46, 0, true);
    // ExifIFD @50 (count 2) → 52,64 ; next @76
    dv.setUint16(50, 2, true);
    putIFDEntry(52, 0x9003, 2, 20, 154);   // DateTimeOriginal
    putIFDEntry(64, 0x9004, 2, 20, 174);   // DateTimeDigitized
    dv.setUint32(76, 0, true);
    // GPS IFD @80 (count 4) → 82,94,106,118 ; next @130
    dv.setUint16(80, 4, true);
    putIFDEntry(82, 1, 2, 2, 0x4E);        // 'N\0'
    putIFDEntry(94, 2, 5, 3, 194);
    putIFDEntry(106, 3, 2, 2, 0x45);       // 'E\0'
    putIFDEntry(118, 4, 5, 3, 218);
    dv.setUint32(130, 0, true);
    function putStr(off, s) {
      for (var i = 0; i < s.length; i++) u8[off + i] = s.charCodeAt(i) & 0xFF;
      u8[off + s.length] = 0;
    }
    var ds = date.getFullYear() + ':' + pad2(date.getMonth() + 1) + ':' + pad2(date.getDate()) + ' ' + pad2(date.getHours()) + ':' + pad2(date.getMinutes()) + ':' + pad2(date.getSeconds());
    putStr(134, ds); putStr(154, ds); putStr(174, ds);
    function putRat(off, v) {
      var deg = Math.floor(v);
      var mf = (v - deg) * 60;
      var min = Math.floor(mf);
      var sec = Math.round((mf - min) * 60 * 1000);
      dv.setUint32(off, deg, true); dv.setUint32(off + 4, 1, true);
      dv.setUint32(off + 8, min, true); dv.setUint32(off + 12, 1, true);
      dv.setUint32(off + 16, sec, true); dv.setUint32(off + 20, 1000, true);
    }
    putRat(194, Math.abs(lat));
    putRat(218, Math.abs(lon));
    var app1Len = 2 + 6 + tiffLen;
    var out = new Uint8Array(2 + app1Len);
    out[0] = 0xFF; out[1] = 0xE1;
    out[2] = (app1Len >> 8) & 0xFF; out[3] = app1Len & 0xFF;
    out[4] = 0x45; out[5] = 0x78; out[6] = 0x69; out[7] = 0x66; out[8] = 0x00; out[9] = 0x00;
    out.set(u8, 10);
    return out;
  }

  /* ────────────────────────────── 상태 계산 ────────────────────────────── */
  function exifStatus() {
    var s = { found: false, date: null, days: null, gps: null };
    if (state.exif && state.exif.found) {
      s.found = true;
      var raw = state.exif.dateOriginal || state.exif.dateDigitized || state.exif.date;
      var d = parseExifDate(raw);
      if (d) {
        s.date = d;
        s.days = (Date.now() - d.getTime()) / 86400000;
      }
      s.gps = state.exif.gps || null;
    }
    return s;
  }

  function matchItems(raw) {
    var q = String(raw || '').trim().toLowerCase();
    if (!q) return [];
    var res = [];
    ITEMS.forEach(function (it) {
      /* 「깨진 유리·도자기·거울」을 검색할 때 유리병 재활용이 함께 잡히지 않도록 구분 */
      if (String(it.n).indexOf('유리병') === 0 && /깨진\s*유리|깨진유리|유리\s*조각|사기그릇|도자기|거울/.test(q)) return;
      if (q.indexOf(String(it.n).toLowerCase()) !== -1) { res.push(it); return; }
      for (var i = 0; i < it.k.length; i++) {
        if (q.indexOf(String(it.k[i]).toLowerCase()) !== -1) { res.push(it); break; }
      }
    });
    return res;
  }

  /* ────────────────────────────── 사진 처리 ────────────────────────────── */
  function analyzeColors(img) {
    var hints = [];
    try {
      var S = 96;
      var scale = Math.min(S / img.naturalWidth, S / img.naturalHeight, 1);
      var w = Math.max(1, Math.round(img.naturalWidth * scale));
      var h = Math.max(1, Math.round(img.naturalHeight * scale));
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      var data = ctx.getImageData(0, 0, w, h).data;
      var n = w * h, white = 0, green = 0, brown = 0, blue = 0, dark = 0, sharp = 0;
      for (var i = 0; i < data.length; i += 4) {
        var r = data[i], g = data[i + 1], b = data[i + 2];
        var mx = Math.max(r, g, b), mn = Math.min(r, g, b), lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (mx > 195 && (mx - mn) < 40) white++;
        else if (g > r + 12 && g > b + 8) green++;
        else if (b > r + 18 && b >= g - 6) blue++;
        else if (r > g + 8 && g > b + 4 && lum > 55 && lum < 190) brown++;
        if (lum < 62) dark++;
        if (mx > 1 && (mx - mn) / mx > 0.45) sharp++;
      }
      var pct = function (v) { return Math.round(v / n * 100); };
      if (white / n >= 0.24) hints.push('밝은 흰색 계열 ' + pct(white) + '% → 스티로폼·종이·비닐·플라스틱 용기 가능');
      if (green / n >= 0.20) hints.push('초록 계열 ' + pct(green) + '% → 비닐봉지·플라스틱·배경(잔디·나뭇잎) 가능');
      if (brown / n >= 0.20) hints.push('갈색 계열 ' + pct(brown) + '% → 종이·박스·흙·낙엽 가능');
      if (blue / n >= 0.18) hints.push('파란 계열 ' + pct(blue) + '% → 페트병·캔·비닐 가능');
      if (dark / n >= 0.34) hints.push('어두운 영역 ' + pct(dark) + '% → 검은 비닐봉투·그늘·차량 가능');
      if (sharp / n >= 0.24) hints.push('색이 선명한 영역 ' + pct(sharp) + '% → 플라스틱·포장재·캔 가능');
    } catch (e) {}
    return hints;
  }

  function clearPhoto() {
    if (state.photo && state.photo.url) { try { URL.revokeObjectURL(state.photo.url); } catch (e) {} }
    state.photo = null; state.exif = { found: false }; state.colorHints = [];
    var box = $('#photoBox'); if (box) box.hidden = true;
    var thumb = $('#photoThumb'); if (thumb) thumb.removeAttribute('src');
    var pi = $('#photoInput'); if (pi) pi.value = '';
    var gi = $('#galleryInput'); if (gi) gi.value = '';
    if (state.tags.length || (($('#keywordInput') || {}).value || '').trim()) runJudge(true);
  }

  function loadPhoto(file) {
    return new Promise(function (resolve) {
      if (!file) { resolve(false); return; }
      if (file.type && file.type.indexOf('image/') !== 0 && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name || '')) {
        toast('이미지 파일(JPG·PNG 등)만 올려 주세요');
        resolve(false); return;
      }
      if (file.size > 30 * 1024 * 1024) toast('30MB가 넘는 사진입니다 — 큰 사진은 처리가 느릴 수 있어요');
      if (state.photo && state.photo.url) { try { URL.revokeObjectURL(state.photo.url); } catch (e) {} }
      var url = URL.createObjectURL(file);
      state.photo = { file: file, url: url, name: file.name || '사진', size: file.size || 0, w: 0, h: 0 };
      state.colorHints = [];

      var exifP = Promise.resolve({ found: false });
      var isJpg = /jpe?g/i.test(file.type || '') || /\.jpe?g$/i.test(file.name || '');
      if (isJpg && file.arrayBuffer) {
        exifP = file.arrayBuffer().then(function (buf) { return parseExif(buf); }, function () { return { found: false }; });
      }
      var imgP = new Promise(function (res) {
        var img = new Image();
        img.onload = function () {
          if (!state.photo || state.photo.url !== url) { res(null); return; }
          state.photo.w = img.naturalWidth; state.photo.h = img.naturalHeight;
          state.colorHints = analyzeColors(img);
          res(img);
        };
        img.onerror = function () { res(null); };
        img.src = url;
      });

      Promise.all([exifP, imgP]).then(function (r) {
        if (!state.photo || state.photo.url !== url) { resolve(false); return; }
        state.exif = r[0] || { found: false };
        if (!r[1]) toast('이미지를 열지 못했습니다 — JPG·PNG로 다시 시도해 주세요');
        renderPhotoBox();
        if (state.tags.length || (($('#keywordInput') || {}).value || '').trim()) runJudge(true);
        resolve(true);
      });
    });
  }

  function renderPhotoBox() {
    if (!state.photo) return;
    var p = state.photo, st = exifStatus();
    var box = $('#photoBox');
    box.hidden = false;
    $('#photoThumb').src = p.url;
    $('#photoName').textContent = p.name;
    $('#photoMeta').textContent = (p.w ? p.w + '×' + p.h + ' px · ' : '') + (p.size >= 1048576 ? (p.size / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(p.size / 1024)) + 'KB');

    var dCls = st.date ? 'ok' : 'warn';
    var dVal = st.date ? fmtDateTime(st.date) : '촬영일 메타데이터 없음';

    var gpsHtml;
    if (st.gps) {
      gpsHtml = '<div class="exif-item ok"><b>GPS 촬영위치</b><span class="val">✓ 있음 (' + st.gps.lat.toFixed(4) + ', ' + st.gps.lon.toFixed(4) + ')</span><button type="button" class="gps-copy" data-act="copyGps">📍 좌표 복사</button></div>';
    } else {
      gpsHtml = '<div class="exif-item warn"><b>GPS 촬영위치</b><span class="val">없음 — 장소는 직접 확인해 주소 입력</span></div>';
    }

    $('#exifGrid').innerHTML =
      '<div class="exif-item ' + dCls + '"><b>📅 촬영 일시 (EXIF)</b><span class="val">' + esc(dVal) + '</span></div>' +
      gpsHtml +
      '<div class="exif-item"><b>🖼 해상도 · 용량</b><span class="val">' + esc((p.w ? p.w + '×' + p.h : '크기 확인 중') + ' · ' + (p.size >= 1048576 ? (p.size / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(p.size / 1024)) + 'KB')) + '</span></div>';

    var hints = state.colorHints || [];
    var ch = $('#colorHints');
    if (hints.length) {
      ch.hidden = false;
      ch.innerHTML = '<b>🎨 사진 색상 참고 힌트</b> <span style="font-weight:700">(AI 자동인식 아님 · 브라우저 색상 분석)</span><ul>' + hints.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>';
    } else {
      ch.hidden = true; ch.innerHTML = '';
    }
  }

  /* ────────────────────────────── 태그 · 키워드 ────────────────────────────── */
  function renderTags() {
    var g = $('#tagGrid');
    g.innerHTML = TAGS.map(function (t) {
      var on = state.tags.indexOf(t.id) !== -1;
      return '<button type="button" class="tag-btn" data-tag="' + t.id + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span class="t-ico" aria-hidden="true">' + t.ico + '</span><span>' + esc(tr('tag_' + t.id, t.label)) + '<span class="t-sub">' + esc(t.sub) + '</span></span></button>';
    }).join('');
  }

  function renderQuick() {
    var g = $('#keywordChips');
    if (!g) return;
    g.innerHTML = QUICK.map(function (q) { return '<button type="button" class="q-chip" data-q="' + esc(q) + '">+' + esc(q) + '</button>'; }).join('');
  }

  /* ────────────────────────────── 가장 헷갈리는 쓰레기 TOP 12 원터치 바로판정 ────────────────────────────── */
  function renderTop12() {
    var g = $('#top12Grid');
    if (!g) return;
    g.innerHTML = TOP12.map(function (t) {
      var on = state.top === t.id;
      return '<button type="button" class="top12-btn" data-top="' + t.id + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span class="t12-ico" aria-hidden="true">' + t.ico + '</span><span class="t12-tt">' + esc(tr('t12_' + t.id, t.label)) + '</span></button>';
    }).join('');
  }

  /* 1인 가구·자취생 원터치 묶음 판정 */
  function renderBundle() {
    $$('#bundleRow .bundle-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', state.bundle === b.getAttribute('data-bundle') ? 'true' : 'false');
    });
  }
  function applyBundle(id) {
    var b = BUNDLES[id];
    if (!b) return;
    state.bundle = id;
    state.top = null;
    state.tags = b.tags.slice();
    var inp = $('#keywordInput');
    if (inp) inp.value = b.kw;
    renderTags();
    renderTop12();
    renderBundle();
    refreshKeywords();
    if (!state.last) runJudge(true);
    var r = $('#result');
    if (r && !r.hidden) {
      r.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (state.last && state.last.level === 'violation') toast('⚠️ ' + tr('r_badge_v', '과태료 주의') + ' — ' + (state.last.top ? state.last.top.fineText : ''));
      else toast('🥡📦 ' + tr('bundle_toast', '묶음 판정 완료 — 결과를 확인하세요'));
    }
  }

  function applyTop12(id) {
    var t = TOP12.filter(function (x) { return x.id === id; })[0];
    if (!t) return;
    state.top = id;
    state.bundle = null;
    state.tags = [];
    renderTags(); renderBundle();
    var inp = $('#keywordInput');
    if (inp) inp.value = t.kw;
    refreshKeywords();
    renderTop12();
    var r = $('#result');
    if (r && !r.hidden) {
      r.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (state.last) {
        if (state.last.level === 'violation') toast(t.ico + ' ' + t.label + ' — ⚠️ 과태료 주의 ' + state.last.top.fineText);
        else if (state.last.level === 'caution') toast(t.ico + ' ' + t.label + ' — ♻️ 분리배출 확인 결과를 확인하세요');
        else toast(t.ico + ' ' + t.label + ' — ✅ 과태료 0원, 올바른 배출');
      }
    } else {
      toast(t.ico + ' ' + t.label + ' — 품목을 찾지 못했습니다. 키워드를 직접 입력해 주세요');
    }
  }

  function renderMatched(items) {
    var el = $('#matchedItems');
    if (!el) return;
    if (!items.length) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = items.map(function (it) {
      var c = CATS[it.cat];
      return '<span class="m-pill ' + it.cat + '">' + c.ico + ' ' + esc(it.n) + ' · ' + esc(c.name) + '</span>';
    }).join('');
  }

  function addKeyword(term) {
    var inp = $('#keywordInput');
    var cur = inp.value.trim();
    var parts = cur ? cur.split(/\s*,\s*/).filter(Boolean) : [];
    var exists = parts.some(function (p) { return p === term; });
    if (!exists) parts.push(term);
    inp.value = parts.join(', ');
    state.bundle = null; renderBundle();
    refreshKeywords();
    if (!exists) toast('“' + term + '” 품목을 추가했습니다');
  }

  function refreshKeywords() {
    var items = matchItems($('#keywordInput').value);
    state.items = items;
    renderMatched(items);
    if (state.tags.length || items.length) runJudge(true);
  }

  /* ────────────────────────────── 판정 ────────────────────────────── */
  function showErr(msg) { var e = $('#errMsg'); e.textContent = msg; e.hidden = false; }
  function hideErr() { var e = $('#errMsg'); e.hidden = true; e.textContent = ''; }

  function runJudge(silent) {
    var tags = state.tags.map(function (id) { return TAGS.filter(function (t) { return t.id === id; })[0]; }).filter(Boolean);
    var items = matchItems($('#keywordInput').value);
    state.items = items;
    renderMatched(items);

    var cats = [];
    tags.forEach(function (t) { if (t.cat && cats.indexOf(t.cat) === -1) cats.push(t.cat); });
    items.forEach(function (it) { if (cats.indexOf(it.cat) === -1) cats.push(it.cat); });

    if (!tags.length && !items.length) {
      if (!silent) {
        showErr('② 사진 속 상황 태그를 하나 이상 고르거나 ③ 품목 키워드를 입력해 주세요. (사진만으로는 자동 판정하지 않으며, 태그·키워드를 브라우저 규칙으로 판정합니다)');
        $('#result').hidden = true;
      }
      state.last = null;
      return;
    }
    hideErr();

    var viols = [], seen = {};
    function addViol(v) {
      var key = v.fine + '|' + v.law;
      if (seen[key]) return; seen[key] = 1; viols.push(v);
    }
    tags.filter(function (t) { return t.violation; }).forEach(function (t) {
      addViol({ label: t.label, fine: t.fine, fineText: t.fineText, law: t.law });
    });
    items.filter(function (it) { return it.viol; }).forEach(function (it) {
      addViol({ label: it.n, fine: it.viol.fine, fineText: it.viol.fineText, law: it.viol.law });
    });
    viols.sort(function (a, b) { return b.fine - a.fine; });
    var top = viols[0] || null;
    var caution = tags.some(function (t) { return t.caution; });
    var level = viols.length ? 'violation' : (caution ? 'caution' : 'ok');

    var advice = [];
    function addAdv(s) {
      s = (s || '').trim();
      if (!s) return;
      var key = s.replace(/\s+/g, '');
      for (var ai = 0; ai < advice.length; ai++) {
        var k2 = advice[ai].replace(/\s+/g, '');
        if (k2.indexOf(key.slice(0, 14)) !== -1 || key.indexOf(k2.slice(0, 14)) !== -1) return;
      }
      advice.push(s);
    }
    tags.forEach(function (t) { if (LANG === 'ko') addAdv(t.advice); });
    items.forEach(function (it) { if (LANG === 'ko') addAdv(it.disp); });
    if (LANG === 'ko') { if (!advice.length && cats.length) addAdv(CATS[cats[0]].howto); }
    else { cats.forEach(function (c) { addAdv(tr('cathow_' + c, CATS[c].howto)); }); }

    var warns = [];
    function addW(s) { s = (s || '').trim(); if (s && warns.indexOf(s) === -1) warns.push(s); }
    if (LANG === 'ko') {
      items.forEach(function (it) { if (it.warn) addW(it.warn); });
      if (cats.indexOf('food') !== -1) addW('닭뼈·조개껍질·달걀껍질·양파껍질·옥수수껍질은 음식물 쓰레기가 아닌 일반 종량제입니다.');
      if (cats.indexOf('recycle') !== -1) addW('음식물·기름때로 오염되어 씻어지지 않는 재활용품은 일반 종량제 봉투로 배출합니다.');
      if (cats.indexOf('bulky') !== -1) addW('대형폐기물은 지자체 신고 후 스티커(수수료)를 부착해 지정 장소·시간에 배출해야 합니다. 무단 배출 시 최대 100만 원 과태료.');
      if (cats.indexOf('illegal') !== -1) addW('소각·매립·차량 투기는 최대 100만 원 과태료 대상입니다. 종량제 봉투 등 올바른 방법으로 배출하세요.');
    } else {
      if (cats.indexOf('food') !== -1) addW(tr('warn_food', ''));
      if (cats.indexOf('recycle') !== -1) addW(tr('warn_recycle', ''));
      if (cats.indexOf('bulky') !== -1) addW(tr('warn_bulky', ''));
      if (cats.indexOf('illegal') !== -1) addW(tr('warn_illegal', ''));
    }

    state.last = { level: level, cats: cats, viols: viols, top: top, items: items, advice: advice, warnings: warns, tags: tags };
    renderResult(tags, items, cats, viols, top, level, advice, warns);
  }

  function redTone(level) {
    return level === 'violation' ? 'violation' : (level === 'caution' ? 'caution' : 'ok');
  }

  function renderResult(tags, items, cats, viols, top, level, advice, warns) {
    var st = exifStatus();
    var html = '';
    html += '<div class="res-card ' + redTone(level) + '" id="resCard">';

    var bagUsed = state.tags.indexOf('bag_used') !== -1;
    /* 헤더 */
    html += '<div class="res-top">';
    if (level === 'violation') html += '<span class="res-badge">' + esc(tr('r_badge_v', '🚨 과태료 주의')) + '</span>';
    else if (level === 'caution') html += '<span class="res-badge">' + esc(tr('r_badge_c', '♻️ 분리배출 확인')) + '</span>';
    else if (bagUsed) html += '<span class="res-badge">' + esc(tr('r_badge_ok', '✅ 올바른 배출')) + '</span>';
    else html += '<span class="res-badge">' + esc(tr('r_badge_c', '♻️ 분리배출 확인')) + '</span>';
    html += '<span class="res-fine">' + (top ? esc(tr('r_fine_warn', '과태료 주의 ')) + esc(top.fineText) : esc(tr('r_fine_zero', '과태료 0원'))) + '</span></div>';

    if (level === 'violation') html += '<h3 class="res-h3">' + esc(tr('r_h3_v', '이렇게 버리면 과태료 대상입니다 — 올바른 배출법으로 바꿔 주세요')) + '</h3>';
    else if (level === 'caution') html += '<h3 class="res-h3">' + esc(tr('r_h3_c', '종류에 맞게 분리배출하면 과태료를 피할 수 있습니다')) + '</h3>';
    else if (bagUsed) html += '<h3 class="res-h3">' + esc(tr('r_h3_bag', '현재 선택한 조건만 보면 올바른 배출입니다')) + '</h3>';
    else html += '<h3 class="res-h3">' + esc(tr('r_h3_ok', '과태료 대상 징후는 없습니다 — 품목에 맞게 분리배출하세요')) + '</h3>';

    /* ① 쓰레기 종류 */
    html += '<div class="res-block"><b>' + esc(tr('r_blk_cat', '① 쓰레기 종류')) + '</b>';
    if (cats.length) {
      html += '<div class="res-cats" aria-label="' + esc(tr('r_blk_cat', '쓰레기 종류')) + '">';
      cats.forEach(function (c) { html += '<span class="res-cat">' + CATS[c].ico + ' ' + esc(tr('cat_' + c, CATS[c].name)) + '</span>'; });
      html += '</div>';
    } else {
      html += '<p>' + esc(tr('r_cat_none', '선택한 태그·품목에서 분류를 찾지 못했습니다.')) + '</p>';
    }
    if (items.length) {
      html += '<p>' + esc(tr('r_item_label', '품목: ')) + items.map(function (it) { return esc(it.n); }).join(', ') + '</p>';
    }
    html += '</div>';

    /* ② 올바른 분리배출법 */
    if (advice.length) {
      html += '<div class="res-block"><b>' + esc(tr('r_blk_adv', '♻️ ② 올바른 분리배출법')) + '</b>';
      advice.slice(0, 6).forEach(function (a, i) {
        html += '<div class="res-list-item"><span class="rli-n">' + (i + 1) + '.</span><span>' + esc(a) + '</span></div>';
      });
      html += '</div>';
    }

    /* 주의 */
    if (warns.length) {
      html += '<div class="res-block"><b>' + esc(tr('r_blk_warn', '⚠️ 헷갈리는 품목 · 주의사항')) + '</b>';
      warns.forEach(function (w) {
        html += '<div class="res-list-item warn"><span class="rli-n">!</span><span>' + esc(w) + '</span></div>';
      });
      html += '</div>';
    }

    /* ③ 과태료 주의 법규정 */
    html += '<div class="res-block"><b>' + esc(tr('r_blk_law', '⚖️ ③ 과태료 주의 법규정')) + '</b>';
    if (level === 'violation' && top) {
      html += '<div class="res-fine-big">' + esc(tr('r_fine_word', '과태료 ')) + esc(top.fineText) + '<small>' + esc(tr('r_evidence', '근거: ')) + esc(top.law) + '</small></div>';
      if (viols.length > 1) {
        html += '<div style="margin-top:8px"><b>' + esc(tr('r_more_viol', '함께 해당될 수 있는 위반')) + '</b>';
        viols.slice(1).forEach(function (v) {
          html += '<div class="res-list-item"><span class="rli-n">·</span><span><b>' + esc(v.label) + '</b> — ' + esc(v.fineText) + '<br><span style="font-size:12px;color:var(--muted)">' + esc(v.law) + '</span></span></div>';
        });
        html += '</div>';
      }
      html += '<p class="hint">' + esc(tr('r_legal_note', '※ 1차 위반 기준(시행령 별표 8). 최근 1년 안에 같은 위반으로 과태료를 받았다면 2차·3차로 가중되며, 사정에 따라 1/2 범위에서 감경될 수 있습니다.')) + '</p>';
    } else if (level === 'caution') {
      var hasBulky = cats.indexOf('bulky') !== -1;
      html += '<div class="res-fine-big warn">' + esc(hasBulky ? tr('r_caution_bulky', '무단 배출 시 최대 100만 원 과태료') : tr('r_caution_other', '올바르게 분리배출하면 과태료 0원')) + '<small>' + esc(hasBulky ? tr('warn_bulky', '대형폐기물은 지자체 신고·스티커 부착이 필수입니다. 차량 이용 투기 50만 원, 사업활동 100만 원.') : tr('warn_recycle', '음식물·기름때로 오염되어 씻어지지 않는 재활용품은 일반 종량제 봉투로 배출합니다.')) + '</small></div>';
    } else if (bagUsed) {
      html += '<div class="res-fine-big ok">' + esc(tr('r_ok_bag', '현재 조건 기준 과태료 0원')) + '<small>' + esc(tr('r_ok_sub_bag', '종량제 봉투 사용은 올바릅니다. 다만 봉투 안에 재활용품·음식물이 섞였거나 지정 배출일·장소를 어겼다면 1차 10만 원 과태료 대상입니다.')) + '</small></div>';
    } else {
      html += '<div class="res-fine-big ok">' + esc(tr('r_ok_none', '현재 조건 기준 과태료 0원')) + '<small>' + esc(tr('r_ok_sub_none', '선택한 품목·태그 기준으로는 과태료 대상이 아닙니다. 종량제 미사용·혼합배출·배출시간·차량 투기 등 위반 상황이 있다면 태그를 선택해 확인하세요.')) + '</small></div>';
    }
    html += '</div>';

    /* 📷 사진 기준 배출 안내 — 사진/EXIF 확인 + 선택 태그·품목 + 이 사진의 올바른 배출 기준 */
    html += '<div class="res-block photo-guide" id="photoGuide"><b>' + esc(tr('r_blk_photo', '📷 사진 기준 배출 안내')) + '</b>';
    if (state.photo) {
      html += '<div class="pg-photo">';
      html += '<div class="evi-chip pg-file"><b>' + esc(tr('r_photo_file', '사진 파일')) + '</b>' + esc(state.photo.name) + '</div>';
      html += '<div class="evi-chip ' + (st.date ? 'ok' : 'warn') + '"><b>' + esc(tr('r_photo_date', '촬영 일시 (EXIF)')) + '</b>' + esc(st.date ? fmtDateTime(st.date) : '메타데이터 없음') + '</div>';
      html += '<div class="evi-chip ' + (st.gps ? 'ok' : 'warn') + '"><b>' + esc(tr('r_photo_gps', 'GPS 위치')) + '</b>' + (st.gps ? '✓ ' + st.gps.lat.toFixed(4) + ', ' + st.gps.lon.toFixed(4) : '없음 — 배출 장소 직접 확인') + '</div>';
      html += '<div class="evi-chip"><b>' + esc(tr('r_photo_size', '사진 크기')) + '</b>' + esc((state.photo.w ? state.photo.w + '×' + state.photo.h + ' · ' : '') + sizeText(state.photo.size)) + '</div>';
      html += '</div>';
    } else {
      html += '<p class="pg-noimg">' + esc(tr('r_noimg', '사진 없이 태그·품목만으로 판정했습니다. 사진을 올리면 파일명·촬영일시·GPS와 함께 이 사진 기준 배출 안내가 표시됩니다.')) + '</p>';
    }
    if (tags.length || items.length) {
      html += '<div class="pg-selected"><b>' + esc(tr('r_selected', '선택한 태그·품목')) + '</b><div class="pg-chips">';
      tags.forEach(function (t) { html += '<span class="pg-chip">' + t.ico + ' ' + esc(tr('tag_' + t.id, t.label)) + '</span>'; });
      items.forEach(function (it) { html += '<span class="pg-chip">' + (CATS[it.cat] ? CATS[it.cat].ico : '·') + ' ' + esc(it.n) + '</span>'; });
      html += '</div></div>';
    }
    var basis = basisLines(state.last);
    if (basis.length) {
      html += '<div class="pg-basis"><b class="pg-basis-t">' + esc(tr('r_photo_basis', '이 사진의 올바른 배출 기준')) + '</b>';
      basis.forEach(function (b, i) {
        html += '<div class="pg-item"><span class="pg-n">' + (i + 1) + '</span><span class="pg-k">' + esc(b.key) + '</span>';
        html += '<div class="pg-v">' + b.lines.map(function (x) { return '<div class="pg-l">' + esc(x) + '</div>'; }).join('') + '</div></div>';
      });
      html += '</div>';
    }
    html += '<p class="pg-note">' + esc(tr('r_basis_note', '※ 거주지 지자체 조례에 따라 배출일·시간·수수료가 다를 수 있습니다. 애매한 품목은 주민센터에 확인하세요.')) + '</p>';
    html += '</div>';

    /* 버튼 */
    html += '<div class="res-actions">';
    html += '<button type="button" class="res-btn primary" data-act="copySummary">' + esc(tr('r_res_copy', '📋 판정 요약 복사')) + '</button>';
    html += '<a class="res-btn" href="#guide">' + esc(tr('r_res_guide', '📖 분리배출 도감 보기')) + '</a>';
    html += '<a class="res-btn" href="#checklist">' + esc(tr('r_res_check', '✅ 배출 전 체크')) + '</a>';
    html += '<a class="res-btn" href="#law">' + esc(tr('r_res_law', '⚖️ 과태료 기준표')) + '</a>';
    html += '</div>';

    /* 판정 요약 미리보기 — 복사될 내용을 그대로 표시 */
    html += '<details class="sum-pv" open><summary>' + esc(tr('r_sum_pv', '👀 복사될 판정 요약 미리보기')) + '<small>' + esc(tr('r_sum_pv_s', '카톡·메모장에 붙여넣을 내용')) + '</small></summary><pre class="sum-pv-pre" id="sumPreview">' + esc(summaryText()) + '</pre></details>';

    html += '</div>';
    var r = $('#result');
    r.innerHTML = html;
    r.hidden = false;
  }

  function summaryText() {
    var l = state.last;
    if (!l) return '아직 검수 결과가 없습니다.';
    var st = exifStatus();
    var HR = '━━━━━━━━━━━━━━━━━━━━';
    var L = [];
    L.push(HR);
    L.push('♻️ 쓰레기 안심 365 — 판정 요약');
    L.push(HR);
    L.push('');

    /* ■ 사진 정보 */
    L.push('■ 사진 정보');
    if (state.photo) {
      L.push('· 파일: ' + state.photo.name + (state.photo.w ? ' (' + state.photo.w + '×' + state.photo.h + ' · ' + sizeText(state.photo.size) + ')' : ''));
      L.push('· 촬영일시: ' + (st.date ? fmtDateTime(st.date) + ' (EXIF)' : '확인 불가 (EXIF 없음)'));
      L.push('· GPS: ' + (st.gps ? st.gps.lat.toFixed(4) + ', ' + st.gps.lon.toFixed(4) : '없음'));
    } else {
      L.push('· 업로드된 사진 없음 (태그·품목 기준 판정)');
    }
    if (l.tags && l.tags.length) L.push('· 선택 태그: ' + l.tags.map(function (t) { return t.label; }).join(', '));
    if (l.items.length) L.push('· 선택 품목: ' + l.items.map(function (i) { return i.n; }).join(', '));
    L.push('');

    /* ■ 쓰레기 종류 */
    L.push('■ 쓰레기 종류');
    L.push(l.cats.length ? l.cats.map(function (c) { return CATS[c].ico + ' ' + CATS[c].name; }).join(', ') : '미분류');
    L.push('');

    /* ■ 올바른 배출 기준 */
    var basis = basisLines(l);
    if (basis.length) {
      L.push('■ 올바른 배출 기준');
      basis.forEach(function (b, i) {
        L.push((i + 1) + ') ' + b.key + ': ' + (b.lines[0] || ''));
        b.lines.slice(1).forEach(function (x) { L.push('   · ' + x); });
      });
      (l.warnings || []).slice(0, 3).forEach(function (w) { L.push('※ 주의: ' + w); });
      L.push('');
    }

    /* ■ 과태료 주의 */
    L.push('■ 과태료 주의');
    if (l.top) {
      L.push('· 과태료: ' + l.top.fineText + ' (1차 위반 기준)');
      L.push('· 사유: ' + l.top.label);
      L.push('· 근거: ' + l.top.law);
      if (l.viols.length > 1) {
        L.push('· 함께 해당될 수 있는 위반:');
        l.viols.slice(1).forEach(function (v) { L.push('   - ' + v.label + ' — ' + v.fineText); });
      }
    } else if (l.level === 'caution') {
      L.push('· 분리배출 확인 필요 — 현재 조건 기준 과태료 0원');
      L.push('· 올바르게 분리배출하면 과태료 대상이 아닙니다.');
    } else if (state.tags.indexOf('bag_used') !== -1) {
      L.push('· 올바른 배출 — 현재 조건 기준 과태료 0원');
    } else {
      L.push('· 없음 — 현재 조건 기준 과태료 0원 (분리배출 확인)');
    }
    L.push('');
    L.push(HR);
    L.push('※ 참고용 사전 안내이며 법률 자문이 아닙니다.');
    L.push('※ 지자체 조례에 따라 배출일·시간·수수료가 다를 수 있습니다.');
    L.push('출처: 쓰레기 안심 365 · wangpro.kr/trash119/');
    return L.join('\n');
  }

  /* ────────────────────────────── 도감 ────────────────────────────── */
  function renderDict(q) {
    var el = $('#dictResults');
    if (!el) return;
    var ql = String(q || '').trim().toLowerCase();
    var list;
    if (!ql) list = ITEMS.filter(function (it) { return it.pop; }).slice(0, 12);
    else {
      list = ITEMS.filter(function (it) {
        if (it.n.toLowerCase().indexOf(ql) !== -1) return true;
        return it.k.some(function (k) { return k.toLowerCase().indexOf(ql) !== -1 || (ql.length >= 2 && ql.indexOf(k.toLowerCase()) !== -1); });
      }).slice(0, 40);
    }
    if (!list.length) {
      el.innerHTML = '<div class="dict-empty">“' + esc(q) + '” 품목을 찾지 못했습니다.<br>예: 닭뼈, 조개껍질, 피자박스, 건전지, 매트리스</div>';
      return;
    }
    var head = ql ? '<div class="hint" style="margin:0 2px 2px">검색 결과 ' + list.length + '건</div>' : '<div class="hint" style="margin:0 2px 2px">자주 헷갈리는 품목</div>';
    el.innerHTML = head + list.map(function (it) {
      var c = CATS[it.cat];
      return '<div class="dict-item">' +
        '<div class="dict-head"><span class="dict-name">' + esc(it.n) + '</span><span class="dict-cat ' + it.cat + '">' + c.ico + ' ' + esc(c.name) + '</span>' + (it.viol ? '<span class="dict-cat illegal">과태료 ' + esc(it.viol.fineText) + '</span>' : '') + '</div>' +
        '<p class="dict-disp">' + esc(it.disp) + '</p>' +
        (it.warn ? '<p class="dict-warn">⚠️ ' + esc(it.warn) + '</p>' : '') +
        '<button type="button" class="dict-use" data-k="' + esc(it.n) + '">이 품목으로 5초 검수 →</button>' +
        '</div>';
    }).join('');
  }

  function renderGuide() {
    var el = $('#catCards');
    if (!el) return;
    el.innerHTML = GUIDE.map(function (g, idx) {
      var rows = g.rows.map(function (r) {
        var k = r[0], v = r[1], tone = r[2];
        var cls = tone === 'danger' ? 'cb-danger' : (tone === 'warn' ? 'cb-warn' : (tone === 'ok' ? 'cb-ok' : ''));
        return '<div class="cb-row"><span class="cb-k">' + esc(k) + '</span>' + (cls ? '<div class="' + cls + '">' + esc(v) + '</div>' : '<span>' + esc(v) + '</span>') + '</div>';
      }).join('');
      return '<details class="cat-card" id="cat-' + g.id + '"' + (idx === 0 ? ' open' : '') + '><summary><span class="cc-ico" aria-hidden="true">' + g.ico + '</span><span class="cc-tt"><b>' + esc(g.name) + '</b><small>' + esc(g.sum) + '</small></span><span class="cc-arrow" aria-hidden="true">▼</span></summary><div class="cat-body">' + rows + '</div></details>';
    }).join('');
  }

  /* ────────────────────────────── 배출 전 셀프 체크리스트 ────────────────────────────── */
  function updateChecklist() {
    var cks = ['#ck1', '#ck2', '#ck3', '#ck4'].map(function (s) { return $(s); }).filter(Boolean);
    var n = cks.filter(function (c) { return c.checked; }).length;
    var cnt = $('#ckCount'); if (cnt) cnt.textContent = n + ' / 4';
    var fill = $('#ckFill'); if (fill) fill.style.width = (n * 25) + '%';
    var msg = $('#ckMsg');
    if (msg) msg.textContent = n === 4 ? tr('ckmsg_4', '✅ 4가지 모두 확인 — 올바른 분리배출 준비 완료!') : (n === 3 ? tr('ckmsg_1', '거의 다 됐습니다 — 1개만 더 확인해 보세요.') : tr('ckmsg_0', '버리기 전에 4가지를 확인하면 혼동 배출과 과태료를 예방할 수 있습니다.'));
  }

  /* ────────────────────────────── 문 앞 10초 체크리스트 (배출 4원칙) ────────────────────────────── */
  function updateTen() {
    var cks = ['#ten1', '#ten2', '#ten3', '#ten4'].map(function (s) { return $(s); }).filter(Boolean);
    var n = cks.filter(function (c) { return c.checked; }).length;
    var cnt = $('#tenCount'); if (cnt) cnt.textContent = n + ' / 4';
    var fill = $('#tenFill'); if (fill) fill.style.width = (n * 25) + '%';
    var done = $('#tenDone');
    if (done) done.hidden = n !== 4;
    var card = $('#tenCheck');
    if (card) card.classList.toggle('ten-all', n === 4);
  }

  /* ────────────────────────────── 내 지역(주거 유형별) 배출 안내 ────────────────────────────── */
  function renderLocal(type) {
    var d = LOCAL[type] || LOCAL.apartment;
    state.loc = type || 'apartment';
    var tabs = $$('#locTabs .loc-tab');
    tabs.forEach(function (b) {
      var on = b.getAttribute('data-loc') === state.loc;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var p = $('#locPanel');
    if (!p) return;
    var isH = state.loc === 'house';
    var pfx = isH ? 'loc_h_' : 'loc_a_';
    var nm = tr('loc_name_' + (isH ? 'house' : 'apartment'), d.name);
    var sm = isH ? '배출 핵심 주의사항' : tr('loc_apartment_s', '배출 핵심 주의사항');
    p.innerHTML = '<div class="loc-head"><span class="loc-ico" aria-hidden="true">' + d.ico + '</span><b>' + esc(nm) + '</b><small>' + esc(sm) + '</small></div>' +
      d.rows.map(function (r, i) {
        var kk = tr(pfx + 'k' + (i + 1), r[0]);
        var vv = tr(pfx + 'v' + (i + 1), r[1]);
        return '<div class="loc-row"><span class="loc-k"><i class="pg-n">' + (i + 1) + '</i>' + esc(kk) + '</span><span class="loc-v">' + esc(vv) + '</span></div>';
      }).join('');
  }

  /* ────────────────────────────── 예시 사진 ────────────────────────────── */
  function drawSample(kind) {
    var c = document.createElement('canvas'); c.width = 640; c.height = 480;
    var x = c.getContext('2d');
    if (kind === 'trash') {
      var g = x.createLinearGradient(0, 0, 0, 480);
      g.addColorStop(0, '#9fb5aa'); g.addColorStop(0.49, '#7d8f85'); g.addColorStop(0.5, '#8b8f86'); g.addColorStop(1, '#6d726b');
      x.fillStyle = g; x.fillRect(0, 0, 640, 480);
      x.fillStyle = '#5c665f'; x.fillRect(0, 234, 640, 8);
      /* 검은 비닐봉투 */
      x.fillStyle = '#2f3a3b'; x.beginPath(); x.ellipse(210, 340, 95, 82, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#3d4a4b'; x.beginPath(); x.ellipse(190, 298, 42, 26, -0.4, 0, Math.PI * 2); x.fill();
      /* 흰 봉투 */
      x.fillStyle = '#e9ece8'; x.beginPath(); x.ellipse(360, 358, 80, 62, 0.1, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#d6dbd5'; x.beginPath(); x.ellipse(345, 316, 30, 18, -0.3, 0, Math.PI * 2); x.fill();
      /* 노란 봉투 */
      x.fillStyle = '#d9c46a'; x.beginPath(); x.ellipse(472, 376, 52, 44, 0, 0, Math.PI * 2); x.fill();
      /* 흰 스티로폼 박스 */
      x.fillStyle = '#f4f4ef'; x.fillRect(408, 256, 122, 70);
      x.strokeStyle = '#c9cdc6'; x.lineWidth = 3; x.strokeRect(408, 256, 122, 70);
      x.fillStyle = '#dfe3dd'; x.fillRect(416, 264, 106, 12);
      /* 파란 페트병 */
      x.fillStyle = '#4b8fc4'; x.fillRect(118, 300, 26, 66); x.fillRect(126, 282, 10, 20);
      x.fillStyle = '#e8eef3'; x.fillRect(122, 293, 18, 9);
      /* 구겨진 종이 */
      x.fillStyle = '#e6e1d2'; x.beginPath(); x.moveTo(252, 422); x.lineTo(310, 396); x.lineTo(336, 432); x.lineTo(274, 450); x.closePath(); x.fill();
      /* 담배꽁초 */
      x.fillStyle = '#f6f2e6'; x.fillRect(550, 424, 26, 5); x.fillStyle = '#e08a3c'; x.fillRect(574, 424, 7, 5);
      x.fillStyle = '#f6f2e6'; x.fillRect(82, 424, 22, 5); x.fillStyle = '#e08a3c'; x.fillRect(102, 424, 6, 5);
      /* 라벨(이미지 표시) */
      x.fillStyle = 'rgba(8,41,35,.55)'; x.fillRect(14, 14, 190, 30);
      x.fillStyle = '#FEF3C7'; x.font = 'bold 16px sans-serif'; x.fillText('예시 · 종량제 미사용 더미', 24, 35);
    } else {
      var g2 = x.createLinearGradient(0, 0, 0, 480);
      g2.addColorStop(0, '#e8efe9'); g2.addColorStop(1, '#c9d6cc');
      x.fillStyle = g2; x.fillRect(0, 0, 640, 480);
      x.fillStyle = '#2f6b94'; x.fillRect(40, 300, 560, 160);
      x.fillStyle = '#3b7fae'; x.fillRect(40, 300, 560, 20);
      var bottle = function (bx, by, bw, bh, col) {
        x.fillStyle = col; x.fillRect(bx, by + 16, bw, bh - 16); x.fillRect(bx + bw * 0.3, by, bw * 0.4, 18);
        x.fillStyle = 'rgba(255,255,255,.45)'; x.fillRect(bx + 5, by + 26, 6, bh - 40);
      };
      bottle(92, 150, 52, 150, '#7db7e0'); bottle(172, 170, 48, 130, '#8fd0a8'); bottle(246, 140, 54, 160, '#a8d4ea');
      x.fillStyle = '#c7ccd1'; x.fillRect(332, 250, 46, 50); x.fillStyle = '#9aa3aa'; x.fillRect(332, 244, 46, 10);
      x.fillStyle = '#c9a36a'; x.fillRect(400, 220, 120, 90); x.strokeStyle = '#a57e45'; x.lineWidth = 3; x.strokeRect(400, 220, 120, 90);
      x.beginPath(); x.moveTo(400, 235); x.lineTo(520, 235); x.stroke();
      x.fillStyle = '#f7f7f2'; x.fillRect(420, 330, 130, 70); x.strokeStyle = '#d5d8d2'; x.strokeRect(420, 330, 130, 70);
      x.fillStyle = 'rgba(8,41,35,.55)'; x.fillRect(14, 14, 190, 30);
      x.fillStyle = '#FEF3C7'; x.font = 'bold 16px sans-serif'; x.fillText('예시 · 재활용품 분리배출', 24, 35);
    }
    return c;
  }

  function loadSample(kind) {
    try {
      var c = drawSample(kind);
      c.toBlob(function (blob) {
        if (!blob) { toast('예시 사진을 만들지 못했습니다'); return; }
        blob.arrayBuffer().then(function (ab) {
          var src = new Uint8Array(ab);
          var app1 = buildExifApp1(new Date(), 34.7604, 127.6622);
          var out = new Uint8Array(2 + app1.length + src.length - 2);
          out.set(src.subarray(0, 2), 0);
          out.set(app1, 2);
          out.set(src.subarray(2), 2 + app1.length);
          var f;
          try { f = new File([out], kind === 'trash' ? '예시사진_쓰레기더미.jpg' : '예시사진_재활용품.jpg', { type: 'image/jpeg' }); }
          catch (e1) { f = new Blob([out], { type: 'image/jpeg' }); f.name = '예시사진.jpg'; }
          loadPhoto(f).then(function () {
            state.tags = [];
            state.bundle = null; renderBundle();
            if (kind === 'trash') { state.tags.push('no_bag', 'cigarette'); $('#keywordInput').value = '담배꽁초, 비닐봉지'; }
            else { state.tags.push('recycle'); $('#keywordInput').value = '페트병, 스티로폼, 캔'; }
            renderTags();
            runJudge(true);
            toast('예시 사진을 불러왔어요 — 오늘 촬영·GPS 포함');
            var rc = $('#resCard'); if (rc) rc.scrollIntoView({ behavior: 'smooth', block: 'start' });
          });
        }, function () { toast('예시 사진을 만들지 못했습니다'); });
      }, 'image/jpeg', 0.9);
    } catch (e) { toast('예시 사진을 만들지 못했습니다'); }
  }

  /* ────────────────────────────── 이벤트 ────────────────────────────── */
  function bind() {
    /* 파일 입력 */
    $('#photoInput').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (f) loadPhoto(f).then(function () { if (state.tags.length || ($('#keywordInput').value || '').trim()) runJudge(true); });
      e.target.value = '';
    });
    $('#galleryInput').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (f) loadPhoto(f).then(function () { if (state.tags.length || ($('#keywordInput').value || '').trim()) runJudge(true); });
      e.target.value = '';
    });

    /* 드래그앤드롭 */
    var dz = $('#dropZone');
    ['dragenter', 'dragover'].forEach(function (ev) {
      dz.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); dz.classList.add('dragover'); });
    });
    ['dragleave', 'dragend', 'drop'].forEach(function (ev) {
      dz.addEventListener(ev, function (e) { e.preventDefault(); e.stopPropagation(); dz.classList.remove('dragover'); });
    });
    dz.addEventListener('drop', function (e) {
      var dt = e.dataTransfer;
      if (!dt) return;
      var f = dt.files && dt.files[0];
      if (f) loadPhoto(f).then(function () { if (state.tags.length || ($('#keywordInput').value || '').trim()) runJudge(true); });
      else toast('사진 파일을 끌어다 놓아 주세요');
    });
    dz.addEventListener('click', function () { $('#galleryInput').click(); });
    dz.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#galleryInput').click(); } });
    document.addEventListener('dragover', function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') !== -1) e.preventDefault(); });
    document.addEventListener('drop', function (e) { if (e.target && dz.contains(e.target)) return; if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) e.preventDefault(); });

    /* 사진 박스 내부 */
    $('#photoBox').addEventListener('click', function (e) {
      var rm = e.target.closest('#removePhoto'); if (rm) { clearPhoto(); toast('사진을 뺐습니다'); return; }
      var gp = e.target.closest('[data-act="copyGps"]');
      if (gp) { var st = exifStatus(); if (st.gps) copyText(st.gps.lat.toFixed(6) + ', ' + st.gps.lon.toFixed(6), '📍 GPS 좌표를 복사했습니다'); }
    });

    /* 예시 */
    $('#sampleBtn').addEventListener('click', function () { loadSample('trash'); });
    $('#sampleRecycleBtn').addEventListener('click', function () { loadSample('recycle'); });

    /* 태그 */
    $('#tagGrid').addEventListener('click', function (e) {
      var b = e.target.closest('[data-tag]'); if (!b) return;
      state.bundle = null; renderBundle();
      var id = b.getAttribute('data-tag');
      var i = state.tags.indexOf(id);
      if (i === -1) {
        state.tags.push(id);
        /* 배출 정상(종량제 봉투 사용)과 위반 태그가 함께 선택되면 서로 해제 */
        if (id === 'bag_used') state.tags = state.tags.filter(function (x) { return x === 'bag_used' || x === 'recycle' || x === 'bulky' || x === 'food_mix'; });
        else if (id === 'no_bag' || id === 'cigarette' || id === 'truck' || id === 'burn_bury' || id === 'business' || id === 'night_dump') state.tags = state.tags.filter(function (x) { return x !== 'bag_used'; });
      } else state.tags.splice(i, 1);
      renderTags();
      if (state.tags.length || ($('#keywordInput').value || '').trim()) runJudge(true);
    });

    /* 1인 가구·자취생 원터치 묶음 판정 */
    var brow = $('#bundleRow');
    if (brow) brow.addEventListener('click', function (e) {
      var b = e.target.closest('[data-bundle]'); if (!b) return;
      applyBundle(b.getAttribute('data-bundle'));
    });

    /* 언어 전환 (KO/EN/JA/ZH) */
    var lsw = $('#langSwitch');
    if (lsw) lsw.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lang]'); if (!b) return;
      applyLang(b.getAttribute('data-lang'));
    });

    /* 키워드 */
    $('#keywordInput').addEventListener('input', function () { state.bundle = null; renderBundle(); refreshKeywords(); });
    $('#keywordChips').addEventListener('click', function (e) {
      var b = e.target.closest('[data-q]'); if (b) addKeyword(b.getAttribute('data-q'));
    });

    /* 검수 실행 */
    $('#runBtn').addEventListener('click', function () {
      runJudge(false);
      if (state.last) {
        var r = $('#result');
        r.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (state.last.level === 'violation') toast('⚠️ 과태료 주의 — ' + state.last.top.fineText + ' · 올바른 배출법을 확인하세요');
        else if (state.last.level === 'caution') toast('♻️ 분리배출 확인 — 올바른 배출법을 확인하세요');
        else toast('✅ 현재 조건 기준 과태료 0원 — 올바른 배출');
      }
    });

    /* 결과 카드 버튼 */
    $('#result').addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      if (b.getAttribute('data-act') === 'copySummary') copyText(summaryText(), '📋 판정 요약을 복사했습니다');
    });

    /* 도감 검색 */
    $('#dictSearch').addEventListener('input', function (e) { renderDict(e.target.value); });
    $('#dictResults').addEventListener('click', function (e) {
      var b = e.target.closest('[data-k]'); if (!b) return;
      var name = b.getAttribute('data-k');
      $('#keywordInput').value = name;
      refreshKeywords();
      $('#checker').scrollIntoView({ behavior: 'smooth', block: 'start' });
      toast('“' + name + '” 품목으로 검수 준비 — 태그를 고르고 검수 실행을 눌러 주세요');
    });

    /* 체크리스트 */
    $('#ckList').addEventListener('change', function (e) {
      if (e.target && e.target.matches('input[type="checkbox"]')) updateChecklist();
    });
    $('#tenList').addEventListener('change', function (e) {
      if (e.target && e.target.matches('input[type="checkbox"]')) updateTen();
    });

    /* TOP 12 원터치 바로판정 */
    $('#top12Grid').addEventListener('click', function (e) {
      var b = e.target.closest('[data-top]'); if (!b) return;
      applyTop12(b.getAttribute('data-top'));
    });

    /* 내 지역(주거 유형) 배출 안내 */
    $('#locTabs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-loc]'); if (!b) return;
      renderLocal(b.getAttribute('data-loc'));
    });
  }

  /* ────────────────────────────── 초기화 ────────────────────────────── */
  function init() {
    /* 한국어 원문(innerHTML·placeholder) 캡처 후 렌더 */
    $$('[data-i18n]').forEach(function (el) { var k = el.getAttribute('data-i18n'); if (I18N_KO[k] == null) I18N_KO[k] = el.innerHTML; });
    renderTags();
    renderQuick();
    renderTop12();
    renderGuide();
    renderDict('');
    renderLocal('apartment');
    renderBundle();
    bind();
    updateChecklist();
    updateTen();
    var saved = 'ko';
    try { saved = localStorage.getItem('tr119_lang') || 'ko'; } catch (e) {}
    if (saved && saved !== 'ko') applyLang(saved);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
