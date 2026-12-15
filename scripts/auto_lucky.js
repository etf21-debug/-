/* ===== 🔮 생년월일 차량 색 · 출고 길일 + 시승·출고 감사 소개 연계 (LUCKY:START) =====
   · 생년 간지(오행)으로 행운 차량 색·차종 힌트, 날짜 간지로 이번 주 출고·계약 길일 3선
   · 지인 소개 모달(#rfModal)에 시승·출고 감사 문구 2종을 덧붙여 ?ref= 링크로 이어 준다
   · 계산은 모두 이 화면에서 한다. 서버로 보내는 값은 없다. */
(function(){
  "use strict";
  var $ = function(s, r){ return (r || document).querySelector(s); };
  var $$ = function(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var HEAVEN = ["갑","을","병","정","무","기","경","신","임","계"];
  var HEAVEN_ELEM = ["목","목","화","화","토","토","금","금","수","수"];
  var ZHI = ["자","축","인","묘","진","사","오","미","신","유","술","해"];
  var ZODIAC = ["쥐","소","호랑이","토끼","용","뱀","말","양","원숭이","닭","개","돼지"];
  var DAY_LABEL = ["일","월","화","수","목","금","토"];
  var COLORS = {
    "화이트":"#EDEDE7", "실버":"#C9CDD1", "블랙":"#1C1F22", "네이비":"#23334F",
    "그린":"#2F6B5A", "샴페인골드":"#C8B586", "레드로즈":"#9E3B36"
  };
  var ELEM = {
    "목":{ ico:"🌳", body:"SUV · 왜건", colors:["그린","실버"], han:"木", line:"나무처럼 뻗는 기운 — 넓은 트렁크와 확장성" },
    "화":{ ico:"🔥", body:"세단 · 쿠페", colors:["레드로즈","샴페인골드"], han:"火", line:"불의 기운 — 존재감 있는 색이 사람을 부릅니다" },
    "토":{ ico:"⛰️", body:"SUV · 픽업", colors:["샴페인골드","화이트"], han:"土", line:"흙의 기운 — 묵직한 차체와 안정감" },
    "금":{ ico:"⚔️", body:"세단 · 수입", colors:["화이트","실버"], han:"金", line:"쇠의 기운 — 결단과 깔끔한 무채색" },
    "수":{ ico:"💧", body:"하이브리드 · 전기", colors:["블랙","네이비"], han:"水", line:"물의 기운 — 유연하고 조용한 주행" }
  };
  var GEN = { "목":"화", "화":"토", "토":"금", "금":"수", "수":"목" };        /* 상생: 나 → 자식 */
  var CONTROL = { "목":"토", "토":"수", "수":"화", "화":"금", "금":"목" };    /* 극: 나 → 누르는 대상 */
  var ANCHOR = Date.UTC(2026, 11, 16);   /* 2026-12-16 = 甲子日 */

  function toast(msg){
    var t = $("#toast");
    if(!t) return;
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function(){ t.classList.remove("on"); }, 1900);
  }
  function copy(text, okMsg){
    var done = function(){ toast(okMsg || "복사했어요. 붙여넣으세요."); };
    var fb = function(){
      try{
        var ta = document.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;top:-1000px;left:-1000px;opacity:0";
        document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
        document.execCommand("copy"); document.body.removeChild(ta); done();
      }catch(e){ toast("길게 눌러 직접 복사해 주세요."); }
    };
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(done, fb);
    } else fb();
  }

  function dayGanji(d){
    var diff = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - ANCHOR) / 86400000);
    return { g: ((diff % 10) + 10) % 10, z: ((diff % 12) + 12) % 12 };
  }
  function motherOf(el){
    for(var k in GEN){ if(GEN[k] === el) return k; }
    return null;
  }
  function controllerOf(el){
    for(var k in CONTROL){ if(CONTROL[k] === el) return k; }
    return null;
  }
  function fmtDate(d){
    var mm = ("0" + (d.getMonth() + 1)).slice(-2);
    var dd = ("0" + d.getDate()).slice(-2);
    return (d.getMonth() + 1) + "월 " + d.getDate() + "일";
  }
  function isoDate(d){
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }

  function calc(birth){
    var y = parseInt((birth || "").slice(0, 4), 10);
    if(!y || isNaN(y)) return null;
    var gi = ((y - 4) % 10 + 10) % 10;
    var zi = ((y - 4) % 12 + 12) % 12;
    var el = HEAVEN_ELEM[gi];
    var zodiac = ZODIAC[zi];
    var mother = motherOf(el);
    var ctrl = controllerOf(el);
    var colors = [ELEM[el].colors[0], ELEM[el].colors[1], ELEM[mother] ? ELEM[mother].colors[0] : ELEM[el].colors[0]];
    var avoid = ELEM[ctrl] ? ELEM[ctrl].colors[0] : "샴페인골드";

    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var pool = [];
    for(var i = 0; i < 10; i++){
      var d = new Date(today.getTime() + i * 86400000);
      var gj = dayGanji(d);
      var dayEl = HEAVEN_ELEM[gj.g];
      var score = 0, why = "";
      if(GEN[dayEl] === el){ score = 3; why = "오늘 기운이 내 오행을 살립니다 — 계약·출고 모두 좋습니다."; }
      else if(dayEl === el){ score = 2; why = "같은 기운으로 힘이 실립니다 — 조건을 확정하기 좋은 날."; }
      else if(GEN[el] === dayEl){ score = 1; why = "내 기운이 밖으로 나가는 날 — 무리한 조건은 피하세요."; }
      else if(CONTROL[el] === dayEl){ score = 1; why = "내가 누르는 날 — 가격 협상이 잘 풀립니다."; }
      else { score = -1; why = "기운이 나를 누르는 날 — 계약은 다음 날로."; }
      if((gj.z + 6) % 12 === zi){
        score -= 4;
        why = zodiac + "띠와 부딪히는 날(충일) — 출고·계약은 피하세요.";
      }
      pool.push({ d: d, gj: gj, score: score, why: why, dayEl: dayEl,
        gan: HEAVEN[gj.g], zhi: ZHI[gj.z], label: DAY_LABEL[d.getDay()] });
    }
    var good = pool.filter(function(x){ return x.score >= 2; }).sort(function(a, b){
      if(b.score !== a.score) return b.score - a.score;
      return a.d - b.d;
    });
    if(good.length < 3){
      var rest = pool.filter(function(x){ return good.indexOf(x) < 0; }).sort(function(a, b){ return b.score - a.score || (a.d - b.d); });
      good = good.concat(rest).slice(0, 3);
    }
    good = good.slice(0, 3).sort(function(a, b){ return a.d - b.d; });

    return {
      y: y, gi: gi, zi: zi, el: el, zodiac: zodiac,
      gan: HEAVEN[gi], zhi: ZHI[zi], mother: mother, ctrl: ctrl,
      colors: colors, avoid: avoid, body: ELEM[el].body, line: ELEM[el].line, ico: ELEM[el].ico,
      days: good
    };
  }

  function summaryText(r, birth){
    var t = "[행운 차량 색 · 출고 길일]\n";
    t += "생년월일 " + birth + " · " + r.gan + r.el + "년 · " + r.zodiac + "띠 (" + r.el + " 기운)\n";
    t += "행운 색: " + r.colors.join(", ") + "\n";
    t += "피할 색: " + r.avoid + "\n";
    t += "어울리는 차종: " + r.body + "\n";
    t += "[이번 주 출고·계약 길일]\n";
    r.days.forEach(function(x, i){
      t += (i + 1) + ". " + fmtDate(x.d) + "(" + x.label + ") " + x.gan + x.zhi + "일 — " + x.why + "\n";
    });
    t += "\n재미로 보는 참고용입니다. 실제 출고일은 판매점·등록 일정으로 정하세요.\nOO모터스 홍길동 과장 010-0000-0000 (샘플)";
    return t;
  }

  function render(r, birth){
    var out = $("#luckOut");
    if(!out) return;
    var sw = r.colors.map(function(c){
      return '<span class="sw"><i style="background:' + (COLORS[c] || "#ccc") + '"></i>' + c + '</span>';
    }).join("");
    var rows = r.days.map(function(x, i){
      var tag = x.score >= 3 ? '<span class="tag o">출고 적기</span>' : (x.score >= 2 ? '<span class="tag c">계약 적기</span>' : '<span class="tag">조정 가능</span>');
      return '<div class="day' + (i === 0 ? ' best' : '') + '">'
        + '<span class="no">' + (i + 1) + '</span>'
        + '<span class="dt"><b>' + fmtDate(x.d) + ' (' + x.label + ') · ' + x.gan + x.zhi + '일</b>'
        + '<small>' + x.why + '</small></span>' + tag + '</div>';
    }).join("");

    out.hidden = false;
    out.innerHTML =
      '<div class="taste-hero"><div class="ico">🎨</div><div class="b">'
      + '<div class="k">행운의 차량 색 · ' + r.gan + r.el + '년 ' + r.zodiac + '띠</div>'
      + '<div class="v">' + r.colors[0] + ' <em>·</em> ' + r.colors[1] + '</div></div></div>'
      + '<div class="swatch-row">' + sw + '</div>'
      + '<div class="why">'
      + '<div><span class="n">1</span><span><b>오행</b> · ' + r.el + '(' + ELEM[r.el].han + ') — ' + r.line + '</span></div>'
      + '<div><span class="n">2</span><span><b>차종 힌트</b> · ' + r.body + '</span></div>'
      + '<div><span class="n">3</span><span><b>피할 색</b> · ' + r.avoid + ' (나를 누르는 ' + (r.ctrl || "") + ' 기운 색)</span></div>'
      + '</div>'
      + '<div class="sec-t">이번 주 출고·계약 길일 3선</div>'
      + '<div class="days">' + rows + '</div>'
      + '<div class="lucky-cta"><b>🤝 시승·출고 감사 인사 → 지인 소개</b>'
      + '<span>길일이 정해졌으면, 시승·출고 뒤 감사 인사 한 통이 다음 손님을 부릅니다. 문구를 복사해 보내고, 손님이 앱에서 자기 소개 코드를 만들게 하세요.</span>'
      + '<div class="acts2">'
      + '<button class="btn ghost sm" type="button" id="luckThanks">📋 감사 인사 복사</button>'
      + '<button class="btn gold sm" type="button" id="luckRef">🤝 소개 링크 만들기</button>'
      + '</div>'
      + '<div class="acts2"><button class="btn em sm" type="button" id="luckCopy" style="grid-column:1 / -1">🔮 행운 색 · 길일 요약 복사</button></div>'
      + '</div>'
      + '<p class="lucky-note">출고일은 판매점·등록 일정과 본인 사정이 먼저입니다. 간지·오행은 상담의 대화 소재로만 쓰고, 조건·성능 이야기로 바로 이어가세요.</p>';

    if($("#luckCopy")) $("#luckCopy").addEventListener("click", function(){
      copy(summaryText(r, birth), "요약을 복사했어요. 상담 메모에 붙여넣으세요.");
    });
    if($("#luckThanks")) $("#luckThanks").addEventListener("click", function(){
      copy(thanksText(r), "감사 인사 문구를 복사했어요. 손님께 보내세요.");
    });
    if($("#luckRef")) $("#luckRef").addEventListener("click", function(){
      var btn = $("#rfOpen");
      if(btn) btn.click();
      if(!$("#rfName").value){
        toast("성함 · 전화 뒤 4자리를 넣으면 소개 링크와 시승·출고 감사 문구가 나옵니다.");
      } else {
        toast("소개 링크와 시승·출고 감사 문구 2종이 열렸어요.");
      }
    });
  }

  function thanksText(r){
    var u = location.origin + location.pathname.replace(/index\.html$/, "");
    var day = r && r.days && r.days.length ? fmtDate(r.days[0].d) + "(" + r.days[0].label + ")" : "이번 주";
    return "안녕하세요, OO모터스 홍길동 과장입니다.\n"
      + "시승·출고 함께해 주셔서 감사합니다. 차 잘 맞으시는지 궁금합니다.\n"
      + (r ? "생년월일로 뽑은 행운 색은 " + r.colors.join(" · ") + ", 다음 계약 길일은 " + day + "였습니다 :)\n" : "")
      + "혹시 주변에 차 알아보시는 분이 계시면 제 앱 링크만 전해 주세요.\n"
      + "앱 위쪽 ‘지인 소개하고 혜택 받기’에서 성함과 전화 뒤 4자리를 넣으면 소개 코드와 카톡 문구가 바로 만들어집니다.\n"
      + u + "\n"
      + "소개로 계약이 되면 시승·출고 감사 혜택(정비 쿠폰 등, 사전 약정 범위)을 드립니다. 010-0000-0000";
  }

  /* ---------- 지인 소개 모달: 시승·출고 감사 문구 2종 덧붙이기 ---------- */
  function refState(){
    var name = "", tel4 = "";
    try{
      name = (localStorage.getItem("tg_ref_name") || "").replace(/\s+/g, "");
      tel4 = (localStorage.getItem("tg_ref_tel4") || "").replace(/\D/g, "").slice(0, 4);
    }catch(e){}
    return { name: name, tel4: tel4, code: (name && tel4) ? name + tel4 : "" };
  }
  function extraMsgs(){
    var R = refState();
    var c = R.code;
    var u = location.origin + location.pathname.replace(/index\.html$/, "") + (c ? "?ref=" + encodeURIComponent(c) : "");
    return [
      { h: "④ 시승 후기", t: "안녕하세요! 오늘 OO모터스에서 시승하고 왔어요.\n"
        + "생년월일로 차 색까지 골라 주는데 제 취향에 딱 맞았습니다 :)\n"
        + "차 알아보시는 분 있으면 제 소개 코드로 들어가면 시승 예약이 빨라요.\n" + u + "\n(소개 코드 " + (c || "—") + " · " + (R.name || "성함") + " 소개)" },
      { h: "⑤ 출고 감사", t: "차 받았습니다! OO모터스 홍길동 과장님이 끝까지 챙겨 주셨어요.\n"
        + "출고일도 생년월일로 길일 잡아 주고, 인수 전 점검표까지 같이 봤습니다.\n"
        + "주변에 차 사실 분 있으면 제 소개 코드로 보내 주세요. 감사 혜택도 있다고 합니다.\n" + u + "\n(소개 코드 " + (c || "—") + " · " + (R.name || "성함") + " 소개)" }
    ];
  }
  function renderExtras(){
    var box = $("#rfExtra");
    if(!box) return;
    var ms = extraMsgs();
    box.innerHTML = '<div class="rw" style="margin:2px 0 6px"><span class="k">시승 · 출고 감사</span><span class="v" style="font-weight:800">후기 문구 2종 (소개 링크 포함)</span></div>'
      + ms.map(function(m, i){
        return '<div class="rf-msg"><div class="h"><b>' + m.h + '</b><button type="button" data-x="' + i + '">복사</button></div>'
          + '<p>' + m.t.replace(/&/g, "&amp;").replace(/</g, "&lt;") + '</p></div>';
      }).join("");
    $$("#rfExtra [data-x]").forEach(function(b){
      b.addEventListener("click", function(){
        var m = extraMsgs()[parseInt(b.getAttribute("data-x"), 10)];
        copy(m.t, "문구를 복사했어요.");
      });
    });
  }

  function boot(){
    var birthEl = $("#luckBirth");
    if(!birthEl) return;
    try{
      var saved = localStorage.getItem("AUTO_LUCK_BIRTH");
      if(saved) birthEl.value = saved;
    }catch(e){}

    var run = function(){
      var r = calc(birthEl.value);
      if(r) render(r, birthEl.value);
    };
    if($("#luckGo")) $("#luckGo").addEventListener("click", function(){
      var r = calc(birthEl.value);
      if(!r){ toast("생년월일을 먼저 넣어 주세요."); return; }
      render(r, birthEl.value);
      try{ localStorage.setItem("AUTO_LUCK_BIRTH", birthEl.value); }catch(e){}
      toast("행운 색과 이번 주 길일을 뽑았습니다.");
    });
    birthEl.addEventListener("change", function(){
      try{ localStorage.setItem("AUTO_LUCK_BIRTH", birthEl.value); }catch(e){}
      run();
    });

    /* 지인 소개 모달 안에 감사 문구 블록 */
    var modal = $("#rfModal");
    if(modal){
      var note = $(".rf-note", modal);
      var box = document.createElement("div");
      box.className = "rf-msgs";
      box.id = "rfExtra";
      if(note && note.parentNode) note.parentNode.insertBefore(box, note);
      else $(".sheet", modal).appendChild(box);
      renderExtras();
      ["#rfName", "#rfTel"].forEach(function(sel){
        var el = $(sel);
        if(el) el.addEventListener("input", function(){ setTimeout(renderExtras, 0); });
      });
      var openBtn = $("#rfOpen");
      if(openBtn) openBtn.addEventListener("click", function(){ setTimeout(renderExtras, 0); });
    }

    /* 저장된 생일이 있으면 첫 화면에서 바로 보여 준다 */
    run();
  }

  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
/* ===== LUCKY:END ===== */
